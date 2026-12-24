import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateSchema = z.object({
  kategoriId: z.coerce.number().int().positive().optional(),
  supplierId: z.coerce.number().int().positive().optional().nullable(),
  namaSukuCadang: z.string().min(2).optional(),
  satuan: z.string().min(1).optional(),
  hargaBeli: z.coerce.number().min(0).optional(),
  hargaJual: z.coerce.number().min(0).optional(),
  stokSaatIni: z.coerce.number().int().min(0).optional(),
  alasanKoreksiStok: z.string().max(255).optional().nullable(),
  stokMinimum: z.coerce.number().int().min(0).optional(),
  lokasiRak: z.string().optional().nullable(),
  aktif: z.boolean().optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const data = await prisma.sukuCadang.findUnique({
      where: { id },
      include: {
        kategori: true,
        supplier: true,
        mutasiStok: {
          orderBy: { createdAt: "desc" },
          take: 30,
          include: {
            supplier: { select: { namaSupplier: true } },
            dicatatOleh: { select: { namaLengkap: true } },
            transaksiServis: { select: { noInvoice: true } },
          },
        },
      },
    });
    if (!data) {
      return NextResponse.json({ error: "Suku cadang tidak ditemukan" }, { status: 404 });
    }
    const canSeeCost =
      auth.user.role === "ADMIN" || auth.user.role === "GUDANG";
    return NextResponse.json({
      data: canSeeCost ? data : { ...data, hargaBeli: null },
    });
  } catch (err) {
    return handleApiError(err, "Gagal mengambil detail suku cadang");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "GUDANG"]);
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

    const { alasanKoreksiStok, ...updateFields } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.sukuCadang.findUnique({ where: { id } });
      if (!existing) {
        throw new Error("APP_ERROR: Suku cadang tidak ditemukan.");
      }

      const nextStok = updateFields.stokSaatIni;
      const stockChanged =
        nextStok !== undefined && nextStok !== existing.stokSaatIni;

      const saved = await tx.sukuCadang.update({
        where: { id },
        data: updateFields,
        include: { kategori: true, supplier: true },
      });

      if (stockChanged && nextStok !== undefined) {
        await tx.mutasiStok.create({
          data: {
            sukuCadangId: id,
            supplierId: saved.supplierId ?? null,
            dicatatOlehId: auth.user.userId,
            tipeMutasi: "PENYESUAIAN_OPNAME",
            qty: nextStok - existing.stokSaatIni,
            stokSebelum: existing.stokSaatIni,
            stokSesudah: nextStok,
            hargaSatuan: saved.hargaBeli,
            catatan:
              alasanKoreksiStok?.trim() ||
              "Koreksi stok langsung dari halaman Suku Cadang",
          },
        });
      }

      return saved;
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah suku cadang");
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    await prisma.sukuCadang.delete({ where: { id } });
    return NextResponse.json({ message: "Suku cadang dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus suku cadang");
  }
}
