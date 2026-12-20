import { Prisma } from "@prisma/client";

/**
 * Memotong stok suku cadang secara atomik & idempotent saat transaksi servis
 * mencapai status SELESAI atau DIBAYAR, serta mencatat kartu mutasi stok KELUAR_SERVIS
 * dan memperbarui kilometer terakhir kendaraan.
 */
export async function deductServiceStockIfNeeded(
  tx: Prisma.TransactionClient,
  transaksiServisId: number,
  dicatatOlehId: number
) {
  const servis = await tx.transaksiServis.findUnique({
    where: { id: transaksiServisId },
    include: {
      kendaraan: true,
      detailSukuCadang: {
        include: { sukuCadang: true },
      },
    },
  });

  if (!servis) {
    throw new Error("APP_ERROR: Transaksi servis tidak ditemukan.");
  }

  if (servis.stokTerpotong) {
    return;
  }

  // Agregasi kebutuhan qty per sukuCadangId
  const qtyByPart = new Map<
    number,
    { qty: number; hargaSatuan: Prisma.Decimal; nama: string; kodeSku: string }
  >();

  for (const item of servis.detailSukuCadang) {
    const existing = qtyByPart.get(item.sukuCadangId);
    if (existing) {
      existing.qty += item.qty;
    } else {
      qtyByPart.set(item.sukuCadangId, {
        qty: item.qty,
        hargaSatuan: item.hargaSatuan,
        nama: item.sukuCadang.namaSukuCadang,
        kodeSku: item.sukuCadang.kodeSku,
      });
    }
  }

  // Validasi dan potong stok satu per satu di dalam transaksi DB
  for (const [sukuCadangId, req] of qtyByPart.entries()) {
    const freshPart = await tx.sukuCadang.findUnique({
      where: { id: sukuCadangId },
    });
    if (!freshPart) {
      throw new Error(`APP_ERROR: Suku cadang ${req.nama} tidak ditemukan.`);
    }
    if (freshPart.stokSaatIni < req.qty) {
      throw new Error(
        `APP_ERROR: Stok tidak mencukupi untuk "${freshPart.namaSukuCadang}" (${freshPart.kodeSku}). Tersedia: ${freshPart.stokSaatIni}, Dibutuhkan: ${req.qty}. Harap lakukan restock gudang terlebih dahulu.`
      );
    }

    const stokSebelum = freshPart.stokSaatIni;
    const stokSesudah = stokSebelum - req.qty;

    await tx.sukuCadang.update({
      where: { id: sukuCadangId },
      data: { stokSaatIni: stokSesudah },
    });

    await tx.mutasiStok.create({
      data: {
        sukuCadangId,
        transaksiServisId: servis.id,
        dicatatOlehId,
        tipeMutasi: "KELUAR_SERVIS",
        qty: req.qty,
        stokSebelum,
        stokSesudah,
        hargaSatuan: req.hargaSatuan,
        noReferensi: servis.noInvoice,
        catatan: `Pemakaian otomatis servis ${servis.noInvoice}`,
      },
    });
  }

  // Update kilometer terakhir kendaraan jika lebih besar
  if (servis.kilometerSaatServis > servis.kendaraan.kilometerTerakhir) {
    await tx.kendaraan.update({
      where: { id: servis.kendaraanId },
      data: { kilometerTerakhir: servis.kilometerSaatServis },
    });
  }

  // Tandai stok sudah dipotong agar tidak terpotong ulang
  await tx.transaksiServis.update({
    where: { id: servis.id },
    data: {
      stokTerpotong: true,
      tanggalSelesai: servis.tanggalSelesai ?? new Date(),
    },
  });
}

/**
 * Mengembalikan stok suku cadang secara atomik jika Admin membuka kembali (re-open)
 * Work Order yang berstatus SELESAI (belum DIBAYAR) untuk koreksi.
 */
export async function restoreServiceStockIfNeeded(
  tx: Prisma.TransactionClient,
  transaksiServisId: number,
  dicatatOlehId: number,
  alasan?: string
) {
  const servis = await tx.transaksiServis.findUnique({
    where: { id: transaksiServisId },
    include: {
      detailSukuCadang: {
        include: { sukuCadang: true },
      },
    },
  });

  if (!servis) {
    throw new Error("APP_ERROR: Transaksi servis tidak ditemukan.");
  }
  if (!servis.stokTerpotong) {
    return;
  }

  const qtyByPart = new Map<
    number,
    { qty: number; hargaSatuan: Prisma.Decimal }
  >();

  for (const item of servis.detailSukuCadang) {
    const existing = qtyByPart.get(item.sukuCadangId);
    if (existing) {
      existing.qty += item.qty;
    } else {
      qtyByPart.set(item.sukuCadangId, {
        qty: item.qty,
        hargaSatuan: item.hargaSatuan,
      });
    }
  }

  for (const [sukuCadangId, req] of qtyByPart.entries()) {
    const freshPart = await tx.sukuCadang.findUnique({
      where: { id: sukuCadangId },
    });
    if (!freshPart) continue;

    const stokSebelum = freshPart.stokSaatIni;
    const stokSesudah = stokSebelum + req.qty;

    await tx.sukuCadang.update({
      where: { id: sukuCadangId },
      data: { stokSaatIni: stokSesudah },
    });

    await tx.mutasiStok.create({
      data: {
        sukuCadangId,
        transaksiServisId: servis.id,
        dicatatOlehId,
        tipeMutasi: "PENYESUAIAN_OPNAME",
        qty: req.qty,
        stokSebelum,
        stokSesudah,
        hargaSatuan: req.hargaSatuan,
        noReferensi: servis.noInvoice,
        catatan:
          alasan?.trim() ||
          `Pengembalian stok karena servis ${servis.noInvoice} dibuka kembali untuk koreksi`,
      },
    });
  }

  await tx.transaksiServis.update({
    where: { id: servis.id },
    data: {
      stokTerpotong: false,
      tanggalSelesai: null,
    },
  });
}

/**
 * Menyelaraskan status ketersediaan mekanik (TERSEDIA / SIBUK) berdasarkan
 * ada tidaknya Work Order yang sedang DIPERIKSA atau DIKERJAKAN.
 * Tidak mengubah status mekanik yang NONAKTIF.
 */
export async function syncMekanikStatus(
  tx: Prisma.TransactionClient,
  mekanikId: number | null | undefined
) {
  if (!mekanikId) return;

  const mekanik = await tx.mekanik.findUnique({
    where: { id: mekanikId },
    select: { id: true, status: true },
  });
  if (!mekanik || mekanik.status === "NONAKTIF") return;

  const activeCount = await tx.transaksiServis.count({
    where: {
      mekanikId,
      status: { in: ["DIPERIKSA", "DIKERJAKAN"] },
    },
  });

  const targetStatus = activeCount > 0 ? "SIBUK" : "TERSEDIA";
  if (mekanik.status !== targetStatus) {
    await tx.mekanik.update({
      where: { id: mekanikId },
      data: { status: targetStatus },
    });
  }
}
