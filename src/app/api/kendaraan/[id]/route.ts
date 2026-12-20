import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateSchema = z.object({
  pelangganId: z.coerce.number().int().positive().optional(),
  merekId: z.coerce.number().int().positive().optional(),
  platNomor: z.string().min(3).optional(),
  jenisKendaraan: z.enum(["MOBIL", "MOTOR"]).optional(),
  modelTipe: z.string().min(2).optional(),
  tahun: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  warna: z.string().optional().nullable(),
  noRangka: z.string().optional().nullable(),
  noMesin: z.string().optional().nullable(),
  kilometerTerakhir: z.coerce.number().int().min(0).optional(),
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
    const isMekanik = auth.user.role === "MEKANIK";
    const data = await prisma.kendaraan.findUnique({
      where: { id },
      include: {
        pelanggan: isMekanik
          ? { select: { id: true, kodePelanggan: true, namaPelanggan: true } }
          : true,
        merek: true,
        transaksiServis: {
          orderBy: { tanggalMasuk: "desc" },
          include: {
            mekanik: true,
            detailJasa: { include: { jasaServis: true } },
            detailSukuCadang: { include: { sukuCadang: true } },
            ...(!isMekanik ? { pembayaran: true } : {}),
          },
        },
      },
    });
    if (!data) {
      return NextResponse.json({ error: "Kendaraan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal mengambil riwayat kendaraan");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.kendaraan.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.platNomor
          ? { platNomor: parsed.data.platNomor.trim().toUpperCase() }
          : {}),
      },
      include: { pelanggan: true, merek: true },
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah kendaraan");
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
    await prisma.kendaraan.delete({ where: { id } });
    return NextResponse.json({ message: "Kendaraan dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus kendaraan");
  }
}
