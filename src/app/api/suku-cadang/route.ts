import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";

const schema = z.object({
  kategoriId: z.coerce.number().int().positive("Kategori wajib dipilih"),
  supplierId: z.coerce.number().int().positive().optional().nullable(),
  kodeSku: z.string().optional(),
  namaSukuCadang: z.string().min(2, "Nama suku cadang minimal 2 karakter"),
  satuan: z.string().min(1).default("PCS"),
  hargaBeli: z.coerce.number().min(0),
  hargaJual: z.coerce.number().min(0),
  stokSaatIni: z.coerce.number().int().min(0).default(0),
  stokMinimum: z.coerce.number().int().min(0).default(5),
  lokasiRak: z.string().optional().nullable(),
  aktif: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const kategoriId = request.nextUrl.searchParams.get("kategoriId");
    const lowStockOnly = request.nextUrl.searchParams.get("lowStock") === "true";
    const aktifOnly = request.nextUrl.searchParams.get("aktif") === "true";

    const items = await prisma.sukuCadang.findMany({
      where: {
        ...(aktifOnly ? { aktif: true } : {}),
        ...(kategoriId ? { kategoriId: Number(kategoriId) } : {}),
        ...(q
          ? {
              OR: [
                { kodeSku: { contains: q, mode: "insensitive" } },
                { namaSukuCadang: { contains: q, mode: "insensitive" } },
                { lokasiRak: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { namaSukuCadang: "asc" },
      include: {
        kategori: true,
        supplier: { select: { id: true, namaSupplier: true } },
      },
    });

    const filtered = lowStockOnly
      ? items.filter((item) => item.stokSaatIni <= item.stokMinimum)
      : items;

    const canSeeCost =
      auth.user.role === "ADMIN" || auth.user.role === "GUDANG";
    const result = canSeeCost
      ? filtered
      : filtered.map((item) => ({ ...item, hargaBeli: null }));

    return NextResponse.json({ data: result });
  } catch (err) {
    return handleApiError(err, "Gagal memuat persediaan suku cadang");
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

    const created = await prisma.$transaction(async (tx) => {
      const part = await tx.sukuCadang.create({
        data: {
          kategoriId: parsed.data.kategoriId,
          supplierId: parsed.data.supplierId || null,
          kodeSku: parsed.data.kodeSku?.trim().toUpperCase() || generateCode("SKU"),
          namaSukuCadang: parsed.data.namaSukuCadang.trim(),
          satuan: parsed.data.satuan.trim().toUpperCase(),
          hargaBeli: parsed.data.hargaBeli,
          hargaJual: parsed.data.hargaJual,
          stokSaatIni: parsed.data.stokSaatIni,
          stokMinimum: parsed.data.stokMinimum,
          lokasiRak: parsed.data.lokasiRak?.trim() || null,
          aktif: parsed.data.aktif ?? true,
        },
        include: { kategori: true, supplier: true },
      });

      if (parsed.data.stokSaatIni > 0) {
        await tx.mutasiStok.create({
          data: {
            sukuCadangId: part.id,
            supplierId: part.supplierId,
            dicatatOlehId: auth.user.userId,
            tipeMutasi: "MASUK_RESTOCK",
            qty: parsed.data.stokSaatIni,
            stokSebelum: 0,
            stokSesudah: parsed.data.stokSaatIni,
            hargaSatuan: parsed.data.hargaBeli,
            noReferensi: "STOK-AWAL",
            catatan: "Pencatatan stok awal master suku cadang",
          },
        });
      }

      return part;
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah suku cadang");
  }
}
