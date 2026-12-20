import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

const schema = z.object({
  namaKategori: z.string().min(2, "Nama kategori minimal 2 karakter"),
  deskripsi: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await prisma.kategoriSukuCadang.findMany({
      orderBy: { namaKategori: "asc" },
      include: { _count: { select: { sukuCadang: true } } },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat kategori suku cadang");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.kategoriSukuCadang.create({
      data: {
        namaKategori: parsed.data.namaKategori.trim(),
        deskripsi: parsed.data.deskripsi?.trim() || null,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah kategori suku cadang");
  }
}
