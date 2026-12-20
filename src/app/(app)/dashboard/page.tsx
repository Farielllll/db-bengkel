"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Wrench,
  AlertTriangle,
  Car,
  Bike,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  Package,
  ArrowLeftRight,
  Play,
  Hand,
  X,
  ShieldAlert,
  Table2,
  BarChart3,
  PackagePlus,
} from "lucide-react";
import {
  formatAngka,
  formatRupiah,
  formatTanggalWaktu,
  formatDurasiMenit,
  STATUS_SERVIS_META,
  TIPE_MUTASI_META,
  METODE_BAYAR_LABELS,
} from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface MechanicWorkOrder {
  id: number;
  noInvoice: string;
  tanggalMasuk: string;
  status: string;
  keluhan: string;
  estimasiMenit: number;
  jumlahJasa?: number;
  jumlahPart?: number;
  pelanggan: { namaPelanggan: string; noHp?: string };
  kendaraan: {
    platNomor: string;
    jenisKendaraan: string;
    modelTipe: string;
    merek: { namaMerek: string };
  };
}

interface RecentServisItem {
  id: number;
  noInvoice: string;
  tanggalMasuk: string;
  kilometerSaatServis?: number;
  status: string;
  totalBiaya: string;
  subtotalJasa?: string;
  subtotalSukuCadang?: string;
  mekanikId?: number | null;
  pelanggan: { namaPelanggan: string };
  kendaraan: {
    platNomor: string;
    jenisKendaraan: string;
    modelTipe: string;
    merek: { namaMerek: string };
  };
  mekanik: { id?: number; namaMekanik: string; kodeMekanik?: string } | null;
}

interface MekanikRosterItem {
  id: number;
  kodeMekanik: string;
  namaMekanik: string;
  spesialisasi: string;
  status: string;
  activeCount: number;
}

interface DashboardData {
  role: "ADMIN" | "KASIR" | "MEKANIK" | "GUDANG";
  user?: { namaLengkap: string };
  mekanikId?: number | null;
  mechanicKpi?: {
    tugasAktif: number;
    antreanSaya: number;
    dikerjakanSaya: number;
    selesaiHariIni: number;
    unassignedCount: number;
  };
  myActiveServis?: MechanicWorkOrder[];
  unassignedServis?: MechanicWorkOrder[];
  warehouseKpi?: {
    totalSukuCadang: number;
    stokMenipisCount: number;
    stokHabisCount: number;
    mutasiHariIni: number;
    servisButuhPart: number;
    nilaiAsetStok: number;
  };
  recentMutasi?: Array<{
    id: number;
    tipeMutasi: string;
    qty: number;
    stokSebelum: number;
    stokSesudah: number;
    createdAt: string;
    sukuCadang: { kodeSku: string; namaSukuCadang: string; satuan: string };
    dicatatOleh: { namaLengkap: string };
    transaksiServis: { noInvoice: string } | null;
  }>;
  kpi?: {
    omzetHariIni: number;
    transaksiBayarHariIni: number;
    omzetBulanIni: number;
    transaksiBayarBulanIni: number;
    servisAktif: number;
    menungguBayar: number;
    totalPelanggan: number;
    totalKendaraan: number;
    totalSukuCadang: number;
    stokMenipisCount: number;
  };
  metodeBayarHariIni?: Array<{
    metode: string;
    jumlah: number;
    total: number;
  }>;
  statusBreakdown?: Record<string, number>;
  revenueTrend?: Array<{
    tanggal: string;
    label: string;
    total: number;
    count?: number;
  }>;
  mekaniks?: MekanikRosterItem[];
  lowStockItems?: Array<{
    id: number;
    kodeSku: string;
    namaSukuCadang: string;
    stokSaatIni: number;
    stokMinimum: number;
    satuan: string;
    kategori: { namaKategori: string };
  }>;
  recentServis?: RecentServisItem[];
  readyToPayServis?: Array<{
    id: number;
    noInvoice: string;
    tanggalSelesai: string | null;
    totalBiaya: string;
    pelanggan: { namaPelanggan: string; noHp: string };
    kendaraan: {
      platNomor: string;
      jenisKendaraan?: string;
      modelTipe: string;
      merek: { namaMerek: string };
    };
    mekanik: { id?: number; namaMekanik: string } | null;
  }>;
}

type DashFilter = "AKTIF" | "SIAP_BAYAR" | "MOBIL" | "MOTOR" | "SEMUA";

function stepCount(status: string): number {
  const map: Record<string, number> = {
    ANTRIAN: 1,
    DIPERIKSA: 2,
    DIKERJAKAN: 3,
    SELESAI: 4,
    DIBAYAR: 4,
  };
  return map[status] || 1;
}

