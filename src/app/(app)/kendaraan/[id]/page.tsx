"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Gauge,
  Wrench,
  User,
  Calendar,
  FileText,
} from "lucide-react";
import {
  formatAngka,
  formatRupiah,
  formatTanggalWaktu,
  STATUS_SERVIS_META,
  CAKUPAN_KENDARAAN_LABELS,
} from "@/lib/format";

interface KendaraanDetail {
  id: number;
  platNomor: string;
  jenisKendaraan: string;
  modelTipe: string;
  tahun: number | null;
  warna: string | null;
  noRangka: string | null;
  noMesin: string | null;
  kilometerTerakhir: number;
  pelanggan: { namaPelanggan: string; noHp?: string | null; alamat?: string | null };
  merek: { namaMerek: string };
  transaksiServis: Array<{
    id: number;
    noInvoice: string;
    tanggalMasuk: string;
    tanggalSelesai: string | null;
    kilometerSaatServis: number;
    keluhan: string;
    catatanMekanik: string | null;
    status: string;
    totalBiaya: string;
    mekanik: { namaMekanik: string } | null;
    detailJasa: Array<{
      id: number;
      jasaServis: { namaJasa: string };
      qty: number;
    }>;
    detailSukuCadang: Array<{
      id: number;
      sukuCadang: { namaSukuCadang: string };
      qty: number;
    }>;
  }>;
}

