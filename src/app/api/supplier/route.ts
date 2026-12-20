import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";

const schema = z.object({
  kodeSupplier: z.string().optional(),
  namaSupplier: z.string().min(2, "Nama supplier minimal 2 karakter"),
  kontakPerson: z.string().optional().nullable(),
  noHp: z.string().min(6, "Nomor telepon/HP minimal 6 karakter"),
  email: z.string().email("Format email tidak valid").optional().or(z.literal("")).nullable(),
  alamat: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "GUDANG", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const data = await prisma.supplier.findMany({
      orderBy: { namaSupplier: "asc" },
      include: { _count: { select: { sukuCadang: true, mutasiStok: true } } },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat data supplier");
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

    const created = await prisma.supplier.create({
      data: {
        kodeSupplier: parsed.data.kodeSupplier?.trim() || generateCode("SUP"),
        namaSupplier: parsed.data.namaSupplier.trim(),
        kontakPerson: parsed.data.kontakPerson?.trim() || null,
        noHp: parsed.data.noHp.trim(),
        email: parsed.data.email?.trim() || null,
        alamat: parsed.data.alamat?.trim() || null,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah supplier");
  }
}