function StepTrack({ status }: { status: string }) {
  const n = stepCount(status);
  return (
    <div className="step-track" aria-label={`Tahap ${n} dari 4`}>
      {[1, 2, 3, 4].map((seg) => (
        <div key={seg} className={`step-seg ${seg <= n ? "done" : ""}`} />
      ))}
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function VehicleIcon({ jenis }: { jenis?: string }) {
  if (jenis === "MOTOR") {
    return <Bike className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />;
  }
  return <Car className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [deniedBanner, setDeniedBanner] = useState(
    searchParams.get("denied") === "1"
  );

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);

  // Interactive Dashboard Controls (Admin / Kasir)
  const [chartAsTable, setChartAsTable] = useState(false);
  const [chartSelectedIdx, setChartSelectedIdx] = useState<number>(6);
  const [chartHoverIdx, setChartHoverIdx] = useState<number | null>(null);
  const [vehicleFilter, setVehicleFilter] = useState<DashFilter>("AKTIF");
  const [selectedMekanikId, setSelectedMekanikId] = useState<number | null>(
    null
  );

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat ringkasan");
      setData(json.data);
      const trend = json.data?.revenueTrend;
      if (Array.isArray(trend) && trend.length > 0) {
        setChartSelectedIdx(trend.length - 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleClaimTask(servisId: number, noInvoice: string) {
    if (!data?.mekanikId) {
      showToast(
        "Akun Anda belum terhubung dengan profil mekanik. Hubungi Administrator.",
        "error"
      );
      return;
    }
    setActionId(servisId);
    try {
      const res = await fetch(`/api/servis/${servisId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mekanikId: data.mekanikId,
          status: "DIPERIKSA",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengambil tugas");
      showToast(`Servis ${noInvoice} berhasil diambil.`, "success");
      await loadDashboard();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengambil tugas",
        "error"
      );
    } finally {
      setActionId(null);
    }
  }

  async function handleQuickStatus(
    servisId: number,
    nextStatus: "DIPERIKSA" | "DIKERJAKAN" | "SELESAI",
    noInvoice: string,
    prevStatus?: string
  ) {
    setActionId(servisId);
    try {
      const res = await fetch(`/api/servis/${servisId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui status");
      const canUndo =
        prevStatus &&
        nextStatus !== "SELESAI" &&
        (prevStatus === "ANTRIAN" || prevStatus === "DIPERIKSA");
      showToast(
        nextStatus === "SELESAI"
          ? `${noInvoice} selesai. Stok suku cadang dipotong otomatis.`
          : `${noInvoice} berpindah ke ${STATUS_SERVIS_META[nextStatus]?.label || nextStatus}.`,
        "success",
        canUndo
          ? {
              actionLabel: "Urungkan",
              onAction: async () => {
                await fetch(`/api/servis/${servisId}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: prevStatus }),
                });
                await loadDashboard();
              },
            }
          : undefined
      );
      window.dispatchEvent(new Event("bf:stock-changed"));
      await loadDashboard();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui status",
        "error"
      );
    } finally {
      setActionId(null);
    }
  }

  const filteredVehicles = useMemo(() => {
    const list = data?.recentServis || [];
    return list.filter((wo) => {
      if (selectedMekanikId !== null && wo.mekanik?.id !== selectedMekanikId) {
        return false;
      }
      if (vehicleFilter === "AKTIF") {
        return wo.status !== "DIBAYAR" && wo.status !== "BATAL";
      }
      if (vehicleFilter === "SIAP_BAYAR") {
        return wo.status === "SELESAI";
      }
      if (vehicleFilter === "MOBIL") {
        return wo.kendaraan.jenisKendaraan === "MOBIL";
      }
      if (vehicleFilter === "MOTOR") {
        return wo.kendaraan.jenisKendaraan === "MOTOR";
      }
      return true;
    });
  }, [data?.recentServis, vehicleFilter, selectedMekanikId]);

  if (loading && !data) {
    return (
      <div role="status" aria-live="polite" className="space-y-6">
        <div className="h-9 w-64 ui-soft animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 h-72 ui-card animate-pulse" />
          <div className="xl:col-span-4 h-72 ui-card animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-44 ui-card animate-pulse" />
          <div className="h-44 ui-card animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div role="alert" className="p-6 ui-card st-DANGER space-y-3">
        <p className="font-bold">Gagal memuat Dashboard</p>
        <p className="text-sm">
          {error || "Terjadi kesalahan saat membaca data."}
        </p>
        <button
          type="button"
          onClick={loadDashboard}
          className="ui-btn-danger min-h-[44px] px-4 py-2 text-xs"
        >
          Coba Muat Ulang
        </button>
      </div>
    );
  }

  const firstName = (data.user?.namaLengkap || "Tim Bengkel").split(" ")[0];

  const deniedAlert = deniedBanner && (
    <div
      role="alert"
      className="p-4 rounded-[14px] st-DIPERIKSA text-sm flex items-center justify-between gap-3"
    >
      <span className="flex items-center gap-2 font-medium">
        <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        Anda tidak memiliki izin untuk membuka halaman yang diminta.
      </span>
      <button
        type="button"
        aria-label="Tutup peringatan"
        onClick={() => {
          setDeniedBanner(false);
          router.replace("/dashboard");
        }}
        className="p-1.5 rounded-lg ui-btn-ghost"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );

  // =========================================================================
  // TAMPILAN KHUSUS MEKANIK
  // =========================================================================
  if (data.role === "MEKANIK" && data.mechanicKpi) {
    const mk = data.mechanicKpi;
    const myJobs = data.myActiveServis || [];
    const unassigned = data.unassignedServis || [];

    return (
      <div className="space-y-6">
        {deniedAlert}

        {!data.mekanikId && (
          <div
            role="alert"
            className="p-4 rounded-[14px] st-DIPERIKSA text-sm flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Akun login Anda belum terhubung dengan profil mekanik. Minta{" "}
              <strong>Administrator</strong> menautkan akun ini di menu{" "}
              <em>Pengguna &amp; Mekanik</em>, lalu keluar dan masuk kembali.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold ui-muted">
              Selamat bekerja, {firstName}
            </p>
            <h1 className="fluid-h1 font-bold mt-0.5">Dashboard Mekanik</h1>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="ui-btn-soft min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ui-card p-5">
            <span className="text-xs font-semibold ui-muted">
              Tugas Aktif Saya
            </span>
            <p className="mt-2 text-2xl font-bold font-tech">
              {mk.tugasAktif}{" "}
              <span className="text-xs font-sans font-medium ui-muted">Unit</span>
            </p>
          </div>
          <div className="ui-card p-5">
            <span className="text-xs font-semibold ui-muted">
              Sedang Dikerjakan
            </span>
            <p
              className="mt-2 text-2xl font-bold font-tech"
              style={{ color: "var(--accent)" }}
            >
              {mk.dikerjakanSaya}{" "}
              <span className="text-xs font-sans font-medium ui-muted">Unit</span>
            </p>
          </div>
          <div className="ui-card p-5">
            <span className="text-xs font-semibold ui-muted">
              Selesai Hari Ini
            </span>
            <p className="mt-2 text-2xl font-bold font-tech">
              {mk.selesaiHariIni}{" "}
              <span className="text-xs font-sans font-medium ui-muted">Unit</span>
            </p>
          </div>
          <div
            className={`ui-card p-5 ${mk.unassignedCount > 0 ? "st-DIPERIKSA" : ""}`}
          >
            <span className="text-xs font-semibold opacity-80">
              Menunggu Mekanik
            </span>
            <p className="mt-2 text-2xl font-bold font-tech">
              {mk.unassignedCount}{" "}
              <span className="text-xs font-sans font-medium opacity-80">
                Antrian
              </span>
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-bold min-w-0">
              Kendaraan Ditugaskan ke Saya ({myJobs.length})
            </h2>
            <Link
              href="/servis"
              className="text-xs font-semibold hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              style={{ color: "var(--accent)" }}
            >
              Semua Servis <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {myJobs.length === 0 ? (
            <div className="ui-card p-8 text-center ui-muted text-sm">
              <CheckCircle2
                className="w-8 h-8 mx-auto mb-2"
                style={{ color: "var(--accent)" }}
                aria-hidden="true"
              />
              Tidak ada antrian aktif saat ini. Cek daftar antrian menunggu mekanik di bawah.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myJobs.map((job) => {
                const meta = STATUS_SERVIS_META[job.status] || {
                  label: job.status,
                  badgeClass: "ui-tag st-ANTRIAN",
                };
                return (
                  <article
                    key={job.id}
                    className="ui-card ui-card-interactive p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-[11px] ui-soft flex items-center justify-center shrink-0">
                            <VehicleIcon jenis={job.kendaraan.jenisKendaraan} />
                          </div>
                          <div className="min-w-0">
                            <span className="ui-plate">{job.kendaraan.platNomor}</span>
                            <p className="text-sm font-semibold truncate mt-1">
                              {job.kendaraan.merek.namaMerek} {job.kendaraan.modelTipe}
                            </p>
                          </div>
                        </div>
                        <span className={`${meta.badgeClass} shrink-0`}>
                          {meta.label}
                        </span>
                      </div>

                      <p className="text-xs ui-muted">
                        {job.pelanggan.namaPelanggan} ·{" "}
                        <span className="font-tech">{job.noInvoice}</span> ·{" "}
                        {formatTanggalWaktu(job.tanggalMasuk)}
                      </p>

                      <StepTrack status={job.status} />

                      <p className="text-sm ui-soft p-3 leading-snug">
                        {job.keluhan}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs ui-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          Estimasi: {formatDurasiMenit(job.estimasiMenit)}
                        </span>
                        <span>
                          {job.jumlahJasa ?? 0} jasa · {job.jumlahPart ?? 0} suku cadang
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t ui-divider">
                      {job.status === "ANTRIAN" && (
                        <button
                          type="button"
                          disabled={actionId === job.id}
                          onClick={() =>
                            handleQuickStatus(
                              job.id,
                              "DIPERIKSA",
                              job.noInvoice,
                              job.status
                            )
                          }
                          className="ui-btn-primary min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 text-xs"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          Mulai Periksa
                        </button>
                      )}
                      {job.status === "DIPERIKSA" && (
                        <button
                          type="button"
                          disabled={actionId === job.id}
                          onClick={() =>
                            handleQuickStatus(
                              job.id,
                              "DIKERJAKAN",
                              job.noInvoice,
                              job.status
                            )
                          }
                          className="ui-btn-primary min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 text-xs"
                        >
                          <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                          Mulai Kerjakan
                        </button>
                      )}
                      <Link
                        href={`/servis/${job.id}`}
                        className="ui-btn-soft min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 text-xs"
                      >
                        Buka Detail
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {unassigned.length > 0 && (
          <div className="ui-card overflow-hidden">
            <div className="px-6 py-4 border-b ui-divider">
              <h2 className="text-base font-bold">
                Antrian Menunggu Mekanik ({unassigned.length})
              </h2>
              <p className="text-xs ui-muted mt-0.5">
                Servis yang belum ditugaskan. Klik Ambil Tugas untuk langsung menangani.
              </p>
            </div>
            <div className="divide-y ui-divider">
              {unassigned.map((wo) => (
                <div
                  key={wo.id}
                  className="p-5 flex flex-wrap items-center justify-between gap-4 ui-table-row"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ui-plate">{wo.kendaraan.platNomor}</span>
                      <span className="font-bold text-sm">
                        {wo.kendaraan.merek.namaMerek} {wo.kendaraan.modelTipe}
                      </span>
                      <span className="text-xs font-tech ui-muted">
                        {wo.noInvoice}
                      </span>
                    </div>
                    <p className="text-sm ui-muted">{wo.keluhan}</p>
                    <p className="text-xs ui-muted">
                      Masuk: {formatTanggalWaktu(wo.tanggalMasuk)} · Estimasi:{" "}
                      {formatDurasiMenit(wo.estimasiMenit)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={actionId === wo.id}
                    onClick={() => handleClaimTask(wo.id, wo.noInvoice)}
                    className="ui-btn-primary min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs"
                  >
                    <Hand className="w-4 h-4" aria-hidden="true" />
                    {actionId === wo.id ? "Memproses..." : "Ambil Tugas"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TAMPILAN KHUSUS GUDANG (Mempertahankan alur stok efektif web)
  // =========================================================================
  if (data.role === "GUDANG" && data.warehouseKpi) {
    const wk = data.warehouseKpi;
    const lowStock = data.lowStockItems || [];
    const mutasi = data.recentMutasi || [];

    return (
      <div className="space-y-6">
        {deniedAlert}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold ui-muted">
              Selamat bekerja, {firstName}
            </p>
            <h1 className="fluid-h1 font-bold mt-0.5">
              Dashboard Gudang &amp; Suku Cadang
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/mutasi-stok"
              className="ui-btn-primary min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 text-xs"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              Catat Restock / Opname
            </Link>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="ui-btn-soft min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Muat Ulang
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="ui-card p-5">
            <span className="text-xs font-semibold ui-muted">
              Total SKU Aktif
            </span>
            <p className="mt-2 text-2xl font-bold font-tech">
              {wk.totalSukuCadang}
            </p>
            <p className="mt-1 text-xs ui-muted">
              Nilai aset modal: {formatRupiah(wk.nilaiAsetStok)}
            </p>
          </div>
          <div
            className={`ui-card p-5 ${wk.stokMenipisCount > 0 ? "st-DANGER" : ""}`}
          >
            <span className="text-xs font-semibold opacity-85">
              Stok Menipis
            </span>
            <p className="mt-2 text-2xl font-bold font-tech">
              {wk.stokMenipisCount}{" "}
              <span className="text-xs font-sans font-medium opacity-85">SKU</span>
            </p>
            <p className="mt-1 text-xs font-semibold">
              Stok habis (0): {wk.stokHabisCount} SKU
            </p>
          </div>
          <div className="ui-card p-5">
            <span className="text-xs font-semibold ui-muted">
              Mutasi Hari Ini
            </span>
            <p
              className="mt-2 text-2xl font-bold font-tech"
              style={{ color: "var(--accent)" }}
            >
              {wk.mutasiHariIni}
            </p>
            <p className="mt-1 text-xs ui-muted">
              Restock, keluar servis, opname &amp; retur
            </p>
          </div>
          <div className="ui-card p-5">
            <span className="text-xs font-semibold ui-muted">
              Servis Butuh Suku Cadang
            </span>
            <p className="mt-2 text-2xl font-bold font-tech">
              {wk.servisButuhPart}{" "}
              <span className="text-xs font-sans font-medium ui-muted">
                WO Aktif
              </span>
            </p>
            <p className="mt-1 text-xs ui-muted">
              Siapkan suku cadang sebelum selesai
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="ui-card overflow-hidden">
            <div className="px-6 py-4 border-b ui-divider flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Package className="w-4 h-4" style={{ color: "var(--accent)" }} aria-hidden="true" />
                Prioritas Restock
              </h2>
              <Link
                href="/suku-cadang?lowStock=true"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Kelola Semua
              </Link>
            </div>
            <div className="divide-y ui-divider">
              {lowStock.length === 0 ? (
                <div className="p-8 text-center text-sm ui-muted">
                  Semua stok suku cadang aman di atas batas minimum.
                </div>
              ) : (
                lowStock.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 ui-table-row"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {item.namaSukuCadang}
                      </p>
                      <p className="text-xs ui-muted font-tech">
                        {item.kodeSku} · {item.kategori.namaKategori}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="ui-tag st-DANGER font-tech">
                        {item.stokSaatIni}/{item.stokMinimum} {item.satuan}
                      </span>
                      <Link
                        href={`/mutasi-stok?restockId=${item.id}`}
                        className="ui-btn-soft min-h-[36px] inline-flex items-center gap-1 px-3 text-xs"
                      >
                        <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        Restock
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="ui-card overflow-hidden">
            <div className="px-6 py-4 border-b ui-divider flex items-center justify-between">
              <h2 className="text-base font-bold">Mutasi Stok Terbaru</h2>
              <Link
                href="/mutasi-stok"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Lihat Mutasi Stok
              </Link>
            </div>
            <div className="divide-y ui-divider">
              {mutasi.length === 0 ? (
                <div className="p-8 text-center text-sm ui-muted">
                  Belum ada catatan mutasi stok.
                </div>
              ) : (
                mutasi.map((m) => {
                  const meta = TIPE_MUTASI_META[m.tipeMutasi] || {
                    label: m.tipeMutasi,
                    badgeClass: "ui-tag st-ANTRIAN",
                    sign: "",
                  };
                  return (
                    <div
                      key={m.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 ui-table-row"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {m.sukuCadang.namaSukuCadang}
                        </p>
                        <p className="text-xs ui-muted">
                          {formatTanggalWaktu(m.createdAt)} ·{" "}
                          {m.dicatatOleh.namaLengkap}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`${meta.badgeClass} !text-[11px] !py-0.5`}>
                          {meta.label}
                        </span>
                        <p className="text-xs font-tech font-bold mt-1">
                          {m.stokSebelum} → {m.stokSesudah}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAMPILAN UTAMA ADMIN & KASIR (v2.4 Sage Teal + Ocean Dusk)
  // =========================================================================
  const isKasir = data.role === "KASIR";
  const kpi = data.kpi;
  const trend = data.revenueTrend || [];
  const statusMap = data.statusBreakdown || {};
  const lowStock = data.lowStockItems || [];
  const mekaniks = data.mekaniks || [];
  const readyToPay = data.readyToPayServis || [];
  const metodeMap = new Map(
    (data.metodeBayarHariIni || []).map((m) => [m.metode, m])
  );

  const totalTrend7 = trend.reduce((s, d) => s + d.total, 0);
  const maxTrend = Math.max(...trend.map((d) => d.total), 100000);
  const safeIdx = Math.min(chartSelectedIdx, Math.max(trend.length - 1, 0));
  const activeIdx =
    chartHoverIdx !== null
      ? Math.min(chartHoverIdx, Math.max(trend.length - 1, 0))
      : safeIdx;
  const focusDay = trend[activeIdx] || { label: "-", total: 0, count: 0 };

  const cntAntrian = statusMap.ANTRIAN || 0;
  const cntDiperiksa = statusMap.DIPERIKSA || 0;
  const cntDikerjakan = statusMap.DIKERJAKAN || 0;
  const cntSelesai = statusMap.SELESAI || 0;
  const cntDibayar = statusMap.DIBAYAR || 0;
  const cntDone = cntSelesai + cntDibayar;
  const totalNonBatal =
    cntAntrian + cntDiperiksa + cntDikerjakan + cntSelesai + cntDibayar;
  const donePct =
    totalNonBatal > 0 ? Math.round((cntDone / totalNonBatal) * 100) : 0;
  const ringCirc = 301.59;
  const ringOffset = ringCirc - (donePct / 100) * ringCirc;

  const selectedMekanik =
    mekaniks.find((m) => m.id === selectedMekanikId) || null;

  return (
    <div className="space-y-7 pb-4">
      {deniedAlert}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold ui-muted">
            Selamat bekerja, {firstName}
          </p>
          <h1 className="fluid-h1 font-bold mt-0.5">
            {isKasir ? "Dashboard Kasir Hari Ini" : "Ringkasan Bengkel Hari Ini"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/servis"
            className="ui-btn-soft px-4 min-h-[42px] inline-flex items-center text-xs"
          >
            Papan Antrian
          </Link>
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="ui-btn-soft px-3.5 min-h-[42px] inline-flex items-center gap-1.5 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </div>
      </div>

      {/* HERO ROW: Deep Pine Revenue / Kasir Card (8) + Progress Ring & Live Mechanic Roster (4) */}
      <section
        className="grid grid-cols-1 xl:grid-cols-12 gap-5"
        aria-label={
          isKasir
            ? "Ringkasan penerimaan kasir dan progres servis"
            : "Ringkasan pendapatan dan progres kerja"
        }
      >
        {/* HERO REVENUE / KASIR CARD */}
        {isKasir ? (
          <div className="xl:col-span-8 ui-hero p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  className="text-xs font-medium"
                  style={{ color: "var(--hero-muted)" }}
                >
                  Penerimaan Kasir Hari Ini ({kpi?.transaksiBayarHariIni || 0} nota lunas)
                </h2>
                <p className="fluid-kpi font-bold font-tech tracking-tight mt-1">
                  {formatRupiah(kpi?.omzetHariIni || 0)}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 mt-3 text-xs">
                  <span
                    className="px-3 py-1 rounded-[8px] font-medium"
                    style={{
                      background: "var(--hero-chip)",
                      color: "var(--hero-fg)",
                    }}
                  >
                    Siap Bayar{" "}
                    <strong className="font-tech ml-1">
                      {kpi?.menungguBayar || 0} unit
                    </strong>
                  </span>
                  <span
                    className="px-3 py-1 rounded-[8px] font-medium"
                    style={{
                      background: "var(--hero-chip)",
                      color: "var(--hero-muted)",
                    }}
                  >
                    Servis Aktif{" "}
                    <strong
                      className="font-tech ml-1"
                      style={{ color: "var(--hero-fg)" }}
                    >
                      {kpi?.servisAktif || 0} unit
                    </strong>
                  </span>
                </div>
              </div>

              <div
                className="rounded-[14px] px-4 py-3 text-left sm:text-right min-w-[195px]"
                style={{ background: "var(--hero-chip)" }}
              >
                <p
                  className="text-xs font-medium"
                  style={{ color: "var(--hero-muted)" }}
                >
                  Data Bengkel
                </p>
                <p className="text-sm font-bold font-tech mt-1">
                  {kpi?.totalPelanggan || 0} Pelanggan
                </p>
                <p
                  className="text-xs font-tech mt-0.5"
                  style={{ color: "var(--hero-muted)" }}
                >
                  {kpi?.totalKendaraan || 0} Kendaraan Terdaftar
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span style={{ color: "var(--hero-muted)" }}>
                  Rekap Metode Pembayaran Hari Ini (WIB)
                </span>
                <Link
                  href="/laporan"
                  className="font-semibold hover:underline"
                  style={{ color: "var(--hero-fg)" }}
                >
                  Laporan Kasir
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(["TUNAI", "QRIS", "TRANSFER", "KARTU"] as const).map((m) => {
                  const stat = metodeMap.get(m);
                  return (
                    <div
                      key={m}
                      className="rounded-[12px] px-3.5 py-3"
                      style={{ background: "var(--hero-chip)" }}
                    >
                      <p
                        className="text-xs font-medium"
                        style={{ color: "var(--hero-muted)" }}
                      >
                        {METODE_BAYAR_LABELS[m]}
                      </p>
                      <p className="text-sm font-bold font-tech mt-1">
                        {formatRupiah(stat?.total || 0)}
                      </p>
                      <p
                        className="text-[11px] font-tech mt-0.5"
                        style={{ color: "var(--hero-muted)" }}
                      >
                        {stat?.jumlah || 0} nota
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
        <div className="xl:col-span-8 ui-hero p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2
                className="text-xs font-medium"
                style={{ color: "var(--hero-muted)" }}
              >
                Omzet Terbayar Bulan Ini ({kpi?.transaksiBayarBulanIni || 0} nota)
              </h2>
              <p className="fluid-kpi font-bold font-tech tracking-tight mt-1">
                {formatRupiah(kpi?.omzetBulanIni || 0)}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 mt-3 text-xs">
                <span
                  className="px-3 py-1 rounded-[8px] font-medium"
                  style={{
                    background: "var(--hero-chip)",
                    color: "var(--hero-fg)",
                  }}
                >
                  Hari ini{" "}
                  <strong className="font-tech ml-1">
                    {formatRupiah(kpi?.omzetHariIni || 0)}
                  </strong>
                </span>
                <span
                  className="px-3 py-1 rounded-[8px] font-medium"
                  style={{
                    background: "var(--hero-chip)",
                    color: "var(--hero-muted)",
                  }}
                >
                  7 hari terakhir{" "}
                  <strong
                    className="font-tech ml-1"
                    style={{ color: "var(--hero-fg)" }}
                  >
                    {formatRupiah(totalTrend7)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Focus Day Readout */}
            <div
              className="rounded-[14px] px-4 py-3 text-left sm:text-right min-w-[195px]"
              style={{ background: "var(--hero-chip)" }}
            >
              <p
                className="text-xs font-tech"
                style={{ color: "var(--hero-muted)" }}
              >
                {focusDay.label} · {focusDay.count ?? 0} nota lunas
              </p>
              <p className="text-lg font-bold font-tech mt-0.5">
                {formatRupiah(focusDay.total)}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--hero-muted)" }}>
                Pelanggan: {kpi?.totalPelanggan || 0} · Unit:{" "}
                {kpi?.totalKendaraan || 0}
              </p>
            </div>
          </div>

          {/* Chart Legend + Accessible Table Toggle */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ color: "var(--hero-muted)" }}
          >
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: "var(--chart-jasa)" }}
                  aria-hidden="true"
                />
                <span>Omzet harian 7 hari terakhir (WIB)</span>
              </span>
            </div>
            <button
              type="button"
              aria-pressed={chartAsTable}
              onClick={() => setChartAsTable((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-[8px] text-xs font-semibold transition-colors"
              style={{
                background: "var(--hero-chip)",
                color: "var(--hero-fg)",
              }}
            >
              {chartAsTable ? (
                <>
                  <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lihat Grafik</span>
                </>
              ) : (
                <>
                  <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lihat Tabel</span>
                </>
              )}
            </button>
          </div>

          {/* Chart or Accessible Data Table */}
          {!chartAsTable ? (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 640 160"
                className="w-full min-w-[320px] h-40"
                role="img"
                aria-label="Grafik omzet harian bengkel 7 hari terakhir"
                onMouseLeave={() => setChartHoverIdx(null)}
              >
                <defs>
                  <linearGradient id="emberBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-bar-top)" />
                    <stop offset="52%" stopColor="var(--chart-bar-mid)" />
                    <stop offset="100%" stopColor="var(--chart-bar-bot)" />
                  </linearGradient>
                </defs>
                <line
                  x1="0"
                  y1="146"
                  x2="640"
                  y2="146"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                <line
                  x1="0"
                  y1="86"
                  x2="640"
                  y2="86"
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="4 6"
                  strokeWidth="1"
                />
                {trend.map((day, i) => {
                  const slotW = 640 / Math.max(trend.length, 1);
                  const cx = i * slotW + slotW / 2;
                  const barH =
                    day.total > 0
                      ? Math.max(12, Math.round((day.total / maxTrend) * 118))
                      : 6;
                  const isSel = i === activeIdx;
                  const opacity =
                    chartHoverIdx !== null
                      ? isSel
                        ? 1
                        : 0.42
                      : isSel
                        ? 1
                        : 0.72;
                  return (
                    <g
                      key={day.tanggal}
                      className="hero-bar-group"
                      tabIndex={0}
                      role="button"
                      aria-label={`${day.label}: ${formatRupiah(day.total)}`}
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        setChartSelectedIdx(i);
                        setChartHoverIdx(null);
                      }}
                      onMouseEnter={() => setChartHoverIdx(i)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setChartSelectedIdx(i);
                        }
                      }}
                    >
                      <rect
                        x={cx - 34}
                        y={12}
                        width={68}
                        height={134}
                        rx={12}
                        fill={isSel ? "rgba(255,255,255,0.09)" : "transparent"}
                      />
                      <rect
                        x={cx - 18}
                        y={146 - barH}
                        width={36}
                        height={barH}
                        rx={8}
                        fill={
                          day.total > 0
                            ? "url(#emberBarGrad)"
                            : "rgba(255,255,255,0.14)"
                        }
                        opacity={opacity}
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="grid grid-cols-7 gap-1.5 mt-2">
                {trend.map((day, i) => {
                  const active = i === activeIdx;
                  return (
                    <button
                      key={day.tanggal}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setChartSelectedIdx(i);
                        setChartHoverIdx(null);
                      }}
                      className={`font-tech text-[11px] py-1.5 px-1 rounded-[8px] truncate transition-colors ${
                        active
                          ? "bg-white/15 font-semibold"
                          : "hover:bg-white/[0.08]"
                      }`}
                      style={{
                        color: active ? "var(--hero-fg)" : "var(--hero-muted)",
                      }}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              className="overflow-x-auto rounded-[12px] p-3"
              style={{ background: "var(--hero-chip)" }}
            >
              <table className="w-full text-xs text-left">
                <thead>
                  <tr
                    className="border-b border-white/15"
                    style={{ color: "var(--hero-muted)" }}
                  >
                    <th className="py-2 pr-3 font-semibold">Tanggal</th>
                    <th className="py-2 px-2 text-right font-semibold">Nota</th>
                    <th className="py-2 pl-2 text-right font-semibold">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-tech">
                  {trend.map((day) => (
                    <tr key={day.tanggal}>
                      <td className="py-2 pr-3 font-semibold">{day.label}</td>
                      <td
                        className="py-2 px-2 text-right"
                        style={{ color: "var(--hero-muted)" }}
                      >
                        {day.count ?? 0}
                      </td>
                      <td className="py-2 pl-2 text-right font-bold">
                        {formatRupiah(day.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        )}

        {/* PROGRESS RING & LIVE SYNCED MECHANIC ROSTER (Point #3) */}
        <div className="xl:col-span-4 ui-card p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Progres Penyelesaian
              </h2>
              <p className="text-xs ui-muted mt-0.5">
                Rasio transaksi selesai &amp; lunas
              </p>
            </div>
            <Link
              href="/servis?status=SELESAI"
              className="ui-tag st-SELESAI hover:opacity-90"
            >
              {cntSelesai} Siap Bayar
            </Link>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--chart-bar-top)" />
                    <stop offset="100%" stopColor="var(--chart-bar-mid)" />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="var(--bg-soft-solid)"
                  strokeWidth="11"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="url(#ringGrad)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset.toFixed(1)}
                  style={{ transition: "stroke-dashoffset 280ms var(--ease-fluid)" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-tech text-xl font-bold leading-none">
                  {donePct}%
                </span>
                <span className="text-[11px] ui-muted mt-1 font-tech">
                  {cntDone} / {totalNonBatal}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2 min-w-0 text-xs">
              <div className="flex items-center justify-between">
                <span className="ui-muted">Antrian</span>
                <strong className="font-tech font-semibold">{cntAntrian}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="ui-muted">Diperiksa</span>
                <strong className="font-tech font-semibold">{cntDiperiksa}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="ui-muted">Dikerjakan</span>
                <strong className="font-tech font-semibold">
                  {cntDikerjakan}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="ui-muted">Selesai &amp; Lunas</span>
                <strong className="font-tech font-semibold">{cntDone}</strong>
              </div>
            </div>
          </div>

          {/* LIVE MECHANICS WORKLOAD (Point #3: synced & click-to-filter!) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Mekanik Bertugas</span>
              <span className="ui-muted">
                {selectedMekanik ? "Filter aktif" : `${mekaniks.length} teknisi`}
              </span>
            </div>
            {mekaniks.length === 0 ? (
              <p className="text-xs ui-muted ui-soft p-3 text-center">
                Belum ada mekanik aktif terdaftar.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {mekaniks.slice(0, 6).map((m) => {
                  const busy = m.activeCount > 0 || m.status === "SIBUK";
                  const picked = selectedMekanikId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={picked}
                      onClick={() =>
                        setSelectedMekanikId(picked ? null : m.id)
                      }
                      className={`pay-card p-2.5 text-center ${
                        picked ? "is-picked" : ""
                      }`}
                    >
                      <span
                        className={`inline-flex w-8 h-8 rounded-full items-center justify-center text-xs font-semibold ${
                          busy ? "st-DIPERIKSA" : "st-DIBAYAR"
                        }`}
                      >
                        {getInitials(m.namaMekanik)}
                      </span>
                      <p className="text-xs font-semibold truncate mt-1.5">
                        {m.namaMekanik.split(" ")[0]}
                      </p>
                      <p className="text-[11px] ui-muted font-tech truncate">
                        {m.activeCount > 0
                          ? `${m.activeCount} unit`
                          : "Tersedia"}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECOND ROW: FILTERABLE VEHICLE CARDS (Point #1 & #2) + LOW STOCK (Effective Web Flow) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Vehicle Cards */}
        <div className="xl:col-span-8 space-y-4 min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Kendaraan Sedang Ditangani
              </h2>
              <p className="text-xs ui-muted">
                Fokus unit aktif terlebih dahulu, atau ubah filter untuk melihat riwayat lunas.
              </p>
            </div>
            <Link
              href="/servis"
              className="ui-btn-ghost px-3 min-h-[38px] inline-flex items-center gap-1 text-xs font-semibold"
              style={{ color: "var(--accent)" }}
            >
              Lihat Semua <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {/* Quick Filter Chips (Point #2: Active vs Paid + Mobil/Motor + Mechanic Filter) */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { k: "AKTIF", label: "Aktif" },
                { k: "SIAP_BAYAR", label: `Siap Bayar (${cntSelesai})` },
                { k: "MOBIL", label: "Mobil" },
                { k: "MOTOR", label: "Motor" },
                { k: "SEMUA", label: "Semua" },
              ] as const
            ).map((f) => {
              const on = vehicleFilter === f.k;
              return (
                <button
                  key={f.k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setVehicleFilter(f.k)}
                  className={`${
                    on ? "ui-chip-active" : "ui-btn-soft"
                  } px-3.5 min-h-[38px] text-xs`}
                >
                  {f.label}
                </button>
              );
            })}

            {selectedMekanik && (
              <button
                type="button"
                onClick={() => setSelectedMekanikId(null)}
                className="ui-tag st-DIKERJAKAN inline-flex items-center gap-1.5 min-h-[36px]"
              >
                <span>Mekanik: {selectedMekanik.namaMekanik}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {filteredVehicles.length === 0 ? (
            <div className="ui-card p-8 text-center space-y-2.5">
              <p className="text-sm font-semibold">
                Tidak ada kendaraan pada filter ini
              </p>
              <p className="text-xs ui-muted">
                Coba ubah filter ke Semua atau catat servis baru.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                {vehicleFilter !== "SEMUA" && (
                  <button
                    type="button"
                    onClick={() => {
                      setVehicleFilter("SEMUA");
                      setSelectedMekanikId(null);
                    }}
                    className="ui-btn-soft px-4 min-h-[40px] text-xs"
                  >
                    Tampilkan Semua
                  </button>
                )}
                <Link
                  href="/servis/baru"
                  className="ui-btn-primary px-4 min-h-[40px] inline-flex items-center text-xs"
                >
                  Catat Servis Baru
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredVehicles.map((wo) => {
                const meta = STATUS_SERVIS_META[wo.status] || {
                  label: wo.status,
                  badgeClass: "ui-tag st-ANTRIAN",
                };
                const nextQuick: "DIPERIKSA" | "DIKERJAKAN" | "SELESAI" | null =
                  wo.status === "ANTRIAN"
                    ? "DIPERIKSA"
                    : wo.status === "DIPERIKSA"
                      ? "DIKERJAKAN"
                      : wo.status === "DIKERJAKAN"
                        ? "SELESAI"
                        : null;

                return (
                  <article
                    key={wo.id}
                    className="ui-card ui-card-interactive p-5 flex flex-col justify-between gap-4"
                  >
                    {/* Top: Icon + Plate + Model (inline km, zero pill fatigue) + Status Tag */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-[12px] ui-soft flex items-center justify-center shrink-0">
                          <VehicleIcon jenis={wo.kendaraan.jenisKendaraan} />
                        </div>
                        <div className="min-w-0">
                          <span className="ui-plate">
                            {wo.kendaraan.platNomor}
                          </span>
                          <p className="text-sm font-semibold leading-snug mt-1 flex flex-wrap items-baseline gap-x-1.5">
                            <span className="truncate">
                              {wo.kendaraan.merek.namaMerek}{" "}
                              {wo.kendaraan.modelTipe}
                            </span>
                            {wo.kilometerSaatServis ? (
                              <span className="font-tech text-xs font-normal ui-muted whitespace-nowrap">
                                · {formatAngka(wo.kilometerSaatServis)} km
                              </span>
                            ) : null}
                          </p>
                        </div>
                      </div>
                      <span className={`${meta.badgeClass} shrink-0`}>
                        {meta.label}
                      </span>
                    </div>

                    {/* Context & 4-Step Track */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs ui-muted gap-2">
                        <span className="truncate">
                          {wo.pelanggan.namaPelanggan} ·{" "}
                          {wo.mekanik
                            ? wo.mekanik.namaMekanik.split(" ")[0]
                            : "Belum ditugaskan"}
                        </span>
                        <span className="font-tech shrink-0">
                          {wo.noInvoice}
                        </span>
                      </div>
                      <StepTrack status={wo.status} />
                    </div>

                    {/* Footer: Total + Actions */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <strong className="font-tech text-base font-bold">
                        {formatRupiah(wo.totalBiaya)}
                      </strong>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/servis/${wo.id}`}
                          className="ui-btn-soft px-3.5 min-h-[40px] lg:min-h-[36px] inline-flex items-center text-xs"
                        >
                          {isKasir ? "Detail & Kasir" : "Detail Servis"}
                        </Link>
                        {wo.status === "SELESAI" ? (
                          <Link
                            href={`/servis/${wo.id}#panel-kasir`}
                            className="ui-btn-primary px-3.5 min-h-[40px] lg:min-h-[36px] inline-flex items-center text-xs"
                          >
                            Bayar
                          </Link>
                        ) : nextQuick ? (
                          <button
                            type="button"
                            disabled={actionId === wo.id}
                            onClick={() =>
                              handleQuickStatus(
                                wo.id,
                                nextQuick,
                                wo.noInvoice,
                                wo.status
                              )
                            }
                            className="ui-btn-primary px-3.5 min-h-[40px] lg:min-h-[36px] text-xs"
                          >
                            {actionId === wo.id ? "..." : "Lanjut"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR PANEL: Antrian Siap Bayar (Kasir) vs Stok Hampir Habis (Admin) */}
        {isKasir ? (
          <div className="xl:col-span-4 space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  Antrian Siap Bayar
                </h2>
                <p className="text-xs ui-muted">
                  Unit selesai pengerjaan dan menunggu pembayaran ({cntSelesai} unit)
                </p>
              </div>
              <Link
                href="/servis?status=SELESAI"
                className="ui-btn-ghost px-3 min-h-[38px] inline-flex items-center text-xs font-semibold"
                style={{ color: "var(--accent)" }}
              >
                Lihat Semua
              </Link>
            </div>

            <div className="ui-card overflow-hidden">
              {readyToPay.length === 0 ? (
                <div className="p-6 text-center text-xs ui-muted">
                  Belum ada kendaraan yang menunggu pembayaran saat ini.
                </div>
              ) : (
                <div className="divide-y ui-divider">
                  {readyToPay.map((wo) => (
                    <div
                      key={wo.id}
                      className="p-4 space-y-2.5 ui-table-row"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <span className="ui-plate">
                            {wo.kendaraan.platNomor}
                          </span>
                          <p className="text-sm font-semibold truncate mt-1">
                            {wo.kendaraan.merek.namaMerek}{" "}
                            {wo.kendaraan.modelTipe}
                          </p>
                          <p className="text-xs ui-muted truncate">
                            {wo.pelanggan.namaPelanggan} ·{" "}
                            <span className="font-tech">{wo.noInvoice}</span>
                          </p>
                        </div>
                        <span className="ui-tag st-SELESAI shrink-0">
                          Siap Bayar
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs gap-2 pt-1">
                        <strong className="font-tech text-sm font-bold">
                          {formatRupiah(wo.totalBiaya)}
                        </strong>
                        <Link
                          href={`/servis/${wo.id}#panel-kasir`}
                          className="ui-btn-primary px-3.5 min-h-[36px] inline-flex items-center text-xs"
                        >
                          Proses Bayar
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
        <div className="xl:col-span-4 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Stok Hampir Habis
              </h2>
              <p className="text-xs ui-muted">
                Di bawah batas minimum gudang ({kpi?.stokMenipisCount || 0} SKU)
              </p>
            </div>
            <Link
              href="/suku-cadang?lowStock=true"
              className="ui-btn-ghost px-3 min-h-[38px] inline-flex items-center text-xs font-semibold"
              style={{ color: "var(--accent)" }}
            >
              Kelola Stok
            </Link>
          </div>

          <div className="ui-card overflow-hidden">
            {lowStock.length === 0 ? (
              <div className="p-6 text-center text-xs ui-muted">
                Seluruh stok suku cadang aman di atas batas minimum.
              </div>
            ) : (
              <div className="divide-y ui-divider">
                {lowStock.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round(
                      (item.stokSaatIni / Math.max(item.stokMinimum * 2, 1)) *
                        100
                    )
                  );
                  return (
                    <div
                      key={item.id}
                      className="p-4 space-y-2.5 ui-table-row"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {item.namaSukuCadang}
                          </p>
                          <p className="font-tech text-xs ui-muted mt-0.5">
                            {item.kodeSku} · {item.kategori.namaKategori}
                          </p>
                        </div>
                        <span className="ui-tag st-DANGER font-tech shrink-0">
                          {item.stokSaatIni} {item.satuan}
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ background: "var(--bg-soft)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: "var(--danger-solid)",
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="ui-muted">
                          Min:{" "}
                          <strong className="font-tech">
                            {item.stokMinimum} {item.satuan}
                          </strong>
                        </span>
                        <Link
                          href={`/mutasi-stok?restockId=${item.id}`}
                          className="ui-btn-soft px-3 min-h-[34px] inline-flex items-center gap-1.5 text-xs"
                        >
                          <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          Restock
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm ui-muted">Memuat Dashboard Bengkel Faye...</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
