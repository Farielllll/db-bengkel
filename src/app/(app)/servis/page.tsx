"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Wrench,
  Printer,
  Eye,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Car,
  Bike,
  Columns3,
  List,
} from "lucide-react";
import {
  formatAngka,
  formatRupiah,
  formatTanggalWaktu,
  STATUS_SERVIS_META,
} from "@/lib/format";
import { useToast } from "@/components/ToastProvider";

interface ServisRow {
  id: number;
  noInvoice: string;
  tanggalMasuk: string;
  kilometerSaatServis?: number;
  status: string;
  stokTerpotong: boolean;
  totalBiaya: string;
  keluhan: string;
  pelanggan: { namaPelanggan: string; noHp: string };
  kendaraan: {
    platNomor: string;
    jenisKendaraan: string;
    modelTipe: string;
    merek: { namaMerek: string };
  };
  mekanik: { namaMekanik: string } | null;
  _count: { detailJasa: number; detailSukuCadang: number };
}

const PAGE_SIZE = 15;
const KANBAN_COLS = [
  { key: "ANTRIAN", title: "Antrian Masuk" },
  { key: "DIPERIKSA", title: "Pemeriksaan" },
  { key: "DIKERJAKAN", title: "Dikerjakan" },
  { key: "SELESAI", title: "Siap Bayar" },
] as const;

