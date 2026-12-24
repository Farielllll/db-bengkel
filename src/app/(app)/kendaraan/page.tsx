"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  History,
  Pencil,
  Trash2,
  Gauge,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatAngka, CAKUPAN_KENDARAAN_LABELS } from "@/lib/format";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SearchableSelect } from "@/components/SearchableSelect";
import { useToast } from "@/components/ToastProvider";

interface Kendaraan {
  id: number;
  pelangganId: number;
  merekId: number;
  platNomor: string;
  jenisKendaraan: "MOBIL" | "MOTOR";
  modelTipe: string;
  tahun: number | null;
  warna: string | null;
  noRangka: string | null;
  noMesin: string | null;
  kilometerTerakhir: number;
  pelanggan: { id: number; namaPelanggan: string; noHp?: string | null };
  merek: { id: number; namaMerek: string };
  _count: { transaksiServis: number };
}

interface PelangganOpt {
  id: number;
  namaPelanggan: string;
  noHp: string;
}

interface MerekOpt {
  id: number;
  namaMerek: string;
  jenis: string;
}

const PAGE_SIZE = 15;

export default function KendaraanPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Kendaraan[]>([]);
  const [role, setRole] = useState("");
  const [pelangganList, setPelangganList] = useState<PelangganOpt[]>([]);
  const [merekList, setMerekList] = useState<MerekOpt[]>([]);
  const [q, setQ] = useState("");
  const [jenisFilter, setJenisFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Kendaraan | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Kendaraan | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    pelangganId: "",
    merekId: "",
    platNomor: "",
    jenisKendaraan: "MOBIL" as "MOBIL" | "MOTOR",
    modelTipe: "",
    tahun: "",
    warna: "",
    noRangka: "",
    noMesin: "",
    kilometerTerakhir: "0",
  });

  async function loadAll(search = q, jenis = jenisFilter) {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (jenis !== "ALL") params.set("jenis", jenis);

      const meRes = await fetch("/api/auth/me");
      const meJson = await meRes.json();
      const userRole = meJson.user?.role || "";
      const canManageUsers = userRole === "ADMIN" || userRole === "KASIR";

      const [kRes, pRes, mRes] = await Promise.all([
        fetch(`/api/kendaraan?${params.toString()}`),
        canManageUsers ? fetch("/api/pelanggan") : Promise.resolve(null),
        fetch("/api/merek-kendaraan"),
      ]);
      const [kJson, pJson, mJson] = await Promise.all([
        kRes.json(),
        pRes && pRes.ok ? pRes.json() : Promise.resolve({ data: [] }),
        mRes.json(),
      ]);
      if (!kRes.ok) throw new Error(kJson.error || "Gagal memuat data kendaraan");
      setRole(userRole);
      setItems(kJson.data || []);
      setPelangganList(pJson.data || []);
      setMerekList(mJson.data || []);
      setPage(1);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll("", "ALL");
  }, []);

  const canManage = role === "ADMIN" || role === "KASIR";
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const pagedItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openCreate() {
    setEditing(null);
    setForm({
      pelangganId: pelangganList[0]?.id?.toString() || "",
      merekId: merekList[0]?.id?.toString() || "",
      platNomor: "",
      jenisKendaraan: "MOBIL",
      modelTipe: "",
      tahun: String(new Date().getFullYear()),
      warna: "",
      noRangka: "",
      noMesin: "",
      kilometerTerakhir: "0",
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(item: Kendaraan) {
    setEditing(item);
    setForm({
      pelangganId: String(item.pelangganId),
      merekId: String(item.merekId),
      platNomor: item.platNomor,
      jenisKendaraan: item.jenisKendaraan,
      modelTipe: item.modelTipe,
      tahun: item.tahun ? String(item.tahun) : "",
      warna: item.warna || "",
      noRangka: item.noRangka || "",
      noMesin: item.noMesin || "",
      kilometerTerakhir: String(item.kilometerTerakhir),
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.pelangganId || !form.merekId) {
      setFormError("Pemilik dan merek kendaraan wajib dipilih.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        ...form,
        pelangganId: Number(form.pelangganId),
        merekId: Number(form.merekId),
        tahun: form.tahun ? Number(form.tahun) : null,
        kilometerTerakhir: Number(form.kilometerTerakhir || 0),
      };
      const url = editing ? `/api/kendaraan/${editing.id}` : "/api/kendaraan";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan kendaraan");
      setModalOpen(false);
      showToast(
        editing
          ? "Data kendaraan berhasil diperbarui."
          : "Kendaraan baru berhasil ditambahkan."
      );
      await loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/kendaraan/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal menghapus kendaraan", "error");
        setListError(json.error || "Gagal menghapus kendaraan");
        return;
      }
      showToast(`Kendaraan ${deleteTarget.platNomor} dihapus.`);
      setDeleteTarget(null);
      await loadAll();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="fluid-h1 font-bold">
            Data Kendaraan
          </h1>
          <p className="text-sm ui-muted">
            Kelola mobil dan motor pelanggan beserta riwayat servis dan catatan kilometer.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Kendaraan
          </button>
        )}
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadAll(q, jenisFilter);
        }}
        className="ui-card p-4 flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <label htmlFor="search-kendaraan" className="sr-only">
            Cari kendaraan
          </label>
          <Search
            className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="search-kendaraan"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari plat nomor, model, merek, pemilik..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 ui-input text-sm"
          />
          {q && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setQ("");
                loadAll("", jenisFilter);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg ui-btn-ghost ui-muted"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <select
          aria-label="Filter jenis kendaraan"
          value={jenisFilter}
          onChange={(e) => {
            setJenisFilter(e.target.value);
            loadAll(q, e.target.value);
          }}
          className="min-h-[44px] px-3.5 py-2 ui-input text-sm font-medium"
        >
          <option value="ALL">Semua Jenis</option>
          <option value="MOBIL">Mobil</option>
          <option value="MOTOR">Motor</option>
        </select>
        <button
          type="submit"
          className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
        >
          Filter
        </button>
      </form>

      {listError && (
        <div
          role="alert"
          className="p-4 rounded-[14px] st-DANGER text-sm flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {listError}
          </span>
          <button
            type="button"
            onClick={() => loadAll()}
            className="px-3 py-1.5 ui-btn-danger text-xs"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* Table */}
      <div className="ui-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="ui-thead text-xs">
              <tr>
                <th className="px-5 py-3.5 text-left font-semibold">
                  Plat Nomor
                </th>
                <th className="px-5 py-3.5 text-left font-semibold">
                  Kendaraan
                </th>
                <th className="px-5 py-3.5 text-left font-semibold">Pemilik</th>
                <th className="px-5 py-3.5 text-right font-semibold">
                  KM Terakhir
                </th>
                <th className="px-5 py-3.5 text-center font-semibold">
                  Riwayat
                </th>
                {canManage && (
                  <th className="px-5 py-3.5 text-right font-semibold">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y ui-divider">
              {loading ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="px-5 py-8 text-center ui-muted"
                  >
                    Memuat data kendaraan...
                  </td>
                </tr>
              ) : pagedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="px-5 py-10 text-center"
                  >
                    <div className="space-y-2.5 max-w-sm mx-auto">
                      <p className="text-sm font-semibold">
                        {q || jenisFilter !== "ALL"
                          ? "Tidak ada kendaraan yang cocok"
                          : "Belum ada kendaraan terdaftar"}
                      </p>
                      <p className="text-xs ui-muted">
                        {q || jenisFilter !== "ALL"
                          ? "Coba ubah kata kunci pencarian atau reset filter jenis kendaraan."
                          : "Tambahkan data kendaraan pelanggan agar riwayat servis dan kilometer tercatat rapi."}
                      </p>
                      <div className="pt-1 flex justify-center gap-2">
                        {(q || jenisFilter !== "ALL") ? (
                          <button
                            type="button"
                            onClick={() => {
                              setQ("");
                              setJenisFilter("ALL");
                              loadAll("", "ALL");
                            }}
                            className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                          >
                            Reset Filter
                          </button>
                        ) : canManage ? (
                          <button
                            type="button"
                            onClick={openCreate}
                            className="ui-btn-primary px-4 min-h-[38px] text-xs"
                          >
                            + Tambah Kendaraan
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedItems.map((item) => (
                  <tr key={item.id} className="ui-table-row">
                    <td className="px-5 py-3.5">
                      <span className="inline-flex ui-plate tracking-wide">
                        {item.platNomor}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`ui-tag !text-[11px] !py-0.5 !px-2 ${
                            item.jenisKendaraan === "MOBIL"
                              ? "st-DIKERJAKAN"
                              : "st-DIPERIKSA"
                          }`}
                        >
                          {CAKUPAN_KENDARAAN_LABELS[item.jenisKendaraan] ||
                            item.jenisKendaraan}
                        </span>
                        <span className="font-bold">
                          {item.merek.namaMerek} {item.modelTipe}
                        </span>
                      </div>
                      <p className="text-xs ui-muted mt-0.5">
                        Tahun {item.tahun || "-"} · Warna {item.warna || "-"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold">
                        {item.pelanggan.namaPelanggan}
                      </p>
                      {role !== "MEKANIK" && item.pelanggan.noHp && (
                        <p className="text-xs font-tech ui-muted">
                          {item.pelanggan.noHp}
                        </p>
                      )}
                    </td>
                    <td className="px-3.5 2xl:px-5 py-3.5 text-right font-tech whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Gauge
                          className="w-3.5 h-3.5 ui-muted shrink-0"
                          aria-hidden="true"
                        />
                        {formatAngka(item.kilometerTerakhir)} km
                      </span>
                    </td>
                    <td className="px-3.5 2xl:px-5 py-3.5 text-center whitespace-nowrap">
                      <Link
                        href={`/kendaraan/${item.id}`}
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 ui-btn-soft ui-accent-text text-xs whitespace-nowrap"
                      >
                        <History className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {item._count.transaksiServis} Servis
                      </Link>
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Edit kendaraan ${item.platNomor}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Hapus kendaraan ${item.platNomor}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {items.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs ui-muted">
          <p>
            Menampilkan {(page - 1) * PAGE_SIZE + 1} s.d.{" "}
            {Math.min(page * PAGE_SIZE, items.length)} dari {items.length}{" "}
            kendaraan
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 ui-btn-soft"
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
              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 ui-btn-soft"
            >
              Berikutnya
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Data Kendaraan" : "Tambah Kendaraan Baru"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-[11px] st-DANGER text-xs"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="knd-pemilik"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Pemilik (Pelanggan) *
              </label>
              <SearchableSelect
                id="knd-pemilik"
                value={form.pelangganId}
                onChange={(val) => setForm({ ...form, pelangganId: val })}
                placeholder="Pilih pelanggan..."
                searchPlaceholder="Cari nama atau no. HP..."
                options={pelangganList.map((p) => ({
                  value: String(p.id),
                  label: p.namaPelanggan,
                  sublabel: p.noHp,
                }))}
              />
            </div>
            <div>
              <label
                htmlFor="knd-jenis"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Jenis Kendaraan *
              </label>
              <select
                id="knd-jenis"
                value={form.jenisKendaraan}
                onChange={(e) =>
                  setForm({
                    ...form,
                    jenisKendaraan: e.target.value as "MOBIL" | "MOTOR",
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="MOBIL">Mobil</option>
                <option value="MOTOR">Motor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="knd-plat"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Plat Nomor *
              </label>
              <input
                id="knd-plat"
                required
                placeholder="B 1234 XYZ"
                value={form.platNomor}
                onChange={(e) =>
                  setForm({ ...form, platNomor: e.target.value.toUpperCase() })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech uppercase"
              />
            </div>
            <div>
              <label
                htmlFor="knd-merek"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Merek *
              </label>
              <select
                id="knd-merek"
                required
                value={form.merekId}
                onChange={(e) => setForm({ ...form, merekId: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="">-- Pilih Merek --</option>
                {merekList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.namaMerek}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="knd-model"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Model / Tipe *
              </label>
              <input
                id="knd-model"
                required
                placeholder="Avanza / Vario 160"
                value={form.modelTipe}
                onChange={(e) =>
                  setForm({ ...form, modelTipe: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="knd-tahun"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Tahun
              </label>
              <input
                id="knd-tahun"
                type="number"
                value={form.tahun}
                onChange={(e) => setForm({ ...form, tahun: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="knd-warna"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Warna
              </label>
              <input
                id="knd-warna"
                value={form.warna}
                onChange={(e) => setForm({ ...form, warna: e.target.value })}
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="knd-km"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kilometer Terakhir
              </label>
              <input
                id="knd-km"
                type="number"
                min={0}
                value={form.kilometerTerakhir}
                onChange={(e) =>
                  setForm({ ...form, kilometerTerakhir: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="knd-rangka"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. Rangka (Opsional)
              </label>
              <input
                id="knd-rangka"
                value={form.noRangka}
                onChange={(e) =>
                  setForm({ ...form, noRangka: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="knd-mesin"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. Mesin (Opsional)
              </label>
              <input
                id="knd-mesin"
                value={form.noMesin}
                onChange={(e) =>
                  setForm({ ...form, noMesin: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {saving ? "Menyimpan..." : "Simpan Kendaraan"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus Data Kendaraan?"
        description={`Kendaraan ${deleteTarget?.platNomor} akan dihapus permanen jika belum memiliki riwayat servis.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  );
}
