import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateSchema = z.object({
  namaSupplier: z.string().min(2).optional(),
  kontakPerson: z.string().optional().nullable(),
  noHp: z.string().min(6).optional(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  alamat: z.string().optional().nullable(),
});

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

    const updated = await prisma.supplier.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.email !== undefined
          ? { email: parsed.data.email?.trim() || null }
          : {}),
      },
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah supplier");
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
    await prisma.supplier.delete({ where: { id } });
    return NextResponse.json({ message: "Supplier dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus supplier");
  }
}
