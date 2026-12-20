import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

const createMutasiSchema = z.object({
  sukuCadangId: z.coerce.number().int().positive("Suku cadang wajib dipilih"),
  supplierId: z.coerce.number().int().positive().optional().nullable(),
  tipeMutasi: z.enum(["MASUK_RESTOCK", "PENYESUAIAN_OPNAME", "RETUR"]),
  qty: z.coerce.number().int("Qty harus bilangan bulat"),
  hargaSatuan: z.coerce.number().min(0).optional().nullable(),
  noReferensi: z.string().optional().nullable(),
  catatan: z.string().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const tipe = request.nextUrl.searchParams.get("tipe");
    const sukuCadangId = request.nextUrl.searchParams.get("sukuCadangId");
    const data = await prisma.mutasiStok.findMany({
      where: {
        ...(tipe ? { tipeMutasi: tipe as "MASUK_RESTOCK" | "KELUAR_SERVIS" | "PENYESUAIAN_OPNAME" | "RETUR" } : {}),
        ...(sukuCadangId ? { sukuCadangId: Number(sukuCadangId) } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        sukuCadang: { select: { id: true, kodeSku: true, namaSukuCadang: true, satuan: true } },
        supplier: { select: { id: true, namaSupplier: true } },
        transaksiServis: { select: { id: true, noInvoice: true } },
        dicatatOleh: { select: { id: true, namaLengkap: true } },
      },
    });
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat riwayat mutasi stok");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createMutasiSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { sukuCadangId, supplierId, tipeMutasi, qty, hargaSatuan, noReferensi, catatan } =
      parsed.data;

    if (tipeMutasi === "MASUK_RESTOCK" && qty <= 0) {
      return NextResponse.json(
        { error: "Jumlah restock harus lebih dari 0." },
        { status: 400 }
      );
    }
    if (tipeMutasi === "PENYESUAIAN_OPNAME" && qty < 0) {
      return NextResponse.json(
        { error: "Stok fisik hasil opname tidak boleh negatif." },
        { status: 400 }
      );
    }
    if (tipeMutasi === "RETUR" && qty <= 0) {
      return NextResponse.json(
        { error: "Jumlah retur harus lebih dari 0." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const part = await tx.sukuCadang.findUnique({ where: { id: sukuCadangId } });
      if (!part) {
        throw new Error("APP_ERROR: Suku cadang tidak ditemukan.");
      }

      const stokSebelum = part.stokSaatIni;
      let stokSesudah = stokSebelum;
      let recordedQty = qty;

      if (tipeMutasi === "MASUK_RESTOCK") {
        stokSesudah = stokSebelum + qty;
      } else if (tipeMutasi === "PENYESUAIAN_OPNAME") {
        // Pada Stock Opname, input `qty` adalah stok fisik aktual di rak
        stokSesudah = qty;
        recordedQty = qty - stokSebelum;
      } else if (tipeMutasi === "RETUR") {
        if (stokSebelum < qty) {
          throw new Error(
            `APP_ERROR: Stok saat ini (${stokSebelum}) tidak cukup untuk retur (${qty}).`
          );
        }
        stokSesudah = stokSebelum - qty;
      }

      await tx.sukuCadang.update({
        where: { id: sukuCadangId },
        data: {
          stokSaatIni: stokSesudah,
          ...(tipeMutasi === "MASUK_RESTOCK" && hargaSatuan !== undefined && hargaSatuan !== null
            ? { hargaBeli: hargaSatuan }
            : {}),
        },
      });

      const mutasi = await tx.mutasiStok.create({
        data: {
          sukuCadangId,
          supplierId: supplierId || part.supplierId || null,
          dicatatOlehId: auth.user.userId,
          tipeMutasi,
          qty: recordedQty,
          stokSebelum,
          stokSesudah,
          hargaSatuan: hargaSatuan ?? part.hargaBeli,
          noReferensi: noReferensi?.trim() || null,
          catatan: catatan?.trim() || null,
        },
        include: {
          sukuCadang: true,
          supplier: true,
          dicatatOleh: { select: { namaLengkap: true } },
        },
      });

      return mutasi;
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal mencatat mutasi stok");
  }
}
