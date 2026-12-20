import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { generateCode } from "@/lib/format";
import type { StatusServis } from "@prisma/client";

const createServisSchema = z.object({
  pelangganId: z.coerce.number().int().positive("Pelanggan wajib dipilih"),
  kendaraanId: z.coerce.number().int().positive("Kendaraan wajib dipilih"),
  mekanikId: z.coerce.number().int().positive().optional().nullable(),
  kilometerSaatServis: z.coerce.number().int().min(0).default(0),
  keluhan: z.string().min(3, "Keluhan pelanggan wajib diisi"),
  catatanMekanik: z.string().optional().nullable(),
  diskon: z.coerce.number().min(0).default(0),
  pajak: z.coerce.number().min(0).default(0),
  detailJasa: z
    .array(
      z.object({
        jasaServisId: z.coerce.number().int().positive(),
        qty: z.coerce.number().int().min(1).default(1),
        hargaSatuan: z.coerce.number().min(0),
        catatan: z.string().optional().nullable(),
      })
    )
    .default([]),
  detailSukuCadang: z
    .array(
      z.object({
        sukuCadangId: z.coerce.number().int().positive(),
        qty: z.coerce.number().int().min(1).default(1),
        hargaSatuan: z.coerce.number().min(0),
      })
    )
    .default([]),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR", "MEKANIK", "GUDANG"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const status = request.nextUrl.searchParams.get("status");
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const mine = request.nextUrl.searchParams.get("mine") === "true";

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      where.status = status as StatusServis;
    }
    if (mine && auth.user.mekanikId) {
      where.mekanikId = auth.user.mekanikId;
    }
    if (q) {
      where.OR = [
        { noInvoice: { contains: q, mode: "insensitive" } },
        { keluhan: { contains: q, mode: "insensitive" } },
        { pelanggan: { namaPelanggan: { contains: q, mode: "insensitive" } } },
        { kendaraan: { platNomor: { contains: q, mode: "insensitive" } } },
      ];
    }

    const data = await prisma.transaksiServis.findMany({
      where,
      orderBy: { tanggalMasuk: "desc" },
      include: {
        pelanggan: { select: { id: true, namaPelanggan: true, noHp: true } },
        kendaraan: {
          select: {
            id: true,
            platNomor: true,
            jenisKendaraan: true,
            modelTipe: true,
            merek: { select: { namaMerek: true } },
          },
        },
        mekanik: { select: { id: true, kodeMekanik: true, namaMekanik: true } },
        pembayaran: { select: { id: true, metodeBayar: true, tanggalBayar: true } },
        _count: { select: { detailJasa: true, detailSukuCadang: true } },
      },
    });

    return NextResponse.json({ data });
  } catch (err) {
    return handleApiError(err, "Gagal memuat daftar transaksi servis");
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "KASIR"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createServisSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const {
      pelangganId,
      kendaraanId,
      mekanikId,
      kilometerSaatServis,
      keluhan,
      catatanMekanik,
      diskon,
      pajak,
      detailJasa,
      detailSukuCadang,
    } = parsed.data;

    // Pastikan kendaraan memang milik pelanggan yang dipilih
    const kendaraan = await prisma.kendaraan.findUnique({ where: { id: kendaraanId } });
    if (!kendaraan || kendaraan.pelangganId !== pelangganId) {
      return NextResponse.json(
        { error: "Kendaraan tidak cocok dengan pelanggan yang dipilih." },
        { status: 400 }
      );
    }

    const subtotalJasa = detailJasa.reduce(
      (sum, item) => sum + item.qty * item.hargaSatuan,
      0
    );
    const subtotalSukuCadang = detailSukuCadang.reduce(
      (sum, item) => sum + item.qty * item.hargaSatuan,
      0
    );
    const totalBiaya = Math.max(0, subtotalJasa + subtotalSukuCadang - diskon + pajak);

    const created = await prisma.transaksiServis.create({
      data: {
        noInvoice: generateCode("INV"),
        pelangganId,
        kendaraanId,
        mekanikId: mekanikId || null,
        dibuatOlehId: auth.user.userId,
        kilometerSaatServis,
        keluhan: keluhan.trim(),
        catatanMekanik: catatanMekanik?.trim() || null,
        status: "ANTRIAN",
        stokTerpotong: false,
        subtotalJasa,
        subtotalSukuCadang,
        diskon,
        pajak,
        totalBiaya,
        detailJasa: {
          create: detailJasa.map((item) => ({
            jasaServisId: item.jasaServisId,
            qty: item.qty,
            hargaSatuan: item.hargaSatuan,
            subtotal: item.qty * item.hargaSatuan,
            catatan: item.catatan?.trim() || null,
          })),
        },
        detailSukuCadang: {
          create: detailSukuCadang.map((item) => ({
            sukuCadangId: item.sukuCadangId,
            qty: item.qty,
            hargaSatuan: item.hargaSatuan,
            subtotal: item.qty * item.hargaSatuan,
          })),
        },
      },
      include: {
        pelanggan: true,
        kendaraan: { include: { merek: true } },
        mekanik: true,
        detailJasa: { include: { jasaServis: true } },
        detailSukuCadang: { include: { sukuCadang: true } },
      },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Gagal membuat transaksi servis");
  }
}
