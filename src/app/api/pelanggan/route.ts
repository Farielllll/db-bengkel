import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";

const pelangganSchema = z.object({
  kodePelanggan: z.string().optional(),
  namaPelanggan: z.string().min(2, "Nama pelanggan minimal 2 karakter"),
  noHp: z.string().min(6, "Nomor HP minimal 6 digit"),
  email: z.string().email("Format email tidak valid").optional().or(z.literal("")).nullable(),
  alamat: z.string().optional().nullable(),
  catatan: z.string().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const data = await prisma.pelanggan.findMany({
      where: q
        ? {
            OR: [
              { namaPelanggan: { contains: q, mode: "insensitive" } },
              { kodePelanggan: { contains: q, mode: "insensitive" } },
              { noHp: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { kendaraan: true, transaksiServis: true } },
      },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat data pelanggan");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = pelangganSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.pelanggan.create({
      data: {
        kodePelanggan: parsed.data.kodePelanggan?.trim() || generateCode("PLG"),
        namaPelanggan: parsed.data.namaPelanggan.trim(),
        noHp: parsed.data.noHp.trim(),
        email: parsed.data.email?.trim() || null,
        alamat: parsed.data.alamat?.trim() || null,
        catatan: parsed.data.catatan?.trim() || null,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah pelanggan");
  }
}