function stepCount(status: string): number {
  const map: Record<string, number> = {
    ANTRIAN: 1,
    DIPERIKSA: 2,
    DIKERJAKAN: 3,
    SELESAI: 4,
    DIBAYAR: 4,
    BATAL: 0,
  };
  return map[status] ?? 0;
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

function VehicleIcon({ jenis }: { jenis?: string }) {
  if (jenis === "MOTOR") {
    return <Bike className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />;
  }
  return <Car className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />;
}

function ServisListContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const initialStatus = searchParams.get("status") || "ALL";
  const initialQ = searchParams.get("q") || "";

  const [items, setItems] = useState<ServisRow[]>([]);
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [q, setQ] = useState(initialQ);
  const [mineOnly, setMineOnly] = useState(false);
  const [role, setRole] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function loadData(st = statusFilter, search = q, mine = mineOnly) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (st !== "ALL") params.set("status", st);
      if (search) params.set("q", search);
      if (mine) params.set("mine", "true");
      const res = await fetch(`/api/servis?${params.toString()}`);
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Gagal memuat daftar servis");
      setItems(json.data || []);
      setPage(1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar servis"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setStatusFilter(initialStatus);
    setQ(initialQ);
    if (initialStatus === "DIBAYAR" || initialStatus === "BATAL") {
      setViewMode("table");
    }
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((j) => {
        const userRole = j.user?.role || "";
        setRole(userRole);
        const isMech = userRole === "MEKANIK" && !initialQ;
        setMineOnly(isMech);
        loadData(initialStatus, initialQ, isMech);
      });
  }, [initialStatus, initialQ]);

  async function advanceQuick(
    wo: ServisRow,
    nextStatus: "DIPERIKSA" | "DIKERJAKAN" | "SELESAI"
  ) {
    setBusyId(wo.id);
    try {
      const res = await fetch(`/api/servis/${wo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui status");
      showToast(
        nextStatus === "SELESAI"
          ? `${wo.kendaraan.platNomor} selesai. Stok suku cadang dipotong otomatis.`
          : `${wo.kendaraan.platNomor} pindah ke ${STATUS_SERVIS_META[nextStatus]?.label || nextStatus}.`,
        "success"
      );
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui status",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const pagedItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-5 pb-4">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="fluid-h1 font-bold">Antrian &amp; Daftar Servis</h1>
          <p className="text-sm ui-muted mt-0.5">
            Pantau antrian kendaraan per tahap atau cari cepat lewat daftar tabel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="ui-soft p-1 inline-flex items-center gap-1"
            role="group"
            aria-label="Pilih tampilan daftar servis"
          >
            <button
              type="button"
              aria-pressed={viewMode === "kanban"}
              onClick={() => setViewMode("kanban")}
              className={`${
                viewMode === "kanban" ? "ui-chip-active" : "ui-btn-ghost"
              } px-3.5 min-h-[38px] inline-flex items-center gap-1.5 text-xs`}
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              Papan Antrian
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`${
                viewMode === "table" ? "ui-chip-active" : "ui-btn-ghost"
              } px-3.5 min-h-[38px] inline-flex items-center gap-1.5 text-xs`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              Daftar Tabel
            </button>
          </div>

          {(role === "ADMIN" || role === "KASIR") && (
            <Link
              href="/servis/baru"
              className="ui-btn-primary min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 px-4 text-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Servis Baru
            </Link>
          )}
        </div>
      </div>

      {/* Filters & Search Card */}
      <div className="ui-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            "ALL",
            "ANTRIAN",
            "DIPERIKSA",
            "DIKERJAKAN",
            "SELESAI",
            "DIBAYAR",
            "BATAL",
          ].map((st) => {
            const label =
              st === "ALL" ? "Semua" : STATUS_SERVIS_META[st]?.label || st;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatusFilter(st);
                  if (st === "DIBAYAR" || st === "BATAL") setViewMode("table");
                  loadData(st, q, mineOnly);
                }}
                className={`${
                  active ? "ui-chip-active" : "ui-btn-soft"
                } min-h-[38px] px-3.5 text-xs`}
              >
                {label}
              </button>
            );
          })}

          {role === "MEKANIK" && (
            <button
              type="button"
              aria-pressed={mineOnly}
              onClick={() => {
                const next = !mineOnly;
                setMineOnly(next);
                loadData(statusFilter, q, next);
              }}
              className={`${
                mineOnly ? "ui-chip-active" : "ui-btn-soft"
              } min-h-[38px] px-3.5 text-xs whitespace-nowrap`}
            >
              {mineOnly ? "Hanya Tugas Saya" : "Semua Mekanik"}
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData(statusFilter, q, mineOnly);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <label htmlFor="search-servis" className="sr-only">
              Cari transaksi servis
            </label>
            <Search
              className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="search-servis"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nomor nota, plat nomor, pelanggan, keluhan..."
              className="ui-input w-full min-h-[42px] pl-10 pr-10 py-2 text-xs"
            />
            {q && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => {
                  setQ("");
                  loadData(statusFilter, "", mineOnly);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded ui-btn-ghost ui-muted"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="ui-btn-soft min-h-[42px] px-4 text-xs"
          >
            Cari
          </button>
        </form>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[14px] st-DANGER text-sm flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => loadData()}
            className="ui-btn-danger px-3 py-1.5 text-xs"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* KANBAN BOARD VIEW */}
      {viewMode === "kanban" ? (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 ui-soft animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
            {KANBAN_COLS.map((col) => {
              const colItems = items.filter((w) => w.status === col.key);
              return (
                <section
                  key={col.key}
                  className="ui-soft p-2.5 2xl:p-3.5 space-y-2.5 2xl:space-y-3 min-w-0"
                  aria-label={`Kolom ${col.title}`}
                >
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-xs font-semibold truncate">{col.title}</h2>
                    <span className="font-tech text-xs font-semibold px-2 py-0.5 rounded-[7px] ui-card shrink-0">
                      {colItems.length}
                    </span>
                  </div>
                  <div className="space-y-2.5 2xl:space-y-3">
                    {colItems.length === 0 ? (
                      <div className="ui-card p-5 text-center text-xs ui-muted">
                        Belum ada unit
                      </div>
                    ) : (
                      colItems.map((wo) => {
                        const nextQuick:
                          | "DIPERIKSA"
                          | "DIKERJAKAN"
                          | "SELESAI"
                          | null =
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
                            className="ui-card ui-card-interactive p-3 2xl:p-4 space-y-2.5 min-w-0 overflow-hidden"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="ui-plate">
                                {wo.kendaraan.platNomor}
                              </span>
                              <span className="ui-muted shrink-0">
                                <VehicleIcon jenis={wo.kendaraan.jenisKendaraan} />
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold leading-snug truncate">
                                {wo.kendaraan.merek.namaMerek}{" "}
                                {wo.kendaraan.modelTipe}
                              </p>
                              <p className="text-xs ui-muted mt-0.5 truncate">
                                {wo.pelanggan.namaPelanggan}
                                {wo.kilometerSaatServis ? (
                                  <span className="font-tech">
                                    {" "}
                                    · {formatAngka(wo.kilometerSaatServis)} km
                                  </span>
                                ) : null}
                              </p>
                            </div>
                            <div className="space-y-0.5 text-xs ui-muted min-w-0">
                              <p className="truncate">
                                {wo.mekanik?.namaMekanik || "Belum ditugaskan"}
                              </p>
                              <p className="font-tech text-[11px] truncate">
                                {wo.noInvoice}
                              </p>
                            </div>
                            <StepTrack status={wo.status} />
                            <div className="space-y-2 pt-1">
                              {role !== "MEKANIK" ? (
                                <p className="font-tech text-xs font-bold">
                                  {formatRupiah(wo.totalBiaya)}
                                </p>
                              ) : (
                                <p className="text-xs ui-muted">
                                  {wo._count.detailJasa} jasa ·{" "}
                                  {wo._count.detailSukuCadang} suku cadang
                                </p>
                              )}
                              <div className="flex items-center gap-1.5 w-full">
                                <Link
                                  href={`/servis/${wo.id}`}
                                  className="ui-btn-soft flex-1 justify-center px-2 min-h-[36px] inline-flex items-center text-xs whitespace-nowrap"
                                >
                                  Detail
                                </Link>
                                {wo.status === "SELESAI" &&
                                (role === "ADMIN" || role === "KASIR") ? (
                                  <Link
                                    href={`/servis/${wo.id}#panel-kasir`}
                                    className="ui-btn-primary flex-1 justify-center px-2 min-h-[36px] inline-flex items-center text-xs whitespace-nowrap"
                                  >
                                    Bayar
                                  </Link>
                                ) : nextQuick &&
                                  (role === "ADMIN" || role === "KASIR") ? (
                                  <button
                                    type="button"
                                    disabled={busyId === wo.id}
                                    onClick={() => advanceQuick(wo, nextQuick)}
                                    className="ui-btn-primary flex-1 justify-center px-2 min-h-[36px] text-xs whitespace-nowrap"
                                  >
                                    {busyId === wo.id ? "..." : "Lanjut"}
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : (
        /* COMPACT TABLE VIEW + MOBILE CARDS */
        <>
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="h-36 ui-card animate-pulse" />
            ) : pagedItems.length === 0 ? (
              <div className="ui-card p-8 text-center space-y-2.5">
                <p className="text-sm font-semibold">
                  {statusFilter !== "ALL" || q || mineOnly
                    ? "Tidak ada servis yang cocok dengan filter"
                    : "Belum ada transaksi servis"}
                </p>
                <p className="text-xs ui-muted">
                  {statusFilter !== "ALL" || q || mineOnly
                    ? "Ubah kata kunci pencarian atau reset filter untuk melihat semua antrian."
                    : "Buat pencatatan servis baru untuk memulai antrian bengkel."}
                </p>
                <div className="pt-1 flex justify-center gap-2">
                  {statusFilter !== "ALL" || q || mineOnly ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter("ALL");
                        setQ("");
                        setMineOnly(false);
                        loadData("ALL", "", false);
                      }}
                      className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                    >
                      Reset Filter
                    </button>
                  ) : (role === "ADMIN" || role === "KASIR") ? (
                    <Link
                      href="/servis/baru"
                      className="ui-btn-primary px-4 min-h-[38px] inline-flex items-center text-xs"
                    >
                      + Servis Baru
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : (
              pagedItems.map((item) => {
                const meta = STATUS_SERVIS_META[item.status] || {
                  label: item.status,
                  badgeClass: "ui-tag st-ANTRIAN",
                };
                return (
                  <div key={item.id} className="ui-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="ui-plate">
                            {item.kendaraan.platNomor}
                          </span>
                          <span className="text-xs font-tech ui-muted">
                            {item.noInvoice}
                          </span>
                        </div>
                        <p className="text-sm font-semibold mt-1">
                          {item.kendaraan.merek.namaMerek}{" "}
                          {item.kendaraan.modelTipe}
                        </p>
                        <p className="text-xs ui-muted">
                          {item.pelanggan.namaPelanggan} ·{" "}
                          {formatTanggalWaktu(item.tanggalMasuk)}
                        </p>
                      </div>
                      <span className={`${meta.badgeClass} shrink-0`}>
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs ui-muted">
                      <span>
                        Mekanik:{" "}
                        <strong>
                          {item.mekanik?.namaMekanik || "Belum ditugaskan"}
                        </strong>
                      </span>
                      {role !== "MEKANIK" && (
                        <strong className="font-tech text-sm">
                          {formatRupiah(item.totalBiaya)}
                        </strong>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t ui-divider">
                      <Link
                        href={`/servis/${item.id}`}
                        className="ui-btn-primary min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        {role === "KASIR"
                          ? "Detail & Kasir"
                          : "Lihat Detail"}
                      </Link>
                      {(role === "ADMIN" || role === "KASIR") &&
                        (item.status === "SELESAI" ||
                          item.status === "DIBAYAR") && (
                          <Link
                            href={`/servis/${item.id}/invoice`}
                            aria-label={`Cetak nota ${item.noInvoice}`}
                            className="ui-btn-soft min-w-[42px] min-h-[42px] inline-flex items-center justify-center"
                          >
                            <Printer className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block ui-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead
                  className="text-xs ui-muted border-b ui-divider"
                  style={{ background: "var(--bg-soft)" }}
                >
                  <tr>
                    <th className="px-3 2xl:px-5 py-3 font-semibold">Kendaraan</th>
                    <th className="px-3 2xl:px-5 py-3 font-semibold">
                      No. Nota &amp; Pelanggan
                    </th>
                    <th className="hidden 2xl:table-cell px-5 py-3 font-semibold">Mekanik</th>
                    <th className="px-3 2xl:px-5 py-3 font-semibold">Status &amp; Progres</th>
                    <th className="px-3 2xl:px-5 py-3 font-semibold text-right">
                      Ringkasan
                    </th>
                    <th className="px-3 2xl:px-5 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y ui-divider">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center ui-muted"
                      >
                        Memuat daftar servis...
                      </td>
                    </tr>
                  ) : pagedItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center">
                        <div className="space-y-2.5 max-w-sm mx-auto">
                          <p className="text-sm font-semibold">
                            {statusFilter !== "ALL" || q || mineOnly
                              ? "Tidak ada servis yang cocok dengan filter"
                              : "Belum ada transaksi servis"}
                          </p>
                          <p className="text-xs ui-muted">
                            {statusFilter !== "ALL" || q || mineOnly
                              ? "Ubah kata kunci pencarian atau reset filter untuk melihat semua antrian."
                              : "Buat pencatatan servis baru untuk memulai antrian bengkel."}
                          </p>
                          <div className="pt-1 flex justify-center gap-2">
                            {statusFilter !== "ALL" || q || mineOnly ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setStatusFilter("ALL");
                                  setQ("");
                                  setMineOnly(false);
                                  loadData("ALL", "", false);
                                }}
                                className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                              >
                                Reset Filter
                              </button>
                            ) : (role === "ADMIN" || role === "KASIR") ? (
                              <Link
                                href="/servis/baru"
                                className="ui-btn-primary px-4 min-h-[38px] inline-flex items-center text-xs"
                              >
                                + Servis Baru
                              </Link>
                            ) : null}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    pagedItems.map((item) => {
                      const meta = STATUS_SERVIS_META[item.status] || {
                        label: item.status,
                        badgeClass: "ui-tag st-ANTRIAN",
                      };
                      return (
                        <tr key={item.id} className="ui-table-row">
                          <td className="px-3 2xl:px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="hidden 2xl:flex w-9 h-9 rounded-[10px] ui-soft items-center justify-center shrink-0">
                                <VehicleIcon jenis={item.kendaraan.jenisKendaraan} />
                              </div>
                              <div className="min-w-0">
                                <span className="ui-plate">
                                  {item.kendaraan.platNomor}
                                </span>
                                <span className="block text-xs ui-muted mt-1 max-w-[165px] 2xl:max-w-[210px] truncate">
                                  {item.kendaraan.merek.namaMerek}{" "}
                                  {item.kendaraan.modelTipe}
                                  {item.kilometerSaatServis ? (
                                    <span className="font-tech">
                                      {" "}
                                      · {formatAngka(item.kilometerSaatServis)} km
                                    </span>
                                  ) : null}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 2xl:px-5 py-3">
                            <Link
                              href={`/servis/${item.id}`}
                              className="font-bold font-tech text-xs hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                              style={{ color: "var(--accent)" }}
                            >
                              <Wrench className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {item.noInvoice}
                            </Link>
                            <p className="text-xs font-medium mt-0.5 max-w-[155px] 2xl:max-w-[190px] truncate">
                              {item.pelanggan.namaPelanggan}
                            </p>
                            <p className="text-[11px] ui-muted whitespace-nowrap">
                              {formatTanggalWaktu(item.tanggalMasuk)}
                            </p>
                            <p className="2xl:hidden text-[11px] ui-muted mt-0.5 max-w-[155px] truncate">
                              Mekanik:{" "}
                              {item.mekanik?.namaMekanik || "Belum ditugaskan"}
                            </p>
                          </td>
                          <td className="hidden 2xl:table-cell px-5 py-3 text-xs max-w-[140px] truncate">
                            {item.mekanik?.namaMekanik || (
                              <span className="ui-muted italic">
                                Belum ditugaskan
                              </span>
                            )}
                          </td>
                          <td className="px-3 2xl:px-5 py-3 min-w-[116px] 2xl:min-w-[145px] space-y-1.5">
                            <div className="flex flex-col 2xl:flex-row 2xl:items-center gap-1 2xl:gap-1.5">
                              <span className={`${meta.badgeClass} w-fit`}>
                                {meta.label}
                              </span>
                              {item.stokTerpotong && (
                                <span className="text-[11px] ui-muted font-medium whitespace-nowrap">
                                  Stok terpotong
                                </span>
                              )}
                            </div>
                            {item.status !== "BATAL" && (
                              <StepTrack status={item.status} />
                            )}
                          </td>
                          <td className="px-3 2xl:px-5 py-3 text-right whitespace-nowrap">
                            {role !== "MEKANIK" && (
                              <p className="font-bold font-tech text-xs 2xl:text-sm">
                                {formatRupiah(item.totalBiaya)}
                              </p>
                            )}
                            <p className="text-xs ui-muted">
                              {item._count.detailJasa} jasa ·{" "}
                              {item._count.detailSukuCadang} suku cadang
                            </p>
                          </td>
                          <td className="px-3 2xl:px-5 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/servis/${item.id}`}
                                className="ui-btn-soft min-h-[36px] inline-flex items-center gap-1 px-2.5 2xl:px-3 text-xs"
                              >
                                <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Detail
                              </Link>
                              {(role === "ADMIN" || role === "KASIR") &&
                                (item.status === "SELESAI" ||
                                  item.status === "DIBAYAR") && (
                                  <Link
                                    href={`/servis/${item.id}/invoice`}
                                    aria-label={`Cetak nota ${item.noInvoice}`}
                                    title="Cetak Nota / Struk"
                                    className="ui-btn-soft min-w-[36px] min-h-[36px] inline-flex items-center justify-center"
                                    style={{ color: "var(--accent)" }}
                                  >
                                    <Printer
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  </Link>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {items.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs ui-muted">
              <p>
                Menampilkan {(page - 1) * PAGE_SIZE + 1} s.d.{" "}
                {Math.min(page * PAGE_SIZE, items.length)} dari {items.length}{" "}
                servis
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="ui-btn-soft min-h-[38px] inline-flex items-center gap-1 px-3 text-xs"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  Sebelumnya
                </button>
                <span className="font-tech font-bold">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="ui-btn-soft min-h-[38px] inline-flex items-center gap-1 px-3 text-xs"
                >
                  Berikutnya
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ServisListPage() {
  return (
    <Suspense
      fallback={<p className="text-sm ui-muted">Memuat daftar servis...</p>}
    >
      <ServisListContent />
    </Suspense>
  );
}
