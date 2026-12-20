import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateSchema = z.object({
  namaPelanggan: z.string().min(2).optional(),
  noHp: z.string().min(6).optional(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  alamat: z.string().optional().nullable(),
  catatan: z.string().optional().nullable(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const data = await prisma.pelanggan.findUnique({
      where: { id },
      include: {
        kendaraan: { include: { merek: true } },
        transaksiServis: {
          orderBy: { tanggalMasuk: "desc" },
          take: 20,
          include: { kendaraan: true, mekanik: true },
        },
      },
    });
    if (!data) {
      return NextResponse.json({ error: "Pelanggan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal mengambil detail pelanggan");
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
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

    const updated = await prisma.pelanggan.update({
      where: { id },
      data: {
        ...(parsed.data.namaPelanggan !== undefined && {
          namaPelanggan: parsed.data.namaPelanggan.trim(),
        }),
        ...(parsed.data.noHp !== undefined && { noHp: parsed.data.noHp.trim() }),
        ...(parsed.data.email !== undefined && {
          email: parsed.data.email?.trim() || null,
        }),
        ...(parsed.data.alamat !== undefined && {
          alamat: parsed.data.alamat?.trim() || null,
        }),
        ...(parsed.data.catatan !== undefined && {
          catatan: parsed.data.catatan?.trim() || null,
        }),
      },
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah pelanggan");
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    await prisma.pelanggan.delete({ where: { id } });
    return NextResponse.json({ message: "Pelanggan dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus pelanggan");
  }
}
