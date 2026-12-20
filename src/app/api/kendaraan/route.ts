import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

const kendaraanSchema = z.object({
  pelangganId: z.coerce.number().int().positive("Pelanggan wajib dipilih"),
  merekId: z.coerce.number().int().positive("Merek wajib dipilih"),
  platNomor: z.string().min(3, "Plat nomor wajib diisi"),
  jenisKendaraan: z.enum(["MOBIL", "MOTOR"]),
  modelTipe: z.string().min(2, "Model/tipe kendaraan wajib diisi"),
  tahun: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  warna: z.string().optional().nullable(),
  noRangka: z.string().optional().nullable(),
  noMesin: z.string().optional().nullable(),
  kilometerTerakhir: z.coerce.number().int().min(0).default(0),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const pelangganId = request.nextUrl.searchParams.get("pelangganId");
    const jenis = request.nextUrl.searchParams.get("jenis");

    const data = await prisma.kendaraan.findMany({
      where: {
        ...(pelangganId ? { pelangganId: Number(pelangganId) } : {}),
        ...(jenis === "MOBIL" || jenis === "MOTOR" ? { jenisKendaraan: jenis } : {}),
        ...(q
          ? {
              OR: [
                { platNomor: { contains: q, mode: "insensitive" } },
                { modelTipe: { contains: q, mode: "insensitive" } },
                { pelanggan: { namaPelanggan: { contains: q, mode: "insensitive" } } },
                { merek: { namaMerek: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: {
        pelanggan: {
          select: {
            id: true,
            kodePelanggan: true,
            namaPelanggan: true,
            ...(auth.user.role !== "MEKANIK" ? { noHp: true } : {}),
          },
        },
        merek: true,
        _count: { select: { transaksiServis: true } },
      },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat data kendaraan");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = kendaraanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.kendaraan.create({
      data: {
        pelangganId: parsed.data.pelangganId,
        merekId: parsed.data.merekId,
        platNomor: parsed.data.platNomor.trim().toUpperCase(),
        jenisKendaraan: parsed.data.jenisKendaraan,
        modelTipe: parsed.data.modelTipe.trim(),
        tahun: parsed.data.tahun || null,
        warna: parsed.data.warna?.trim() || null,
        noRangka: parsed.data.noRangka?.trim() || null,
        noMesin: parsed.data.noMesin?.trim() || null,
        kilometerTerakhir: parsed.data.kilometerTerakhir,
      },
      include: { pelanggan: true, merek: true },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah kendaraan");
  }
}