export default function KendaraanHistoryPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<KendaraanDetail | null>(null);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDetail() {
    setLoading(true);
    setError(null);
    try {
      const [meRes, kRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/kendaraan/${params.id}`),
      ]);
      const [meJson, kJson] = await Promise.all([meRes.json(), kRes.json()]);
      setRole(meJson.user?.role || "");
      if (!kRes.ok) {
        if (kRes.status === 404) {
          setData(null);
          return;
        }
        throw new Error(kJson.error || "Gagal memuat riwayat kendaraan.");
      }
      setData(kJson.data || null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat riwayat kendaraan."
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [params.id]);

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Memuat riwayat servis kendaraan"
        className="space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 ui-soft animate-pulse" />
          <div className="space-y-2">
            <div className="h-6 w-56 ui-soft animate-pulse" />
            <div className="h-3.5 w-72 ui-soft animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 ui-card animate-pulse" />
          <div className="h-32 ui-card animate-pulse" />
          <div className="h-32 ui-card animate-pulse" />
        </div>
        <div className="h-64 ui-card animate-pulse" />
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
            onClick={loadDetail}
            className="min-h-[40px] px-4 py-1.5 ui-btn-soft text-xs font-semibold"
          >
            Coba Lagi
          </button>
          <Link
            href="/kendaraan"
            className="text-xs font-semibold hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Kembali ke daftar kendaraan
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 ui-card">
        <p className="font-semibold">
          Kendaraan tidak ditemukan.
        </p>
        <Link
          href="/kendaraan"
          className="text-sm font-semibold ui-accent-text hover:underline mt-2 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Kembali ke daftar kendaraan
        </Link>
      </div>
    );
  }

  const canCreateWo = role === "ADMIN" || role === "KASIR";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/kendaraan"
            aria-label="Kembali ke daftar kendaraan"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center ui-btn-soft"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ui-plate text-sm">
                {data.platNomor}
              </span>
              <h1 className="text-xl font-bold">
                {data.merek.namaMerek} {data.modelTipe}
              </h1>
            </div>
            <p className="text-xs ui-muted mt-0.5">
              Riwayat Servis Lengkap dan Histori Kilometer Kendaraan
            </p>
          </div>
        </div>
        {canCreateWo && (
          <Link
            href={`/servis/baru?kendaraanId=${data.id}`}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm"
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            Catat Servis Kendaraan Ini
          </Link>
        )}
      </div>

      {/* Vehicle & Owner Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="ui-card p-5">
          <p className="text-xs font-semibold ui-muted flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" aria-hidden="true" /> Pemilik
          </p>
          <p className="mt-2 font-bold">
            {data.pelanggan.namaPelanggan}
          </p>
          {role !== "MEKANIK" && data.pelanggan.noHp && (
            <p className="text-xs font-tech ui-muted mt-0.5">
              {data.pelanggan.noHp}
            </p>
          )}
          {role !== "MEKANIK" && (
            <p className="text-xs ui-muted mt-1">
              {data.pelanggan.alamat || "-"}
            </p>
          )}
        </div>

        <div className="ui-card p-5">
          <p className="text-xs font-semibold ui-muted">
            Spesifikasi
          </p>
          <p className="mt-2 text-sm">
            Jenis:{" "}
            <span className="font-bold">
              {CAKUPAN_KENDARAAN_LABELS[data.jenisKendaraan] ||
                data.jenisKendaraan}
            </span>{" "}
            · Tahun {data.tahun || "-"} · Warna {data.warna || "-"}
          </p>
          <p className="text-xs ui-muted mt-1 font-tech">
            Rangka: {data.noRangka || "-"}
          </p>
          <p className="text-xs ui-muted font-tech">
            Mesin: {data.noMesin || "-"}
          </p>
        </div>

        <div className="ui-card p-5">
          <p className="text-xs font-semibold ui-muted flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5" aria-hidden="true" /> Kilometer
            Terakhir
          </p>
          <p className="mt-2 text-2xl font-extrabold ui-accent-text font-tech">
            {formatAngka(data.kilometerTerakhir)} km
          </p>
          <p className="text-xs ui-muted mt-1">
            Total kunjungan servis: {data.transaksiServis.length} kali
          </p>
        </div>
      </div>

      {/* Service Timeline */}
      <div className="ui-card overflow-hidden">
        <div className="px-6 py-4 border-b ui-divider">
          <h2 className="text-base font-bold">
            Buku Riwayat Servis ({data.transaksiServis.length})
          </h2>
        </div>
        <div className="divide-y ui-divider">
          {data.transaksiServis.length === 0 ? (
            <div className="p-8 text-center ui-muted text-sm">
              Kendaraan ini belum memiliki riwayat servis.
            </div>
          ) : (
            data.transaksiServis.map((tx) => {
              const meta = STATUS_SERVIS_META[tx.status] || {
                label: tx.status,
                badgeClass: "ui-tag st-ANTRIAN",
              };
              return (
                <div key={tx.id} className="p-6 space-y-3 ui-table-row">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/servis/${tx.id}`}
                        className="font-bold font-tech ui-accent-text hover:underline flex items-center gap-1"
                      >
                        <FileText className="w-4 h-4" aria-hidden="true" />
                        {tx.noInvoice}
                      </Link>
                      <span className={meta.badgeClass}>
                        {meta.label}
                      </span>
                      <span className="ui-tag st-ANTRIAN font-tech">
                        <Gauge className="w-3 h-3" aria-hidden="true" />
                        {formatAngka(tx.kilometerSaatServis)} km
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs ui-muted">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        {formatTanggalWaktu(tx.tanggalMasuk)}
                      </span>
                      {role !== "MEKANIK" && (
                        <span className="font-extrabold text-sm font-tech">
                          {formatRupiah(tx.totalBiaya)}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm">
                    <span className="font-semibold">Keluhan:</span> {tx.keluhan}
                  </p>
                  {tx.catatanMekanik && (
                    <p className="text-xs ui-muted ui-soft p-2.5 rounded-lg border ui-divider">
                      <span className="font-semibold">
                        Catatan Mekanik ({tx.mekanik?.namaMekanik || "-"}):
                      </span>{" "}
                      {tx.catatanMekanik}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {tx.detailJasa.map((j) => (
                      <span
                        key={j.id}
                        className="ui-tag st-DIKERJAKAN"
                      >
                        Jasa: {j.jasaServis.namaJasa} (x{j.qty})
                      </span>
                    ))}
                    {tx.detailSukuCadang.map((s) => (
                      <span
                        key={s.id}
                        className="ui-tag st-DIPERIKSA"
                      >
                        Suku Cadang: {s.sukuCadang.namaSukuCadang} (x{s.qty})
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
