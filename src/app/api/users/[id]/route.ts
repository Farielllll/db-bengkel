import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError, parseId } from "@/lib/api-error";

const updateUserSchema = z.object({
  roleId: z.coerce.number().int().positive().optional(),
  namaLengkap: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional().or(z.literal("")),
  noHp: z.string().optional().nullable(),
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
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    if (id === auth.user.userId && parsed.data.aktif === false) {
      return NextResponse.json(
        { error: "Tidak dapat menonaktifkan akun yang sedang Anda gunakan." },
        { status: 400 }
      );
    }

    if (id === auth.user.userId && parsed.data.roleId !== undefined) {
      const currentUser = await prisma.user.findUnique({
        where: { id },
        select: { roleId: true },
      });
      if (currentUser && parsed.data.roleId !== currentUser.roleId) {
        return NextResponse.json(
          { error: "Tidak dapat mengubah peran akun yang sedang Anda gunakan." },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    if (parsed.data.roleId !== undefined) updateData.roleId = parsed.data.roleId;
    if (parsed.data.namaLengkap !== undefined)
      updateData.namaLengkap = parsed.data.namaLengkap.trim();
    if (parsed.data.email !== undefined)
      updateData.email = parsed.data.email.trim().toLowerCase();
    if (parsed.data.noHp !== undefined)
      updateData.noHp = parsed.data.noHp?.trim() || null;
    if (parsed.data.aktif !== undefined) updateData.aktif = parsed.data.aktif;
    if (parsed.data.password && parsed.data.password.length >= 6) {
      updateData.passwordHash = await bcrypt.hash(parsed.data.password, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        roleId: true,
        namaLengkap: true,
        email: true,
        noHp: true,
        aktif: true,
        role: true,
      },
    });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleApiError(err, "Gagal mengubah pengguna");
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

  if (id === auth.user.userId) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun yang sedang login." },
      { status: 400 }
    );
  }

  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ message: "Pengguna dihapus" });
  } catch (err) {
    return handleApiError(err, "Gagal menghapus pengguna");
  }
}
