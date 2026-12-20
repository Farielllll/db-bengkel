import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";

const mekanikSchema = z.object({
  userId: z.coerce.number().int().positive().optional().nullable(),
  kodeMekanik: z.string().optional(),
  namaMekanik: z.string().min(2, "Nama mekanik minimal 2 karakter"),
  spesialisasi: z.enum(["MOBIL", "MOTOR", "KEDUANYA"]).default("KEDUANYA"),
  noHp: z.string().optional().nullable(),
  status: z.enum(["TERSEDIA", "SIBUK", "NONAKTIF"]).default("TERSEDIA"),
});

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await prisma.mekanik.findMany({
      orderBy: { id: "asc" },
      include: {
        user: { select: { id: true, email: true, namaLengkap: true } },
        _count: { select: { transaksiServis: true } },
      },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat data mekanik");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = mekanikSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.mekanik.create({
      data: {
        userId: parsed.data.userId || null,
        kodeMekanik: parsed.data.kodeMekanik?.trim() || generateCode("MEK"),
        namaMekanik: parsed.data.namaMekanik.trim(),
        spesialisasi: parsed.data.spesialisasi,
        noHp: parsed.data.noHp?.trim() || null,
        status: parsed.data.status,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah mekanik");
  }
}
