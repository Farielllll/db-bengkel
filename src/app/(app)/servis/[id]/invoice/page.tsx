"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  CheckCircle2,
  Receipt,
  FileText,
  MessageCircle,
  Copy,
} from "lucide-react";
import {
  formatAngka,
  formatRupiah,
  formatTanggalWaktu,
  CAKUPAN_KENDARAAN_LABELS,
  METODE_BAYAR_LABELS,
  buildWhatsAppUrl,
} from "@/lib/format";
import { BrandMark } from "@/components/BrandMark";
import { useToast } from "@/components/ToastProvider";

interface InvoiceData {
  id: number;
  noInvoice: string;
  tanggalMasuk: string;
  tanggalSelesai: string | null;
  kilometerSaatServis: number;
  keluhan: string;
  catatanMekanik: string | null;
  status: string;
  subtotalJasa: string;
  subtotalSukuCadang: string;
  diskon: string;
  pajak: string;
  totalBiaya: string;
  pelanggan: { namaPelanggan: string; noHp: string; alamat: string | null };
  kendaraan: {
    platNomor: string;
    jenisKendaraan: string;
    modelTipe: string;
    tahun: number | null;
    merek: { namaMerek: string };
  };
  mekanik: { namaMekanik: string } | null;
  detailJasa: Array<{
    id: number;
    qty: number;
    hargaSatuan: string;
    subtotal: string;
    jasaServis: { namaJasa: string; kodeJasa: string };
  }>;
  detailSukuCadang: Array<{
    id: number;
    qty: number;
    hargaSatuan: string;
    subtotal: string;
    sukuCadang: { namaSukuCadang: string; kodeSku: string; satuan: string };
  }>;
  pembayaran: {
    noPembayaran: string;
    tanggalBayar: string;
    metodeBayar: string;
    jumlahBayar: string;
    kembalian: string;
    kasir: { namaLengkap: string };
  } | null;
}

