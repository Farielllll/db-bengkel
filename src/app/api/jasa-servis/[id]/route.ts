import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateSchema = z.object({
  kategoriJasaId: z.coerce.number().int().positive().optional(),
  namaJasa: z.string().min(2).optional(),
  jenisKendaraan: z.enum(["MOBIL", "MOTOR", "KEDUANYA"]).optional(),
  hargaJasa: z.coerce.number().min(0).optional(),
  estimasiMenit: z.coerce.number().int().min(5).optional(),
  aktif: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN"]);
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

    const updated = await prisma.jasaServis.update({
      where: { id },
      data: parsed.data,
      include: { kategoriJasa: true },
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah jasa servis");
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    await prisma.jasaServis.delete({ where: { id } });
    return NextResponse.json({ message: "Jasa servis dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus jasa servis");
  }
}
