import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { escapeCsvCell } from "@/lib/format";

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const type = request.nextUrl.searchParams.get("type") || "pendapatan";
    const format = request.nextUrl.searchParams.get("format") || "json";
    const fromRaw = request.nextUrl.searchParams.get("from");
    const toRaw = request.nextUrl.searchParams.get("to");

    // Proteksi tab laporan berdasarkan role
    if (type === "pendapatan" && auth.user.role === "GUDANG") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    if (type === "mekanik" && auth.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    if (type === "stok" && auth.user.role === "KASIR") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    // Parse rentang tanggal dalam zona waktu WIB (UTC+7)
    const fromDate = fromRaw
      ? new Date(`${fromRaw}T00:00:00+07:00`)
      : new Date(Date.now() - 30 * 86400000);
    const toDate = toRaw
      ? new Date(`${toRaw}T23:59:59.999+07:00`)
      : new Date();

    if (type === "pendapatan") {
      const payments = await prisma.pembayaran.findMany({
        where: {
          tanggalBayar: { gte: fromDate, lte: toDate },
        },
        orderBy: { tanggalBayar: "desc" },
        include: {
          kasir: { select: { namaLengkap: true } },
          transaksiServis: {
            include: {
              pelanggan: { select: { namaPelanggan: true } },
              kendaraan: {
                select: {
                  platNomor: true,
                  jenisKendaraan: true,
                  modelTipe: true,
                },
              },
              mekanik: { select: { namaMekanik: true } },
              detailSukuCadang: {
                include: { sukuCadang: { select: { hargaBeli: true } } },
              },
            },
          },
        },
      });

      const rows = payments.map((p) => {
        const estimasiModalPart = p.transaksiServis.detailSukuCadang.reduce(
          (sum, item) => sum + Number(item.sukuCadang.hargaBeli) * item.qty,
          0
        );
        const subtotalPart = Number(p.transaksiServis.subtotalSukuCadang);
        return {
          noPembayaran: p.noPembayaran,
          noInvoice: p.transaksiServis.noInvoice,
          tanggalBayar: p.tanggalBayar.toISOString(),
          pelanggan: p.transaksiServis.pelanggan.namaPelanggan,
          kendaraan: `${p.transaksiServis.kendaraan.platNomor} (${p.transaksiServis.kendaraan.modelTipe})`,
          mekanik: p.transaksiServis.mekanik?.namaMekanik || "-",
          kasir: p.kasir.namaLengkap,
          metodeBayar: p.metodeBayar,
          subtotalJasa: Number(p.transaksiServis.subtotalJasa),
          subtotalSukuCadang: subtotalPart,
          estimasiMarginPart: subtotalPart - estimasiModalPart,
          diskon: Number(p.transaksiServis.diskon),
          pajak: Number(p.transaksiServis.pajak),
          totalTagihan: Number(p.totalTagihan),
        };
      });

      if (format === "csv") {
        const headers = [
          "No Pembayaran",
          "No Invoice",
          "Tanggal Bayar",
          "Pelanggan",
          "Kendaraan",
          "Mekanik",
          "Kasir",
          "Metode Bayar",
          "Subtotal Jasa",
          "Subtotal Suku Cadang",
          "Diskon",
          "Pajak",
          "Total Tagihan",
        ];
        const csvLines = [
          headers.join(","),
          ...rows.map((r) =>
            [
              r.noPembayaran,
              r.noInvoice,
              r.tanggalBayar,
              r.pelanggan,
              r.kendaraan,
              r.mekanik,
              r.kasir,
              r.metodeBayar,
              r.subtotalJasa,
              r.subtotalSukuCadang,
              r.diskon,
              r.pajak,
              r.totalTagihan,
            ]
              .map(escapeCsvCell)
              .join(",")
          ),
        ];
        return new NextResponse("\uFEFF" + csvLines.join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="laporan-pendapatan.csv"`,
          },
        });
      }

      const metodeTotals: Record<string, { count: number; total: number }> = {
        TUNAI: { count: 0, total: 0 },
        TRANSFER: { count: 0, total: 0 },
        QRIS: { count: 0, total: 0 },
        KARTU: { count: 0, total: 0 },
      };
      for (const r of rows) {
        if (!metodeTotals[r.metodeBayar]) {
          metodeTotals[r.metodeBayar] = { count: 0, total: 0 };
        }
        metodeTotals[r.metodeBayar].count += 1;
        metodeTotals[r.metodeBayar].total += r.totalTagihan;
      }

      const summary = {
        totalTransaksi: rows.length,
        totalJasa: rows.reduce((s, r) => s + r.subtotalJasa, 0),
        totalSukuCadang: rows.reduce((s, r) => s + r.subtotalSukuCadang, 0),
        totalDiskon: rows.reduce((s, r) => s + r.diskon, 0),
        totalPendapatan: rows.reduce((s, r) => s + r.totalTagihan, 0),
        ...(auth.user.role === "ADMIN"
          ? {
              estimasiMarginPart: rows.reduce(
                (s, r) => s + r.estimasiMarginPart,
                0
              ),
            }
          : {}),
      };

      const sanitizedRows =
        auth.user.role === "ADMIN"
          ? rows
          : rows.map(({ estimasiMarginPart: _omit, ...rest }) => rest);

      return NextResponse.json({
        data: sanitizedRows,
        summary,
        paymentBreakdown: metodeTotals,
      });
    }

    if (type === "mekanik") {
      const mekanikList = await prisma.mekanik.findMany({
        orderBy: { namaMekanik: "asc" },
        include: {
          transaksiServis: {
            where: {
              tanggalMasuk: { gte: fromDate, lte: toDate },
              status: { in: ["SELESAI", "DIBAYAR"] },
            },
          },
        },
      });

      const rows = mekanikList.map((m) => {
        const durations = m.transaksiServis
          .filter((t) => t.tanggalSelesai)
          .map((t) =>
            Math.max(
              1,
              Math.round(
                (new Date(t.tanggalSelesai!).getTime() -
                  new Date(t.tanggalMasuk).getTime()) /
                  60000
              )
            )
          );
        const rataRataMenit =
          durations.length > 0
            ? Math.round(
                durations.reduce((s, d) => s + d, 0) / durations.length
              )
            : 0;

        return {
          kodeMekanik: m.kodeMekanik,
          namaMekanik: m.namaMekanik,
          spesialisasi: m.spesialisasi,
          status: m.status,
          jumlahServisSelesai: m.transaksiServis.length,
          rataRataMenit,
          totalNilaiJasa: m.transaksiServis.reduce(
            (s, t) => s + Number(t.subtotalJasa),
            0
          ),
          totalOmzetServis: m.transaksiServis.reduce(
            (s, t) => s + Number(t.totalBiaya),
            0
          ),
        };
      });

      if (format === "csv") {
        const headers = [
          "Kode Mekanik",
          "Nama Mekanik",
          "Spesialisasi",
          "Status",
          "Jumlah Servis Selesai",
          "Rata-rata Durasi (Menit)",
          "Total Nilai Jasa",
          "Total Omzet Servis",
        ];
        const csvLines = [
          headers.join(","),
          ...rows.map((r) =>
            [
              r.kodeMekanik,
              r.namaMekanik,
              r.spesialisasi,
              r.status,
              r.jumlahServisSelesai,
              r.rataRataMenit,
              r.totalNilaiJasa,
              r.totalOmzetServis,
            ]
              .map(escapeCsvCell)
              .join(",")
          ),
        ];
        return new NextResponse("\uFEFF" + csvLines.join("\n"), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="laporan-kinerja-mekanik.csv"`,
          },
        });
      }

      return NextResponse.json({
        data: rows,
        summary: {
          totalMekanik: rows.length,
          totalServisSelesai: rows.reduce(
            (s, r) => s + r.jumlahServisSelesai,
            0
          ),
          totalNilaiJasa: rows.reduce((s, r) => s + r.totalNilaiJasa, 0),
          totalOmzetServis: rows.reduce((s, r) => s + r.totalOmzetServis, 0),
        },
      });
    }

    // Laporan Mutasi Stok
    const mutasi = await prisma.mutasiStok.findMany({
      where: {
        createdAt: { gte: fromDate, lte: toDate },
      },
      orderBy: { createdAt: "desc" },
      include: {
        sukuCadang: {
          select: { kodeSku: true, namaSukuCadang: true, satuan: true },
        },
        supplier: { select: { namaSupplier: true } },
        transaksiServis: { select: { noInvoice: true } },
        dicatatOleh: { select: { namaLengkap: true } },
      },
    });

    const rows = mutasi.map((m) => ({
      tanggal: m.createdAt.toISOString(),
      kodeSku: m.sukuCadang.kodeSku,
      namaSukuCadang: m.sukuCadang.namaSukuCadang,
      tipeMutasi: m.tipeMutasi,
      qty: m.qty,
      satuan: m.sukuCadang.satuan,
      stokSebelum: m.stokSebelum,
      stokSesudah: m.stokSesudah,
      referensi: m.transaksiServis?.noInvoice || m.noReferensi || "-",
      supplier: m.supplier?.namaSupplier || "-",
      dicatatOleh: m.dicatatOleh.namaLengkap,
      catatan: m.catatan || "-",
    }));

    if (format === "csv") {
      const headers = [
        "Tanggal",
        "Kode SKU",
        "Nama Suku Cadang",
        "Tipe Mutasi",
        "Qty",
        "Satuan",
        "Stok Sebelum",
        "Stok Sesudah",
        "Referensi",
        "Supplier",
        "Dicatat Oleh",
        "Catatan",
      ];
      const csvLines = [
        headers.join(","),
        ...rows.map((r) =>
          [
            r.tanggal,
            r.kodeSku,
            r.namaSukuCadang,
            r.tipeMutasi,
            r.qty,
            r.satuan,
            r.stokSebelum,
            r.stokSesudah,
            r.referensi,
            r.supplier,
            r.dicatatOleh,
            r.catatan,
          ]
            .map(escapeCsvCell)
            .join(",")
        ),
      ];
      return new NextResponse("\uFEFF" + csvLines.join("\n"), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="laporan-mutasi-stok.csv"`,
        },
      });
    }

    return NextResponse.json({
      data: rows,
      summary: {
        totalMutasi: rows.length,
        totalMasuk: rows
          .filter((r) => r.tipeMutasi === "MASUK_RESTOCK")
          .reduce((s, r) => s + r.qty, 0),
        totalKeluarServis: rows
          .filter((r) => r.tipeMutasi === "KELUAR_SERVIS")
          .reduce((s, r) => s + r.qty, 0),
      },
    });
  } catch (err) {
    return handleApiError(err, "Gagal membuat laporan");
  }
}
