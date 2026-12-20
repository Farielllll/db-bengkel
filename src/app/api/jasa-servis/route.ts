import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";

const schema = z.object({
  kategoriJasaId: z.coerce.number().int().positive("Kategori jasa wajib dipilih"),
  kodeJasa: z.string().optional(),
  namaJasa: z.string().min(2, "Nama jasa minimal 2 karakter"),
  jenisKendaraan: z.enum(["MOBIL", "MOTOR", "KEDUANYA"]).default("KEDUANYA"),
  hargaJasa: z.coerce.number().min(0, "Harga tidak boleh negatif"),
  estimasiMenit: z.coerce.number().int().min(5).default(30),
  aktif: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const aktifOnly = request.nextUrl.searchParams.get("aktif") === "true";
    const data = await prisma.jasaServis.findMany({
      where: aktifOnly ? { aktif: true } : undefined,
      orderBy: [{ kategoriJasaId: "asc" }, { namaJasa: "asc" }],
      include: { kategoriJasa: true },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat jasa servis");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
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

    const created = await prisma.jasaServis.create({
      data: {
        kategoriJasaId: parsed.data.kategoriJasaId,
        kodeJasa: parsed.data.kodeJasa?.trim() || generateCode("JSA"),
        namaJasa: parsed.data.namaJasa.trim(),
        jenisKendaraan: parsed.data.jenisKendaraan,
        hargaJasa: parsed.data.hargaJasa,
        estimasiMenit: parsed.data.estimasiMenit,
        aktif: parsed.data.aktif ?? true,
      },
      include: { kategoriJasa: true },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah jasa servis");
  }
}
