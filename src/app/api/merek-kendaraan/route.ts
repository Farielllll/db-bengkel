import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

const merekSchema = z.object({
  namaMerek: z.string().min(2, "Nama merek minimal 2 karakter"),
  jenis: z.enum(["MOBIL", "MOTOR", "KEDUANYA"]).default("KEDUANYA"),
});

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await prisma.merekKendaraan.findMany({
      orderBy: { namaMerek: "asc" },
      include: { _count: { select: { kendaraan: true } } },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat merek kendaraan");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = merekSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.merekKendaraan.create({
      data: {
        namaMerek: parsed.data.namaMerek.trim(),
        jenis: parsed.data.jenis,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah merek kendaraan");
  }
}
