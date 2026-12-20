import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export function handleApiError(err: unknown, fallbackMessage = "Terjadi kesalahan server") {
  console.error(err);

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = Array.isArray(err.meta?.target)
        ? (err.meta.target as string[]).join(", ")
        : "data unik";
      return NextResponse.json(
        { error: `Data duplikat terdeteksi pada kolom: ${target}.` },
        { status: 409 }
      );
    }
    if (err.code === "P2003") {
      return NextResponse.json(
        {
          error:
            "Data tidak dapat dihapus atau diubah karena masih digunakan oleh data terkait.",
        },
        { status: 409 }
      );
    }
    if (err.code === "P2025") {
      return NextResponse.json(
        { error: "Data yang diminta tidak ditemukan." },
        { status: 404 }
      );
    }
  }

  if (err instanceof Error && err.message.startsWith("APP_ERROR:")) {
    return NextResponse.json(
      { error: err.message.replace("APP_ERROR:", "").trim() },
      { status: 400 }
    );
  }

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

export function parseId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}
