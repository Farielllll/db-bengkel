import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";

const createUserSchema = z.object({
  roleId: z.coerce.number().int().positive(),
  namaLengkap: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  noHp: z.string().optional().nullable(),
  aktif: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const users = await prisma.user.findMany({
      orderBy: { id: "asc" },
      select: {
        id: true,
        roleId: true,
        namaLengkap: true,
        email: true,
        noHp: true,
        aktif: true,
        createdAt: true,
        role: true,
        profilMekanik: { select: { id: true, kodeMekanik: true } },
      },
    });
    return NextResponse.json({ data: users });
  } catch (err) {
    return handleApiError(err, "Gagal memuat daftar pengguna");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const created = await prisma.user.create({
      data: {
        roleId: parsed.data.roleId,
        namaLengkap: parsed.data.namaLengkap.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        passwordHash,
        noHp: parsed.data.noHp?.trim() || null,
        aktif: parsed.data.aktif ?? true,
      },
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

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal menambah pengguna");
  }
}
