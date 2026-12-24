"use client";

import React, { useEffect, useState } from "react";
import { Download, Calendar, BarChart3, AlertCircle } from "lucide-react";
import {
  formatRupiah,
  formatTanggalWaktu,
  formatDurasiMenit,
  TIPE_MUTASI_META,
  CAKUPAN_KENDARAAN_LABELS,
  METODE_BAYAR_LABELS,
  getWibDateKey,
} from "@/lib/format";

type ReportType = "pendapatan" | "mekanik" | "stok";

export default function LaporanPage() {
  const today = getWibDateKey(new Date());
  const sevenDaysAgo = getWibDateKey(new Date(Date.now() - 6 * 86400000));
  const thirtyDaysAgo = getWibDateKey(new Date(Date.now() - 30 * 86400000));
  const monthStart = `${today.slice(0, 8)}01`;

  const datePresets = [
    { key: "today", label: "Hari Ini", from: today, to: today },
    { key: "7d", label: "7 Hari", from: sevenDaysAgo, to: today },
    { key: "month", label: "Bulan Ini", from: monthStart, to: today },
    { key: "30d", label: "30 Hari", from: thirtyDaysAgo, to: today },
  ];

  const [role, setRole] = useState("");
  const [type, setType] = useState<ReportType>("pendapatan");
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [paymentBreakdown, setPaymentBreakdown] = useState<
    Record<string, { count: number; total: number }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadReport(t = type, f = from, end = to) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/laporan?type=${t}&from=${encodeURIComponent(f)}&to=${encodeURIComponent(end)}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat laporan");
      setRows(json.data || []);
      setSummary(json.summary || {});
      setPaymentBreakdown(json.paymentBreakdown || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat laporan");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((j) => {
        const userRole = j.user?.role || "";
        setRole(userRole);
        const initialType: ReportType =
          userRole === "GUDANG" ? "stok" : "pendapatan";
        setType(initialType);
        loadReport(initialType, thirtyDaysAgo, today);
      });
  }, []);

  const tabs: Array<{ key: ReportType; label: string; allowed: string[] }> = [
    {
      key: "pendapatan",
      label: "Laporan Pendapatan",
      allowed: ["ADMIN", "KASIR"],
    },
    { key: "mekanik", label: "Kinerja Mekanik", allowed: ["ADMIN"] },
    {
      key: "stok",
      label: "Mutasi Stok Gudang",
      allowed: ["ADMIN", "GUDANG"],
    },
  ];

  const csvUrl = `/api/laporan?type=${type}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&format=csv`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="fluid-h1 font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6 ui-accent-text" aria-hidden="true" />
            Laporan &amp; Export CSV
          </h1>
          <p className="text-sm ui-muted">
            Analisis pendapatan servis, rekap metode pembayaran, produktivitas mekanik, dan mutasi stok.
          </p>
        </div>
        <a
          href={csvUrl}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </a>
      </div>

      {/* Tabs + Date Range */}
      <div className="ui-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Jenis laporan"
            className="flex flex-wrap gap-2"
          >
            {tabs
              .filter((t) => !role || t.allowed.includes(role))
              .map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={type === t.key}
                  onClick={() => {
                    setType(t.key);
                    loadReport(t.key, from, to);
                  }}
                  className={`min-h-[42px] px-4 py-2 text-sm font-semibold transition-colors ${
                    type === t.key ? "ui-chip-active" : "ui-btn-soft"
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {datePresets.map((preset) => {
              const isSelected = from === preset.from && to === preset.to;
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setFrom(preset.from);
                    setTo(preset.to);
                    loadReport(type, preset.from, preset.to);
                  }}
                  className={`min-h-[34px] px-3 text-xs font-semibold transition-colors ${
                    isSelected ? "ui-chip-active" : "ui-btn-soft"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadReport(type, from, to);
          }}
          className="flex flex-wrap items-center gap-2 pt-2 border-t ui-divider"
        >
          <Calendar className="w-4 h-4 ui-muted" aria-hidden="true" />
          <label htmlFor="lap-from" className="sr-only">
            Tanggal mulai
          </label>
          <input
            id="lap-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 ui-input text-xs font-medium"
          />
          <span className="text-xs ui-muted">s.d.</span>
          <label htmlFor="lap-to" className="sr-only">
            Tanggal akhir
          </label>
          <input
            id="lap-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 ui-input text-xs font-medium"
          />
          <button
            type="submit"
            className="min-h-[40px] px-4 py-2 ui-btn-soft text-xs"
          >
            Terapkan
          </button>
        </form>
      </div>

      {/* Summary Cards: Pendapatan */}
      {type === "pendapatan" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="ui-card p-4">
              <p className="text-xs ui-muted">Transaksi Lunas</p>
              <p className="text-xl font-bold font-tech mt-1">
                {summary.totalTransaksi || 0}
              </p>
            </div>
            <div className="ui-card p-4">
              <p className="text-xs ui-muted">Total Jasa</p>
              <p className="text-xl font-extrabold ui-accent-text mt-1 font-tech">
                {formatRupiah(summary.totalJasa || 0)}
              </p>
            </div>
            <div className="ui-card p-4">
              <p className="text-xs ui-muted">Total Suku Cadang</p>
              <p className="text-xl font-extrabold ui-warn-text mt-1 font-tech">
                {formatRupiah(summary.totalSukuCadang || 0)}
              </p>
              {role === "ADMIN" && summary.estimasiMarginPart !== undefined && (
                <p className="text-[11px] ui-muted mt-0.5">
                  Est. margin:{" "}
                  <span className="font-tech font-semibold ui-success-text">
                    {formatRupiah(summary.estimasiMarginPart)}
                  </span>
                </p>
              )}
            </div>
            <div className="ui-hero p-4">
              <p className="text-xs font-semibold" style={{ color: "var(--hero-muted)" }}>
                Total Pendapatan
              </p>
              <p className="text-xl font-extrabold text-white mt-1 font-tech">
                {formatRupiah(summary.totalPendapatan || 0)}
              </p>
            </div>
          </div>

          {/* Rekap Metode Bayar (Tutup Kasir) */}
          <div className="ui-card p-4">
            <p className="text-xs font-semibold ui-muted mb-3">
              Rekap Metode Pembayaran (Rekonsiliasi Kasir)
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(["TUNAI", "TRANSFER", "QRIS", "KARTU"] as const).map((m) => {
                const stat = paymentBreakdown[m] || { count: 0, total: 0 };
                return (
                  <div
                    key={m}
                    className="ui-soft p-3"
                  >
                    <p className="text-xs font-semibold ui-muted">
                      {METODE_BAYAR_LABELS[m]}
                    </p>
                    <p className="text-base font-extrabold font-tech mt-0.5">
                      {formatRupiah(stat.total)}
                    </p>
                    <p className="text-[11px] ui-muted">
                      {stat.count} transaksi
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards: Kinerja Mekanik */}
      {type === "mekanik" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="ui-card p-4">
            <p className="text-xs ui-muted">Total Mekanik</p>
            <p className="text-xl font-bold font-tech mt-1">
              {summary.totalMekanik || 0}
            </p>
          </div>
          <div className="ui-card p-4">
            <p className="text-xs ui-muted">Total Servis Selesai</p>
            <p className="text-xl font-extrabold font-tech ui-accent-text mt-1">
              {summary.totalServisSelesai || 0} Unit
            </p>
          </div>
          <div className="ui-card p-4">
            <p className="text-xs ui-muted">Total Nilai Jasa Mekanik</p>
            <p className="text-xl font-extrabold font-tech ui-success-text mt-1">
              {formatRupiah(summary.totalNilaiJasa || 0)}
            </p>
          </div>
        </div>
      )}

      {/* Summary Cards: Mutasi Stok */}
      {type === "stok" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="ui-card p-4">
            <p className="text-xs ui-muted">Total Catatan Mutasi</p>
            <p className="text-xl font-bold font-tech mt-1">
              {summary.totalMutasi || 0}
            </p>
          </div>
          <div className="ui-card p-4">
            <p className="text-xs ui-muted">Total Qty Restok Masuk</p>
            <p className="text-xl font-extrabold font-tech ui-success-text mt-1">
              +{summary.totalMasuk || 0}
            </p>
          </div>
          <div className="ui-card p-4">
            <p className="text-xs ui-muted">Total Qty Keluar Servis</p>
            <p className="text-xl font-extrabold font-tech ui-warn-text mt-1">
              -{summary.totalKeluarServis || 0}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[14px] st-DANGER text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => loadReport(type, from, to)}
            className="min-h-[36px] px-3 py-1 ui-btn-soft text-xs font-semibold"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Table */}
      <div className="ui-card overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <p className="p-8 text-center text-sm ui-muted">
              Menyusun laporan sesuai rentang tanggal...
            </p>
          ) : rows.length === 0 ? (
            <p className="p-8 text-center text-sm ui-muted">
              Tidak ada data pada rentang tanggal {from} s.d. {to}. Perluas rentang tanggal lalu klik Terapkan.
            </p>
          ) : type === "pendapatan" ? (
            <table className="w-full text-sm">
              <thead className="ui-thead text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">No. Nota / Bayar</th>
                  <th className="px-4 py-3 text-left">Tanggal</th>
                  <th className="px-4 py-3 text-left">
                    Pelanggan &amp; Kendaraan
                  </th>
                  <th className="px-4 py-3 text-left">Metode</th>
                  <th className="px-4 py-3 text-right">Jasa</th>
                  <th className="px-4 py-3 text-right">Suku Cadang</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y ui-divider">
                {rows.map((r, i) => (
                  <tr key={i} className="ui-table-row">
                    <td className="px-4 py-3">
                      <p className="font-bold font-tech whitespace-nowrap">
                        {String(r.noInvoice)}
                      </p>
                      <p className="text-xs font-tech ui-muted whitespace-nowrap">
                        {String(r.noPembayaran)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs ui-muted">
                      {formatTanggalWaktu(String(r.tanggalBayar))}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">
                        {String(r.pelanggan)}
                      </p>
                      <p className="text-xs ui-muted">
                        {String(r.kendaraan)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="ui-tag st-DIBAYAR">
                        {METODE_BAYAR_LABELS[String(r.metodeBayar)] ||
                          String(r.metodeBayar)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-tech">
                      {formatRupiah(Number(r.subtotalJasa))}
                    </td>
                    <td className="px-4 py-3 text-right font-tech">
                      {formatRupiah(Number(r.subtotalSukuCadang))}
                    </td>
                    <td className="px-4 py-3 text-right font-tech font-bold">
                      {formatRupiah(Number(r.totalTagihan))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : type === "mekanik" ? (
            <table className="w-full text-sm">
              <thead className="ui-thead text-xs">
                <tr>
                  <th className="px-5 py-3 text-left">Mekanik</th>
                  <th className="px-5 py-3 text-left">Spesialisasi</th>
                  <th className="px-5 py-3 text-center">Servis Selesai</th>
                  <th className="px-5 py-3 text-center">Rata-rata Durasi</th>
                  <th className="px-5 py-3 text-right">Total Nilai Jasa</th>
                  <th className="px-5 py-3 text-right">Total Omzet Servis</th>
                </tr>
              </thead>
              <tbody className="divide-y ui-divider">
                {rows.map((r, i) => (
                  <tr key={i} className="ui-table-row">
                    <td className="px-5 py-3">
                      <p className="font-bold">
                        {String(r.namaMekanik)}
                      </p>
                      <p className="text-xs font-tech ui-muted">
                        {String(r.kodeMekanik)}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      {CAKUPAN_KENDARAAN_LABELS[String(r.spesialisasi)] ||
                        String(r.spesialisasi)}
                    </td>
                    <td className="px-5 py-3 text-center font-bold font-tech">
                      {String(r.jumlahServisSelesai)}
                    </td>
                    <td className="px-5 py-3 text-center text-xs font-tech ui-muted">
                      {formatDurasiMenit(Number(r.rataRataMenit))}
                    </td>
                    <td className="px-5 py-3 text-right font-tech font-semibold ui-accent-text">
                      {formatRupiah(Number(r.totalNilaiJasa))}
                    </td>
                    <td className="px-5 py-3 text-right font-tech font-bold">
                      {formatRupiah(Number(r.totalOmzetServis))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead className="ui-thead text-xs">
                <tr>
                  <th className="px-4 py-3 text-left">Tanggal</th>
                  <th className="px-4 py-3 text-left">SKU &amp; Suku Cadang</th>
                  <th className="px-4 py-3 text-left">Tipe Mutasi</th>
                  <th className="px-4 py-3 text-center">Perubahan Stok</th>
                  <th className="px-4 py-3 text-left">Referensi</th>
                  <th className="px-4 py-3 text-left">Petugas</th>
                </tr>
              </thead>
              <tbody className="divide-y ui-divider">
                {rows.map((r, i) => {
                  const tipeKey = String(r.tipeMutasi);
                  const meta = TIPE_MUTASI_META[tipeKey] || {
                    label: tipeKey,
                    badgeClass: "ui-tag st-ANTRIAN",
                    sign: "",
                  };
                  return (
                    <tr key={i} className="ui-table-row">
                      <td className="px-4 py-3 text-xs ui-muted">
                        {formatTanggalWaktu(String(r.tanggal))}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">
                          {String(r.namaSukuCadang)}
                        </p>
                        <p className="text-xs font-tech ui-muted">
                          {String(r.kodeSku)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={meta.badgeClass}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-tech whitespace-nowrap">
                        {String(r.stokSebelum)} → {String(r.stokSesudah)}
                      </td>
                      <td className="px-4 py-3 text-xs font-tech whitespace-nowrap">
                        {String(r.referensi)}
                      </td>
                      <td className="px-4 py-3 text-xs ui-muted">
                        {String(r.dicatatOleh)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
