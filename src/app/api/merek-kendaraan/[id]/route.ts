import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateSchema = z.object({
  namaMerek: z.string().min(2).optional(),
  jenis: z.enum(["MOBIL", "MOTOR", "KEDUANYA"]).optional(),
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
    const updated = await prisma.merekKendaraan.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah merek kendaraan");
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
    await prisma.merekKendaraan.delete({ where: { id } });
    return NextResponse.json({ message: "Merek dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus merek kendaraan");
  }
}
