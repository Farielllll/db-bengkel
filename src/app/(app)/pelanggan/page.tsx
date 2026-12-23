"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  MessageCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Car,
  Wrench,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatTanggalWaktu,
  STATUS_SERVIS_META,
  CAKUPAN_KENDARAAN_LABELS,
} from "@/lib/format";

interface Pelanggan {
  id: number;
  kodePelanggan: string;
  namaPelanggan: string;
  noHp: string;
  email: string | null;
  alamat: string | null;
  catatan: string | null;
  _count: { kendaraan: number; transaksiServis: number };
}

interface PelangganDetail extends Pelanggan {
  kendaraan: Array<{
    id: number;
    platNomor: string;
    jenisKendaraan: string;
    modelTipe: string;
    tahun: number | null;
    merek: { namaMerek: string };
  }>;
  transaksiServis: Array<{
    id: number;
    noInvoice: string;
    tanggalMasuk: string;
    status: string;
    totalBiaya: string;
    keluhan: string;
    kendaraan: { platNomor: string; modelTipe: string };
    mekanik: { namaMekanik: string } | null;
  }>;
}

const PAGE_SIZE = 15;

export default function PelangganPage() {
  const { showToast } = useToast();
  const bengkelName =
    process.env.NEXT_PUBLIC_BENGKEL_NAME || "Bengkel Faye";
  const [items, setItems] = useState<Pelanggan[]>([]);
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Pelanggan | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Pelanggan | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal Detail Pelanggan (kendaraan + histori servis)
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<PelangganDetail | null>(null);

  const [form, setForm] = useState({
    namaPelanggan: "",
    noHp: "",
    email: "",
    alamat: "",
    catatan: "",
  });

  async function loadData(search = q) {
    setLoading(true);
    setListError(null);
    try {
      const url = search
        ? `/api/pelanggan?q=${encodeURIComponent(search)}`
        : "/api/pelanggan";
      const [meRes, res] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(url),
      ]);
      const [meJson, json] = await Promise.all([meRes.json(), res.json()]);
      if (!res.ok) throw new Error(json.error || "Gagal memuat data pelanggan");
      setRole(meJson.user?.role || "");
      setItems(json.data || []);
      setPage(1);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData("");
  }, []);

  const canManage = role === "ADMIN" || role === "KASIR";
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const pagedItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function openDetail(id: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/pelanggan/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat detail pelanggan");
      setDetailData(json.data);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memuat detail pelanggan",
        "error"
      );
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({ namaPelanggan: "", noHp: "", email: "", alamat: "", catatan: "" });
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(item: Pelanggan) {
    setEditing(item);
    setForm({
      namaPelanggan: item.namaPelanggan,
      noHp: item.noHp,
      email: item.email || "",
      alamat: item.alamat || "",
      catatan: item.catatan || "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const url = editing ? `/api/pelanggan/${editing.id}` : "/api/pelanggan";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pelanggan");
      setModalOpen(false);
      showToast(
        editing
          ? "Data pelanggan berhasil diperbarui."
          : "Pelanggan baru berhasil ditambahkan."
      );
      await loadData();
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
      const res = await fetch(`/api/pelanggan/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal menghapus pelanggan", "error");
        setListError(json.error || "Gagal menghapus pelanggan");
        return;
      }
      showToast(`Pelanggan "${deleteTarget.namaPelanggan}" dihapus.`);
      setDeleteTarget(null);
      await loadData();
    } catch {
      showToast("Gagal menghapus pelanggan", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="fluid-h1 font-bold">
            Data Pelanggan
          </h1>
          <p className="text-sm ui-muted">
            Kelola profil pemilik kendaraan mobil dan motor bengkel.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Pelanggan
          </button>
        )}
      </div>

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadData(q);
        }}
        className="ui-card p-4 flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <label htmlFor="search-pelanggan" className="sr-only">
            Cari pelanggan
          </label>
          <Search
            className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="search-pelanggan"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, kode, atau nomor HP..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 ui-input text-sm"
          />
          {q && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setQ("");
                loadData("");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg ui-btn-ghost ui-muted"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
        >
          Cari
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
            onClick={() => loadData()}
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
                <th className="px-3.5 xl:px-5 py-3.5 text-left font-semibold">
                  Kode &amp; Nama
                </th>
                <th className="px-3.5 xl:px-5 py-3.5 text-left font-semibold">Kontak</th>
                <th className="px-3.5 xl:px-5 py-3.5 text-left font-semibold">Alamat</th>
                <th className="px-3 xl:px-5 py-3.5 text-center font-semibold">
                  Unit
                </th>
                <th className="px-3 xl:px-5 py-3.5 text-center font-semibold">Servis</th>
                {canManage && (
                  <th className="px-3.5 xl:px-5 py-3.5 text-right font-semibold">Aksi</th>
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
                    Memuat data pelanggan...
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
                        {q
                          ? "Tidak ada pelanggan yang cocok"
                          : "Belum ada data pelanggan"}
                      </p>
                      <p className="text-xs ui-muted">
                        {q
                          ? `Tidak ditemukan hasil untuk "${q}". Periksa ejaan atau hapus pencarian.`
                          : "Mulai dengan menambahkan pelanggan pertama agar riwayat kendaraannya dapat dicatat."}
                      </p>
                      <div className="pt-1 flex justify-center gap-2">
                        {q ? (
                          <button
                            type="button"
                            onClick={() => {
                              setQ("");
                              loadData("");
                            }}
                            className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                          >
                            Reset Pencarian
                          </button>
                        ) : canManage ? (
                          <button
                            type="button"
                            onClick={openCreate}
                            className="ui-btn-primary px-4 min-h-[38px] text-xs"
                          >
                            + Tambah Pelanggan
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedItems.map((item) => {
                  const waUrl = buildWhatsAppUrl(
                    item.noHp,
                    `Halo ${item.namaPelanggan}, pesan dari ${bengkelName}.`
                  );
                  return (
                    <tr key={item.id} className="ui-table-row">
                      <td className="px-3.5 xl:px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => openDetail(item.id)}
                          className="text-left group"
                        >
                          <p className="font-bold ui-group-hover-accent group-hover:underline whitespace-nowrap">
                            {item.namaPelanggan}
                          </p>
                          <p className="text-xs font-tech ui-muted whitespace-nowrap">
                            {item.kodePelanggan}
                          </p>
                        </button>
                      </td>
                      <td className="px-3.5 xl:px-5 py-3.5 space-y-0.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="flex items-center gap-1.5 font-tech text-xs">
                            <Phone
                              className="w-3.5 h-3.5 ui-muted shrink-0"
                              aria-hidden="true"
                            />
                            {item.noHp}
                          </span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Hubungi ${item.namaPelanggan} via WhatsApp`}
                              title="Hubungi via WhatsApp"
                              className="p-1.5 rounded-lg ui-btn-soft ui-accent-text shrink-0"
                            >
                              <MessageCircle
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                        {item.email && (
                          <p className="flex items-center gap-1.5 text-xs ui-muted max-w-[175px] xl:max-w-[220px] truncate">
                            <Mail
                              className="w-3.5 h-3.5 ui-muted shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.email}</span>
                          </p>
                        )}
                      </td>
                      <td className="px-3.5 xl:px-5 py-3.5 max-w-[140px] xl:max-w-[240px]">
                        <p
                          title={item.alamat || undefined}
                          className="ui-muted truncate flex items-center gap-1.5"
                        >
                          <MapPin
                            className="w-3.5 h-3.5 ui-muted shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.alamat || "-"}</span>
                        </p>
                      </td>
                      <td className="px-3 xl:px-5 py-3.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDetail(item.id)}
                          title="Lihat kendaraan milik pelanggan ini"
                          className="ui-tag st-DIKERJAKAN font-tech hover:opacity-90"
                        >
                          {item._count.kendaraan}
                        </button>
                      </td>
                      <td className="px-3 xl:px-5 py-3.5 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDetail(item.id)}
                          title="Lihat riwayat servis pelanggan ini"
                          className="ui-tag st-ANTRIAN font-tech hover:opacity-90"
                        >
                          {item._count.transaksiServis}
                        </button>
                      </td>
                      {canManage && (
                        <td className="px-3.5 xl:px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              aria-label={`Edit pelanggan ${item.namaPelanggan}`}
                              title="Edit"
                              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Hapus pelanggan ${item.namaPelanggan}`}
                              title="Hapus"
                              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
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
            pelanggan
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

      {/* Modal Form */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Data Pelanggan" : "Tambah Pelanggan Baru"}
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
          <div>
            <label
              htmlFor="plg-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Lengkap *
            </label>
            <input
              id="plg-nama"
              required
              value={form.namaPelanggan}
              onChange={(e) =>
                setForm({ ...form, namaPelanggan: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="plg-hp"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. HP / WhatsApp *
              </label>
              <input
                id="plg-hp"
                required
                value={form.noHp}
                onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="plg-email"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Email
              </label>
              <input
                id="plg-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="plg-alamat"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Alamat
            </label>
            <textarea
              id="plg-alamat"
              rows={2}
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="w-full px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="plg-catatan"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Catatan
            </label>
            <input
              id="plg-catatan"
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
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
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail Pelanggan */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={
          detailData
            ? `Profil Pelanggan: ${detailData.namaPelanggan}`
            : "Detail Pelanggan"
        }
        maxWidthClass="max-w-2xl"
      >
        <div className="p-6 space-y-5">
          {detailLoading || !detailData ? (
            <p className="text-sm ui-muted">Memuat profil pelanggan...</p>
          ) : (
            <>
              <div className="p-4 rounded-xl ui-soft border ui-divider flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-tech ui-muted">
                    {detailData.kodePelanggan}
                  </p>
                  <p className="text-base font-bold">
                    {detailData.namaPelanggan}
                  </p>
                  <p className="text-xs ui-muted font-tech">
                    {detailData.noHp}
                    {detailData.email ? ` · ${detailData.email}` : ""}
                  </p>
                  {detailData.alamat && (
                    <p className="text-xs ui-muted">{detailData.alamat}</p>
                  )}
                </div>
                {(() => {
                  const wa = buildWhatsAppUrl(
                    detailData.noHp,
                    `Halo ${detailData.namaPelanggan}, pesan dari ${bengkelName}.`
                  );
                  return wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 ui-btn-soft ui-accent-text text-xs"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      WhatsApp
                    </a>
                  ) : null;
                })()}
              </div>

              {/* Kendaraan milik pelanggan */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold ui-muted flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5" aria-hidden="true" />
                  Kendaraan Terdaftar ({detailData.kendaraan.length})
                </h3>
                {detailData.kendaraan.length === 0 ? (
                  <p className="text-xs ui-muted">
                    Belum ada kendaraan terdaftar untuk pelanggan ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {detailData.kendaraan.map((k) => (
                      <Link
                        key={k.id}
                        href={`/kendaraan/${k.id}`}
                        onClick={() => setDetailOpen(false)}
                        className="p-3 ui-card ui-card-interactive"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="ui-plate">
                            {k.platNomor}
                          </span>
                          <span className="text-[11px] font-semibold ui-muted">
                            {CAKUPAN_KENDARAAN_LABELS[k.jenisKendaraan] ||
                              k.jenisKendaraan}
                          </span>
                        </div>
                        <p className="text-sm font-bold mt-1.5">
                          {k.merek.namaMerek} {k.modelTipe}
                        </p>
                        <p className="text-xs ui-muted">
                          Tahun {k.tahun || "-"}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Riwayat Servis Terakhir */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold ui-muted flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                  Riwayat Servis Terbaru ({detailData.transaksiServis.length})
                </h3>
                {detailData.transaksiServis.length === 0 ? (
                  <p className="text-xs ui-muted">
                    Belum ada riwayat servis tercatat.
                  </p>
                ) : (
                  <div className="divide-y ui-divider border ui-divider rounded-[14px] overflow-hidden">
                    {detailData.transaksiServis.slice(0, 8).map((tx) => {
                      const stMeta = STATUS_SERVIS_META[tx.status] || {
                        label: tx.status,
                        badgeClass: "ui-tag st-ANTRIAN",
                      };
                      return (
                        <Link
                          key={tx.id}
                          href={`/servis/${tx.id}`}
                          onClick={() => setDetailOpen(false)}
                          className="p-3.5 flex items-center justify-between gap-3 ui-table-row text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-tech font-bold ui-accent-text">
                              {tx.noInvoice} · {tx.kendaraan.platNomor}
                            </p>
                            <p className="ui-muted truncate mt-0.5">
                              {tx.keluhan}
                            </p>
                            <p className="ui-muted mt-0.5">
                              {formatTanggalWaktu(tx.tanggalMasuk)}
                            </p>
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <span className={`${stMeta.badgeClass} !text-[11px] !py-0.5 !px-2`}>
                              {stMeta.label}
                            </span>
                            {role !== "MEKANIK" && (
                              <p className="font-tech font-bold">
                                {formatRupiah(tx.totalBiaya)}
                              </p>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus Data Pelanggan?"
        description={`Pelanggan "${deleteTarget?.namaPelanggan}" akan dihapus permanen jika belum memiliki kendaraan atau histori servis.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  );
}
