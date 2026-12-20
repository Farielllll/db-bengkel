import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";
import { deductServiceStockIfNeeded, syncMekanikStatus } from "@/lib/servis-stock";

const paymentSchema = z.object({
  transaksiServisId: z.coerce.number().int().positive(),
  metodeBayar: z.enum(["TUNAI", "TRANSFER", "QRIS", "KARTU"]),
  jumlahBayar: z.coerce.number().min(0),
  noReferensi: z.string().optional().nullable(),
  catatan: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await prisma.pembayaran.findMany({
      orderBy: { tanggalBayar: "desc" },
      take: 100,
      include: {
        kasir: { select: { namaLengkap: true } },
        transaksiServis: {
          select: {
            id: true,
            noInvoice: true,
            pelanggan: { select: { namaPelanggan: true } },
            kendaraan: { select: { platNomor: true, modelTipe: true } },
          },
        },
      },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat riwayat pembayaran");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = paymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { transaksiServisId, metodeBayar, jumlahBayar, noReferensi, catatan } =
      parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const servis = await tx.transaksiServis.findUnique({
        where: { id: transaksiServisId },
        include: { pembayaran: true },
      });

      if (!servis) {
        throw new Error("APP_ERROR: Transaksi servis tidak ditemukan.");
      }
      if (servis.pembayaran || servis.status === "DIBAYAR") {
        throw new Error("APP_ERROR: Transaksi ini sudah dibayar lunas.");
      }
      if (servis.status === "BATAL") {
        throw new Error("APP_ERROR: Transaksi yang dibatalkan tidak bisa dibayar.");
      }

      const totalTagihan = Number(servis.totalBiaya);
      if (jumlahBayar < totalTagihan) {
        throw new Error(
          `APP_ERROR: Pembayaran harus lunas. Jumlah bayar kurang dari total tagihan (${totalTagihan}).`
        );
      }

      // Pastikan stok terpotong secara atomik jika kasir langsung memproses bayar
      await deductServiceStockIfNeeded(tx, transaksiServisId, auth.user.userId);

      const kembalian = Math.max(0, jumlahBayar - totalTagihan);

      const pembayaran = await tx.pembayaran.create({
        data: {
          transaksiServisId,
          kasirId: auth.user.userId,
          noPembayaran: generateCode("PAY"),
          metodeBayar,
          totalTagihan,
          jumlahBayar,
          kembalian,
          noReferensi: noReferensi?.trim() || null,
          catatan: catatan?.trim() || null,
        },
        include: {
          kasir: { select: { namaLengkap: true } },
        },
      });

      await tx.transaksiServis.update({
        where: { id: transaksiServisId },
        data: {
          status: "DIBAYAR",
          tanggalSelesai: servis.tanggalSelesai ?? new Date(),
        },
      });

      await syncMekanikStatus(tx, servis.mekanikId);

      return pembayaran;
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal memproses pembayaran");
  }
}