export default function InvoicePrintPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [data, setData] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState<"a4" | "thermal">("a4");

  const bengkelName =
    process.env.NEXT_PUBLIC_BENGKEL_NAME || "Bengkel Faye";
  const bengkelAddress =
    process.env.NEXT_PUBLIC_BENGKEL_ADDRESS ||
    "Jl. Raya Otomotif No. 88, Jakarta Selatan";
  const bengkelPhone =
    process.env.NEXT_PUBLIC_BENGKEL_PHONE || "021-7890-1234 / 0812-3456-7890";

  async function loadInvoice() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/servis/${params.id}`);
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 404) {
          setData(null);
          return;
        }
        throw new Error(json.error || "Gagal memuat nota servis.");
      }
      setData(json.data || null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat nota servis."
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvoice();
  }, [params.id]);

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Menyiapkan nota servis"
        className="space-y-4 max-w-4xl mx-auto"
      >
        <div className="h-12 w-full ui-card animate-pulse" />
        <div className="h-[520px] w-full ui-card animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="p-6 ui-card st-DANGER text-sm space-y-3">
        <p className="font-semibold">{error}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadInvoice}
            className="min-h-[40px] px-4 py-1.5 ui-btn-soft text-xs font-semibold"
          >
            Coba Lagi
          </button>
          <Link href="/servis" className="text-xs font-semibold underline">
            Kembali ke daftar Servis
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 ui-card st-DANGER text-sm">
        Nota tidak ditemukan.{" "}
        <Link href="/servis" className="font-semibold underline">
          Kembali ke daftar Servis
        </Link>
      </div>
    );
  }

  const metodeLabel = data.pembayaran
    ? METODE_BAYAR_LABELS[data.pembayaran.metodeBayar] ||
      data.pembayaran.metodeBayar
    : "";

  const waLines = [
    `*${bengkelName}*`,
    `Nota Servis: ${data.noInvoice}`,
    `Kendaraan: ${data.kendaraan.platNomor} (${data.kendaraan.merek.namaMerek} ${data.kendaraan.modelTipe})`,
    `KM: ${formatAngka(data.kilometerSaatServis)} km`,
    `Status: ${data.pembayaran ? `LUNAS (${metodeLabel})` : "BELUM LUNAS"}`,
    `Subtotal Jasa: ${formatRupiah(data.subtotalJasa)}`,
    `Subtotal Suku Cadang: ${formatRupiah(data.subtotalSukuCadang)}`,
    Number(data.diskon) > 0 ? `Diskon: -${formatRupiah(data.diskon)}` : null,
    Number(data.pajak) > 0 ? `Pajak: ${formatRupiah(data.pajak)}` : null,
    `*Total Tagihan: ${formatRupiah(data.totalBiaya)}*`,
    `Terima kasih telah mempercayakan kendaraan Anda kepada kami.`,
  ]
    .filter(Boolean)
    .join("\n");

  const waUrl = buildWhatsAppUrl(data.pelanggan.noHp, waLines);

  function copyInvoiceNo() {
    if (!data) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(data.noInvoice).catch(() => {});
    }
    showToast(`${data.noInvoice} berhasil disalin.`, "success");
  }

  return (
    <div className="space-y-5 pb-6">
      {/* Action Bar (disembunyikan saat print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 max-w-4xl mx-auto">
        <Link
          href={`/servis/${data.id}`}
          className="ui-btn-soft min-h-[42px] inline-flex items-center gap-2 px-4 text-xs"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Kembali ke Detail
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Format cetak nota"
            className="ui-soft p-1 inline-flex items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={printMode === "a4"}
              onClick={() => setPrintMode("a4")}
              className={`${
                printMode === "a4" ? "ui-chip-active" : "ui-btn-ghost"
              } min-h-[36px] inline-flex items-center gap-1.5 px-3 text-xs`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Nota A4
            </button>
            <button
              type="button"
              aria-pressed={printMode === "thermal"}
              onClick={() => setPrintMode("thermal")}
              className={`${
                printMode === "thermal" ? "ui-chip-active" : "ui-btn-ghost"
              } min-h-[36px] inline-flex items-center gap-1.5 px-3 text-xs`}
            >
              <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
              Struk 80mm
            </button>
          </div>

          <button
            type="button"
            onClick={copyInvoiceNo}
            className="ui-btn-soft min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            Salin No. Nota
          </button>

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-btn-soft min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs"
              style={{ color: "var(--accent)" }}
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              Kirim WA
            </a>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="ui-btn-primary min-h-[42px] inline-flex items-center gap-2 px-4 text-xs"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Mode Struk Thermal 80mm */}
      {printMode === "thermal" ? (
        <div className="print-thermal w-full max-w-[340px] mx-auto bg-white rounded-[18px] border border-[#E6E2DC] p-5 font-mono text-xs text-[#17171A] space-y-3">
          <div className="text-center border-b border-dashed border-[#6B6870] pb-3">
            <p className="text-sm font-extrabold uppercase">{bengkelName}</p>
            <p className="text-[11px] text-[#57555B] mt-0.5">{bengkelAddress}</p>
            <p className="text-[11px] text-[#57555B]">Telp: {bengkelPhone}</p>
          </div>

          <div className="space-y-0.5 text-[11px] border-b border-dashed border-[#6B6870] pb-2.5">
            <div className="flex justify-between">
              <span>No. Nota</span>
              <span className="font-bold">{data.noInvoice}</span>
            </div>
            <div className="flex justify-between">
              <span>Tanggal</span>
              <span>{formatTanggalWaktu(data.tanggalMasuk)}</span>
            </div>
            <div className="flex justify-between">
              <span>Pelanggan</span>
              <span>{data.pelanggan.namaPelanggan}</span>
            </div>
            <div className="flex justify-between">
              <span>Kendaraan</span>
              <span className="font-bold">{data.kendaraan.platNomor}</span>
            </div>
            <div className="flex justify-between">
              <span>Kilometer</span>
              <span>{formatAngka(data.kilometerSaatServis)} km</span>
            </div>
            <div className="flex justify-between">
              <span>Mekanik</span>
              <span>{data.mekanik?.namaMekanik || "-"}</span>
            </div>
          </div>

          <div className="space-y-1.5 border-b border-dashed border-[#6B6870] pb-2.5">
            {data.detailJasa.map((j) => (
              <div key={`tj-${j.id}`}>
                <p className="font-semibold">{j.jasaServis.namaJasa}</p>
                <div className="flex justify-between text-[11px] text-[#57555B]">
                  <span>
                    {j.qty} x {formatRupiah(j.hargaSatuan)}
                  </span>
                  <span className="font-bold text-[#17171A]">
                    {formatRupiah(j.subtotal)}
                  </span>
                </div>
              </div>
            ))}
            {data.detailSukuCadang.map((s) => (
              <div key={`ts-${s.id}`}>
                <p className="font-semibold">{s.sukuCadang.namaSukuCadang}</p>
                <div className="flex justify-between text-[11px] text-[#57555B]">
                  <span>
                    {s.qty} {s.sukuCadang.satuan} x{" "}
                    {formatRupiah(s.hargaSatuan)}
                  </span>
                  <span className="font-bold text-[#17171A]">
                    {formatRupiah(s.subtotal)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-[11px]">
            {Number(data.diskon) > 0 && (
              <div className="flex justify-between">
                <span>Diskon</span>
                <span>-{formatRupiah(data.diskon)}</span>
              </div>
            )}
            {Number(data.pajak) > 0 && (
              <div className="flex justify-between">
                <span>Pajak</span>
                <span>{formatRupiah(data.pajak)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-[#6B6870]">
              <span>TOTAL</span>
              <span>{formatRupiah(data.totalBiaya)}</span>
            </div>
            {data.pembayaran ? (
              <>
                <div className="flex justify-between pt-1">
                  <span>Bayar ({metodeLabel})</span>
                  <span>{formatRupiah(data.pembayaran.jumlahBayar)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kembalian</span>
                  <span>{formatRupiah(data.pembayaran.kembalian)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir</span>
                  <span>{data.pembayaran.kasir.namaLengkap}</span>
                </div>
              </>
            ) : (
              <p className="text-center font-bold pt-1">** BELUM LUNAS **</p>
            )}
          </div>

          <div className="text-center text-[11px] text-[#57555B] pt-2 border-t border-dashed border-[#6B6870]">
            <p>Terima kasih atas kunjungan Anda.</p>
            <p>Simpan struk ini sebagai bukti garansi servis.</p>
          </div>
        </div>
      ) : (
        /* Mode Nota A4 (v2.4 Deep Pine Header + Crisp White Paper) */
        <article className="print-sheet max-w-4xl mx-auto bg-white text-[#17171A] rounded-[18px] overflow-hidden border border-[#E6E2DC]">
          <div className="px-6 sm:px-9 py-6 flex flex-wrap items-center justify-between gap-5 bg-[#17171A] text-[#F5F5F7]">
            <div className="flex items-center gap-3.5">
              <BrandMark size={42} surface="translucent" />
              <div>
                <h1 className="text-xl font-bold tracking-tight uppercase">
                  {bengkelName}
                </h1>
                <p className="text-xs text-[#D4D4D8] mt-0.5">{bengkelAddress}</p>
                <p className="text-xs text-[#A1A1AA]">Telp: {bengkelPhone}</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              {data.pembayaran ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-[8px] text-xs font-semibold bg-[#DCFCE7] text-[#166534]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Lunas | {metodeLabel}
                </span>
              ) : (
                <span className="inline-block px-3 py-1 rounded-[8px] text-xs font-semibold bg-[#FEF3C7] text-[#92400E]">
                  Belum Lunas
                </span>
              )}
              <p className="font-tech text-xl font-bold mt-2">
                {data.noInvoice}
              </p>
              <p className="text-xs text-[#D4D4D8] font-tech">
                {data.pembayaran?.noPembayaran ||
                  formatTanggalWaktu(data.tanggalMasuk)}
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-9 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F6F5F3] p-5 rounded-[14px] text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-[#57555B]">Pelanggan</p>
                <p className="text-base font-bold text-[#17171A]">
                  {data.pelanggan.namaPelanggan}
                </p>
                <p className="text-[#57555B] font-tech">{data.pelanggan.noHp}</p>
                {data.pelanggan.alamat && (
                  <p className="text-[#57555B]">{data.pelanggan.alamat}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[#57555B]">Kendaraan</p>
                <p className="text-base font-bold text-[#17171A]">
                  <span className="font-tech">{data.kendaraan.platNomor}</span>{" "}
                  | {data.kendaraan.merek.namaMerek} {data.kendaraan.modelTipe}
                </p>
                <p className="text-[#57555B]">
                  {CAKUPAN_KENDARAAN_LABELS[data.kendaraan.jenisKendaraan] ||
                    data.kendaraan.jenisKendaraan}{" "}
                  · Kilometer:{" "}
                  <strong className="font-tech text-[#17171A]">
                    {formatAngka(data.kilometerSaatServis)} km
                  </strong>
                </p>
                <p className="text-[#57555B]">
                  Mekanik: {data.mekanik?.namaMekanik || "-"} · Masuk:{" "}
                  {formatTanggalWaktu(data.tanggalMasuk)}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="border-b-2 border-[#17171A] text-xs text-[#57555B]">
                    <th className="py-3 pr-4 font-semibold">Kode</th>
                    <th className="py-3 pr-4 font-semibold">
                      Jasa &amp; Suku Cadang
                    </th>
                    <th className="py-3 px-3 font-semibold text-center">Qty</th>
                    <th className="py-3 px-3 font-semibold text-right">Harga</th>
                    <th className="py-3 pl-3 font-semibold text-right">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE8]">
                  {data.detailJasa.map((j) => (
                    <tr key={`j-${j.id}`}>
                      <td className="py-3.5 pr-4 font-tech text-xs text-[#57555B]">
                        {j.jasaServis.kodeJasa}
                      </td>
                      <td className="py-3.5 pr-4 font-medium">
                        {j.jasaServis.namaJasa}
                      </td>
                      <td className="py-3.5 px-3 text-center font-tech">
                        {j.qty}
                      </td>
                      <td className="py-3.5 px-3 text-right font-tech text-[#57555B]">
                        {formatRupiah(j.hargaSatuan)}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-tech font-semibold">
                        {formatRupiah(j.subtotal)}
                      </td>
                    </tr>
                  ))}
                  {data.detailSukuCadang.map((s) => (
                    <tr key={`s-${s.id}`}>
                      <td className="py-3.5 pr-4 font-tech text-xs text-[#57555B]">
                        {s.sukuCadang.kodeSku}
                      </td>
                      <td className="py-3.5 pr-4 font-medium">
                        {s.sukuCadang.namaSukuCadang}
                      </td>
                      <td className="py-3.5 px-3 text-center font-tech">
                        {s.qty} {s.sukuCadang.satuan}
                      </td>
                      <td className="py-3.5 px-3 text-right font-tech text-[#57555B]">
                        {formatRupiah(s.hargaSatuan)}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-tech font-semibold">
                        {formatRupiah(s.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-end pt-2">
              <div className="sm:col-span-7 bg-[#F6F5F3] p-4 rounded-[14px] text-xs space-y-1.5">
                <p className="font-semibold text-[#57555B]">
                  Keluhan &amp; Catatan Mekanik
                </p>
                <p className="text-[#17171A]">{data.keluhan}</p>
                {data.catatanMekanik && (
                  <p className="text-[#57555B]">
                    Temuan mekanik: {data.catatanMekanik}
                  </p>
                )}
              </div>

              <div className="sm:col-span-5 bg-[#17171A] text-[#F5F5F7] p-5 rounded-[14px] space-y-2 text-xs">
                <div className="flex justify-between text-[#D4D4D8]">
                  <span>Subtotal jasa</span>
                  <span className="font-tech">
                    {formatRupiah(data.subtotalJasa)}
                  </span>
                </div>
                <div className="flex justify-between text-[#D4D4D8]">
                  <span>Subtotal suku cadang</span>
                  <span className="font-tech">
                    {formatRupiah(data.subtotalSukuCadang)}
                  </span>
                </div>
                {Number(data.diskon) > 0 && (
                  <div className="flex justify-between text-[#F2A875]">
                    <span>Diskon</span>
                    <span className="font-tech">
                      - {formatRupiah(data.diskon)}
                    </span>
                  </div>
                )}
                {Number(data.pajak) > 0 && (
                  <div className="flex justify-between text-[#D4D4D8]">
                    <span>Pajak</span>
                    <span className="font-tech">{formatRupiah(data.pajak)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2.5 border-t border-white/15 text-base font-bold">
                  <span>{data.pembayaran ? "Total lunas" : "Total tagihan"}</span>
                  <span className="font-tech">
                    {formatRupiah(data.totalBiaya)}
                  </span>
                </div>
                {data.pembayaran && (
                  <div className="flex justify-between text-[#A1A1AA] pt-1">
                    <span>Dibayar / Kembali</span>
                    <span className="font-tech">
                      {formatRupiah(data.pembayaran.jumlahBayar)} /{" "}
                      {formatRupiah(data.pembayaran.kembalian)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-8 border-t border-[#EFECE8] grid grid-cols-2 text-center text-xs text-[#57555B]">
              <div>
                <p>Pelanggan,</p>
                <div className="h-14" />
                <p className="font-semibold text-[#17171A]">
                  ({data.pelanggan.namaPelanggan})
                </p>
              </div>
              <div>
                <p>Kasir / Hormat Kami,</p>
                <div className="h-14" />
                <p className="font-semibold text-[#17171A]">
                  ({data.pembayaran?.kasir.namaLengkap || bengkelName})
                </p>
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
