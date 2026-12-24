import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";
import {
  deductServiceStockIfNeeded,
  restoreServiceStockIfNeeded,
  syncMekanikStatus,
} from "@/lib/servis-stock";

const updateServisSchema = z.object({
  mekanikId: z.coerce.number().int().positive().optional().nullable(),
  kilometerSaatServis: z.coerce.number().int().min(0).optional(),
  keluhan: z.string().min(3, "Keluhan minimal 3 karakter").optional(),
  catatanMekanik: z.string().optional().nullable(),
  status: z
    .enum(["ANTRIAN", "DIPERIKSA", "DIKERJAKAN", "SELESAI", "DIBAYAR", "BATAL"])
    .optional(),
  reopen: z.boolean().optional(),
  reopenReason: z.string().optional(),
  diskon: z.coerce.number().min(0).optional(),
  pajak: z.coerce.number().min(0).optional(),
  detailJasa: z
    .array(
      z.object({
        jasaServisId: z.coerce.number().int().positive(),
        qty: z.coerce.number().int().min(1).default(1),
        hargaSatuan: z.coerce.number().min(0),
        catatan: z.string().optional().nullable(),
      })
    )
    .optional(),
  detailSukuCadang: z
    .array(
      z.object({
        sukuCadangId: z.coerce.number().int().positive(),
        qty: z.coerce.number().int().min(1).default(1),
        hargaSatuan: z.coerce.number().min(0),
      })
    )
    .optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const data = await prisma.transaksiServis.findUnique({
      where: { id },
      include: {
        pelanggan: true,
        kendaraan: { include: { merek: true } },
        mekanik: true,
        dibuatOleh: { select: { id: true, namaLengkap: true } },
        detailJasa: {
          include: { jasaServis: { include: { kategoriJasa: true } } },
        },
        detailSukuCadang: {
          include: { sukuCadang: { include: { kategori: true } } },
        },
        pembayaran: {
          include: { kasir: { select: { id: true, namaLengkap: true } } },
        },
        mutasiStok: {
          orderBy: { createdAt: "desc" },
          include: {
            sukuCadang: { select: { kodeSku: true, namaSukuCadang: true } },
          },
        },
      },
    });

    if (!data) {
      return NextResponse.json(
        { error: "Transaksi servis tidak ditemukan" },
        { status: 404 }
      );
    }

    // Sembunyikan data sensitif sesuai role (harga modal untuk non-Admin/Gudang, kontak & pembayaran untuk Mekanik)
    if (auth.user.role !== "ADMIN" && auth.user.role !== "GUDANG") {
      const isMekanik = auth.user.role === "MEKANIK";
      const sanitized = {
        ...data,
        ...(isMekanik
          ? {
              pelanggan: {
                ...data.pelanggan,
                noHp: "",
                email: null,
                alamat: null,
              },
              pembayaran: null,
            }
          : {}),
        detailSukuCadang: data.detailSukuCadang.map((d) => ({
          ...d,
          sukuCadang: {
            ...d.sukuCadang,
            hargaBeli: null,
          },
        })),
      };
      return NextResponse.json({ data: sanitized });
    }

    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal mengambil detail transaksi servis");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const body = await request.json();
    const parsed = updateServisSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const existing = await prisma.transaksiServis.findUnique({
      where: { id },
      include: { detailJasa: true, detailSukuCadang: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Transaksi servis tidak ditemukan" },
        { status: 404 }
      );
    }

    if (existing.status === "DIBAYAR") {
      return NextResponse.json(
        { error: "Transaksi yang sudah lunas tidak dapat diubah lagi." },
        { status: 400 }
      );
    }

    if (existing.status === "BATAL") {
      return NextResponse.json(
        { error: "Transaksi yang sudah dibatalkan tidak dapat diubah lagi." },
        { status: 400 }
      );
    }

    const isMekanik = auth.user.role === "MEKANIK";
    const isAdmin = auth.user.role === "ADMIN";

    // Aturan khusus MEKANIK
    if (isMekanik) {
      if (!auth.user.mekanikId) {
        return NextResponse.json(
          {
            error:
              "Akun Anda belum terhubung dengan profil mekanik. Hubungi Administrator.",
          },
          { status: 403 }
        );
      }

      // Hanya boleh mengubah WO miliknya sendiri, atau mengklaim WO yang belum bertuan
      const isClaimingUnassigned =
        existing.mekanikId === null &&
        parsed.data.mekanikId === auth.user.mekanikId;

      if (
        existing.mekanikId !== null &&
        existing.mekanikId !== auth.user.mekanikId
      ) {
        return NextResponse.json(
          {
            error:
              "Servis ini ditugaskan ke mekanik lain. Anda hanya dapat mengubah tugas Anda sendiri.",
          },
          { status: 403 }
        );
      }

      if (
        existing.mekanikId === null &&
        !isClaimingUnassigned &&
        parsed.data.mekanikId !== undefined &&
        parsed.data.mekanikId !== auth.user.mekanikId
      ) {
        return NextResponse.json(
          { error: "Anda hanya dapat mengambil tugas ini untuk diri sendiri." },
          { status: 403 }
        );
      }

      if (
        parsed.data.status &&
        (parsed.data.status === "DIBAYAR" || parsed.data.status === "BATAL")
      ) {
        return NextResponse.json(
          {
            error:
              "Mekanik tidak berwenang membatalkan atau menyelesaikan pembayaran.",
          },
          { status: 403 }
        );
      }

      if (
        parsed.data.diskon !== undefined ||
        parsed.data.pajak !== undefined ||
        parsed.data.reopen
      ) {
        return NextResponse.json(
          { error: "Mekanik tidak berwenang mengubah diskon, pajak, atau membuka ulang servis." },
          { status: 403 }
        );
      }
    }

    // Admin boleh re-open WO SELESAI (yang belum DIBAYAR) dengan mengembalikan stok secara atomik
    if (parsed.data.reopen) {
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Hanya Administrator yang dapat membuka ulang servis selesai." },
          { status: 403 }
        );
      }
      if (existing.status !== "SELESAI") {
        return NextResponse.json(
          { error: "Hanya servis berstatus Selesai yang dapat dibuka kembali." },
          { status: 400 }
        );
      }

      const reopened = await prisma.$transaction(async (tx) => {
        await restoreServiceStockIfNeeded(
          tx,
          id,
          auth.user.userId,
          parsed.data.reopenReason
        );

        await tx.transaksiServis.update({
          where: { id },
          data: { status: "DIKERJAKAN" },
        });

        await syncMekanikStatus(tx, existing.mekanikId);

        return tx.transaksiServis.findUnique({
          where: { id },
          include: {
            pelanggan: true,
            kendaraan: { include: { merek: true } },
            mekanik: true,
            detailJasa: { include: { jasaServis: true } },
            detailSukuCadang: { include: { sukuCadang: true } },
            pembayaran: true,
          },
        });
      });

      return NextResponse.json({ data: reopened });
    }

    // Jika stok sudah terpotong (status SELESAI), larang ubah daftar suku cadang / batalkan
    if (existing.stokTerpotong) {
      if (parsed.data.detailSukuCadang !== undefined) {
        return NextResponse.json(
          {
            error:
              "Item suku cadang tidak dapat diubah karena stok sudah terpotong. Minta Administrator membuka ulang servis jika perlu koreksi.",
          },
          { status: 400 }
        );
      }
      if (parsed.data.status === "BATAL") {
        return NextResponse.json(
          {
            error:
              "Transaksi yang sudah selesai dan memotong stok tidak dapat dibatalkan langsung. Buka ulang servis terlebih dahulu.",
          },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Update item jasa jika dikirim
      let subtotalJasa = Number(existing.subtotalJasa);
      if (parsed.data.detailJasa !== undefined) {
        let resolvedJasa = parsed.data.detailJasa;

        // Kunci harga satuan untuk MEKANIK agar selalu mengikuti katalog resmi
        if (isMekanik && resolvedJasa.length > 0) {
          const jasaIds = [...new Set(resolvedJasa.map((i) => i.jasaServisId))];
          const catalog = await tx.jasaServis.findMany({
            where: { id: { in: jasaIds } },
            select: { id: true, hargaJasa: true },
          });
          const catalogMap = new Map(catalog.map((c) => [c.id, Number(c.hargaJasa)]));
          const existingMap = new Map(
            existing.detailJasa.map((d) => [d.jasaServisId, Number(d.hargaSatuan)])
          );
          resolvedJasa = resolvedJasa.map((item) => ({
            ...item,
            hargaSatuan:
              existingMap.get(item.jasaServisId) ??
              catalogMap.get(item.jasaServisId) ??
              0,
          }));
        }

        await tx.detailServisJasa.deleteMany({ where: { transaksiServisId: id } });
        if (resolvedJasa.length > 0) {
          await tx.detailServisJasa.createMany({
            data: resolvedJasa.map((item) => ({
              transaksiServisId: id,
              jasaServisId: item.jasaServisId,
              qty: item.qty,
              hargaSatuan: item.hargaSatuan,
              subtotal: item.qty * item.hargaSatuan,
              catatan: item.catatan?.trim() || null,
            })),
          });
        }
        subtotalJasa = resolvedJasa.reduce(
          (s, i) => s + i.qty * i.hargaSatuan,
          0
        );
      }

      // Update item suku cadang jika dikirim (selama belum terpotong)
      let subtotalSukuCadang = Number(existing.subtotalSukuCadang);
      if (parsed.data.detailSukuCadang !== undefined) {
        let resolvedParts = parsed.data.detailSukuCadang;

        // Kunci harga satuan untuk MEKANIK agar selalu mengikuti harga jual katalog
        if (isMekanik && resolvedParts.length > 0) {
          const partIds = [...new Set(resolvedParts.map((i) => i.sukuCadangId))];
          const catalog = await tx.sukuCadang.findMany({
            where: { id: { in: partIds } },
            select: { id: true, hargaJual: true },
          });
          const catalogMap = new Map(catalog.map((c) => [c.id, Number(c.hargaJual)]));
          const existingMap = new Map(
            existing.detailSukuCadang.map((d) => [
              d.sukuCadangId,
              Number(d.hargaSatuan),
            ])
          );
          resolvedParts = resolvedParts.map((item) => ({
            ...item,
            hargaSatuan:
              existingMap.get(item.sukuCadangId) ??
              catalogMap.get(item.sukuCadangId) ??
              0,
          }));
        }

        await tx.detailServisSukuCadang.deleteMany({
          where: { transaksiServisId: id },
        });
        if (resolvedParts.length > 0) {
          await tx.detailServisSukuCadang.createMany({
            data: resolvedParts.map((item) => ({
              transaksiServisId: id,
              sukuCadangId: item.sukuCadangId,
              qty: item.qty,
              hargaSatuan: item.hargaSatuan,
              subtotal: item.qty * item.hargaSatuan,
            })),
          });
        }
        subtotalSukuCadang = resolvedParts.reduce(
          (s, i) => s + i.qty * i.hargaSatuan,
          0
        );
      }

      const diskon = parsed.data.diskon ?? Number(existing.diskon);
      const pajak = parsed.data.pajak ?? Number(existing.pajak);
      const totalBiaya = Math.max(
        0,
        subtotalJasa + subtotalSukuCadang - diskon + pajak
      );
      const nextStatus = parsed.data.status ?? existing.status;

      // Jika mekanik belum ditugaskan lalu mekanik mengubah progres, otomatis klaim ke dirinya
      const resolvedMekanikId =
        parsed.data.mekanikId !== undefined
          ? parsed.data.mekanikId
          : isMekanik && existing.mekanikId === null
            ? auth.user.mekanikId
            : existing.mekanikId;

      await tx.transaksiServis.update({
        where: { id },
        data: {
          mekanikId: resolvedMekanikId,
          ...(parsed.data.kilometerSaatServis !== undefined && {
            kilometerSaatServis: parsed.data.kilometerSaatServis,
          }),
          ...(!isMekanik &&
            parsed.data.keluhan !== undefined && {
              keluhan: parsed.data.keluhan.trim(),
            }),
          ...(parsed.data.catatanMekanik !== undefined && {
            catatanMekanik: parsed.data.catatanMekanik?.trim() || null,
          }),
          status: nextStatus,
          subtotalJasa,
          subtotalSukuCadang,
          diskon,
          pajak,
          totalBiaya,
          ...(nextStatus === "SELESAI" && !existing.tanggalSelesai
            ? { tanggalSelesai: new Date() }
            : {}),
        },
      });

      // ATURAN BISNIS: Potong stok otomatis hanya saat status menjadi SELESAI / DIBAYAR
      if (nextStatus === "SELESAI" || nextStatus === "DIBAYAR") {
        await deductServiceStockIfNeeded(tx, id, auth.user.userId);
      }

      // Sinkronkan status TERSEDIA / SIBUK mekanik lama & baru
      await syncMekanikStatus(tx, existing.mekanikId);
      if (resolvedMekanikId && resolvedMekanikId !== existing.mekanikId) {
        await syncMekanikStatus(tx, resolvedMekanikId);
      }

      return tx.transaksiServis.findUnique({
        where: { id },
        include: {
          pelanggan: true,
          kendaraan: { include: { merek: true } },
          mekanik: true,
          detailJasa: { include: { jasaServis: true } },
          detailSukuCadang: { include: { sukuCadang: true } },
          pembayaran: true,
        },
      });
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal memperbarui transaksi servis");
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const existing = await prisma.transaksiServis.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan" },
        { status: 404 }
      );
    }
    if (existing.stokTerpotong || existing.status === "DIBAYAR") {
      return NextResponse.json(
        { error: "Transaksi yang sudah selesai atau dibayar tidak boleh dihapus." },
        { status: 400 }
      );
    }
    await prisma.$transaction(async (tx) => {
      await tx.transaksiServis.delete({ where: { id } });
      await syncMekanikStatus(tx, existing.mekanikId);
    });
    return NextResponse.json({ message: "Transaksi dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus transaksi servis");
  }
}
