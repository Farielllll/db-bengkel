import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { getWibDateKey } from "@/lib/format";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    // Hitung batas waktu akurat berdasarkan zona waktu WIB (UTC+7)
    const todayWibKey = getWibDateKey(new Date()); // YYYY-MM-DD
    const startOfDay = new Date(`${todayWibKey}T00:00:00+07:00`);
    const monthPrefix = todayWibKey.slice(0, 7); // YYYY-MM
    const startOfMonth = new Date(`${monthPrefix}-01T00:00:00+07:00`);
    const sevenDaysAgo = new Date(startOfDay.getTime() - 6 * 24 * 60 * 60 * 1000);

    const role = auth.user.role;

    // Dashboard Khusus Mekanik (tanpa data finansial/omzet sensitif)
    if (role === "MEKANIK") {
      const mekanikId = auth.user.mekanikId ?? null;

      const [myWorkOrders, unassignedServis, selesaiHariIniCount] =
        await Promise.all([
          mekanikId
            ? prisma.transaksiServis.findMany({
                where: {
                  mekanikId,
                  status: { in: ["ANTRIAN", "DIPERIKSA", "DIKERJAKAN"] },
                },
                orderBy: { tanggalMasuk: "asc" },
                include: {
                  pelanggan: { select: { namaPelanggan: true, noHp: true } },
                  kendaraan: {
                    select: {
                      platNomor: true,
                      jenisKendaraan: true,
                      modelTipe: true,
                      merek: { select: { namaMerek: true } },
                    },
                  },
                  detailJasa: {
                    include: { jasaServis: { select: { estimasiMenit: true, namaJasa: true } } },
                  },
                  _count: { select: { detailJasa: true, detailSukuCadang: true } },
                },
              })
            : Promise.resolve([]),
          prisma.transaksiServis.findMany({
            where: {
              mekanikId: null,
              status: "ANTRIAN",
            },
            orderBy: { tanggalMasuk: "asc" },
            take: 10,
            include: {
              pelanggan: { select: { namaPelanggan: true } },
              kendaraan: {
                select: {
                  platNomor: true,
                  jenisKendaraan: true,
                  modelTipe: true,
                  merek: { select: { namaMerek: true } },
                },
              },
              detailJasa: {
                include: { jasaServis: { select: { estimasiMenit: true } } },
              },
            },
          }),
          mekanikId
            ? prisma.transaksiServis.count({
                where: {
                  mekanikId,
                  status: { in: ["SELESAI", "DIBAYAR"] },
                  tanggalSelesai: { gte: startOfDay },
                },
              })
            : Promise.resolve(0),
        ]);

      const antreanSaya = myWorkOrders.filter((w) => w.status === "ANTRIAN").length;
      const dikerjakanSaya = myWorkOrders.filter(
        (w) => w.status === "DIPERIKSA" || w.status === "DIKERJAKAN"
      ).length;

      return NextResponse.json({
        data: {
          role,
          user: { namaLengkap: auth.user.namaLengkap },
          mekanikId,
          mechanicKpi: {
            tugasAktif: myWorkOrders.length,
            antreanSaya,
            dikerjakanSaya,
            selesaiHariIni: selesaiHariIniCount,
            unassignedCount: unassignedServis.length,
          },
          myActiveServis: myWorkOrders.map((w) => ({
            id: w.id,
            noInvoice: w.noInvoice,
            tanggalMasuk: w.tanggalMasuk,
            status: w.status,
            keluhan: w.keluhan,
            pelanggan: w.pelanggan,
            kendaraan: w.kendaraan,
            estimasiMenit: w.detailJasa.reduce(
              (sum, d) => sum + d.jasaServis.estimasiMenit * d.qty,
              0
            ),
            jumlahJasa: w._count.detailJasa,
            jumlahPart: w._count.detailSukuCadang,
          })),
          unassignedServis: unassignedServis.map((w) => ({
            id: w.id,
            noInvoice: w.noInvoice,
            tanggalMasuk: w.tanggalMasuk,
            status: w.status,
            keluhan: w.keluhan,
            pelanggan: w.pelanggan,
            kendaraan: w.kendaraan,
            estimasiMenit: w.detailJasa.reduce(
              (sum, d) => sum + d.jasaServis.estimasiMenit * d.qty,
              0
            ),
          })),
        },
      });
    }

    // Dashboard Khusus Staff Gudang (fokus persediaan & mutasi stok)
    if (role === "GUDANG") {
      const [allParts, mutasiHariIniCount, recentMutasi, activeServisNeedParts] =
        await Promise.all([
          prisma.sukuCadang.findMany({
            where: { aktif: true },
            include: {
              kategori: { select: { namaKategori: true } },
              supplier: { select: { namaSupplier: true } },
            },
            orderBy: { stokSaatIni: "asc" },
          }),
          prisma.mutasiStok.count({
            where: { createdAt: { gte: startOfDay } },
          }),
          prisma.mutasiStok.findMany({
            orderBy: { createdAt: "desc" },
            take: 8,
            include: {
              sukuCadang: {
                select: { kodeSku: true, namaSukuCadang: true, satuan: true },
              },
              dicatatOleh: { select: { namaLengkap: true } },
              transaksiServis: { select: { noInvoice: true } },
            },
          }),
          prisma.transaksiServis.count({
            where: {
              status: { in: ["ANTRIAN", "DIPERIKSA", "DIKERJAKAN"] },
              detailSukuCadang: { some: {} },
            },
          }),
        ]);

      const lowStockItems = allParts.filter((p) => p.stokSaatIni <= p.stokMinimum);
      const outOfStockCount = allParts.filter((p) => p.stokSaatIni === 0).length;
      const nilaiAsetStok = allParts.reduce(
        (sum, p) => sum + Number(p.hargaBeli) * p.stokSaatIni,
        0
      );

      return NextResponse.json({
        data: {
          role,
          user: { namaLengkap: auth.user.namaLengkap },
          warehouseKpi: {
            totalSukuCadang: allParts.length,
            stokMenipisCount: lowStockItems.length,
            stokHabisCount: outOfStockCount,
            mutasiHariIni: mutasiHariIniCount,
            servisButuhPart: activeServisNeedParts,
            nilaiAsetStok,
          },
          lowStockItems: lowStockItems.slice(0, 10),
          recentMutasi,
        },
      });
    }

    // Dashboard Lengkap untuk ADMIN & KASIR
    const [
      totalPelanggan,
      totalKendaraan,
      allParts,
      statusGroups,
      paymentsMonth,
      paymentsToday,
      paymentsTodayByMethod,
      recentServis,
      readyToPayServis,
      payments7Days,
      activeMekaniks,
    ] = await Promise.all([
      prisma.pelanggan.count(),
      prisma.kendaraan.count(),
      prisma.sukuCadang.findMany({
        where: { aktif: true },
        include: { kategori: { select: { namaKategori: true } } },
        orderBy: { stokSaatIni: "asc" },
      }),
      prisma.transaksiServis.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.pembayaran.aggregate({
        where: { tanggalBayar: { gte: startOfMonth } },
        _sum: { totalTagihan: true },
        _count: { _all: true },
      }),
      prisma.pembayaran.aggregate({
        where: { tanggalBayar: { gte: startOfDay } },
        _sum: { totalTagihan: true },
        _count: { _all: true },
      }),
      prisma.pembayaran.groupBy({
        by: ["metodeBayar"],
        where: { tanggalBayar: { gte: startOfDay } },
        _sum: { totalTagihan: true },
        _count: { _all: true },
      }),
      prisma.transaksiServis.findMany({
        orderBy: { tanggalMasuk: "desc" },
        take: 16,
        include: {
          pelanggan: { select: { namaPelanggan: true } },
          kendaraan: {
            select: {
              platNomor: true,
              jenisKendaraan: true,
              modelTipe: true,
              merek: { select: { namaMerek: true } },
            },
          },
          mekanik: { select: { id: true, namaMekanik: true, kodeMekanik: true } },
        },
      }),
      prisma.transaksiServis.findMany({
        where: { status: "SELESAI" },
        orderBy: { tanggalSelesai: "asc" },
        take: 8,
        include: {
          pelanggan: { select: { namaPelanggan: true, noHp: true } },
          kendaraan: {
            select: {
              platNomor: true,
              jenisKendaraan: true,
              modelTipe: true,
              merek: { select: { namaMerek: true } },
            },
          },
          mekanik: { select: { id: true, namaMekanik: true } },
        },
      }),
      prisma.pembayaran.findMany({
        where: { tanggalBayar: { gte: sevenDaysAgo } },
        select: { tanggalBayar: true, totalTagihan: true },
      }),
      prisma.mekanik.findMany({
        where: { status: { not: "NONAKTIF" } },
        orderBy: { id: "asc" },
        select: {
          id: true,
          kodeMekanik: true,
          namaMekanik: true,
          spesialisasi: true,
          status: true,
          _count: {
            select: {
              transaksiServis: {
                where: { status: { in: ["ANTRIAN", "DIPERIKSA", "DIKERJAKAN"] } },
              },
            },
          },
        },
      }),
    ]);

    const lowStockItems = allParts.filter((p) => p.stokSaatIni <= p.stokMinimum);
    const statusMap: Record<string, number> = {
      ANTRIAN: 0,
      DIPERIKSA: 0,
      DIKERJAKAN: 0,
      SELESAI: 0,
      DIBAYAR: 0,
      BATAL: 0,
    };
    for (const g of statusGroups) {
      statusMap[g.status] = g._count._all;
    }

    const activeServiceCount =
      statusMap.ANTRIAN + statusMap.DIPERIKSA + statusMap.DIKERJAKAN;

    // Tren pendapatan 7 hari terakhir (akurat zona waktu WIB)
    const trendMap = new Map<string, { total: number; count: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      const key = getWibDateKey(d);
      trendMap.set(key, { total: 0, count: 0 });
    }
    for (const pay of payments7Days) {
      const key = getWibDateKey(pay.tanggalBayar);
      const cur = trendMap.get(key);
      if (cur) {
        cur.total += Number(pay.totalTagihan);
        cur.count += 1;
      }
    }

    const revenueTrend = Array.from(trendMap.entries()).map(([tanggal, val]) => ({
      tanggal,
      label: new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "short",
      }).format(new Date(`${tanggal}T12:00:00+07:00`)),
      total: val.total,
      count: val.count,
    }));

    const metodeBayarHariIni = paymentsTodayByMethod.map((m) => ({
      metode: m.metodeBayar,
      jumlah: m._count._all,
      total: Number(m._sum.totalTagihan ?? 0),
    }));

    const mekaniks = activeMekaniks.map((m) => ({
      id: m.id,
      kodeMekanik: m.kodeMekanik,
      namaMekanik: m.namaMekanik,
      spesialisasi: m.spesialisasi,
      status: m.status,
      activeCount: m._count.transaksiServis,
    }));

    return NextResponse.json({
      data: {
        role,
        user: { namaLengkap: auth.user.namaLengkap },
        kpi: {
          omzetHariIni: Number(paymentsToday._sum.totalTagihan ?? 0),
          transaksiBayarHariIni: paymentsToday._count._all,
          omzetBulanIni: Number(paymentsMonth._sum.totalTagihan ?? 0),
          transaksiBayarBulanIni: paymentsMonth._count._all,
          servisAktif: activeServiceCount,
          menungguBayar: statusMap.SELESAI,
          totalPelanggan,
          totalKendaraan,
          totalSukuCadang: allParts.length,
          stokMenipisCount: lowStockItems.length,
        },
        metodeBayarHariIni,
        statusBreakdown: statusMap,
        revenueTrend,
        mekaniks,
        lowStockItems: lowStockItems.slice(0, 8),
        recentServis,
        readyToPayServis,
      },
    });
  } catch (err) {
    return handleApiError(err, "Gagal memuat ringkasan dashboard");
  }
}
