"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  AlertTriangle,
  Pencil,
  Trash2,
  AlertCircle,
  PackagePlus,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";

interface SukuCadang {
  id: number;
  kategoriId: number;
  supplierId: number | null;
  kodeSku: string;
  namaSukuCadang: string;
  satuan: string;
  hargaBeli: string | null;
  hargaJual: string;
  stokSaatIni: number;
  stokMinimum: number;
  lokasiRak: string | null;
  aktif: boolean;
  kategori: { id: number; namaKategori: string };
  supplier: { id: number; namaSupplier: string } | null;
}

interface KategoriOpt {
  id: number;
  namaKategori: string;
}

interface SupplierOpt {
  id: number;
  namaSupplier: string;
}

const PAGE_SIZE = 20;

function SukuCadangContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const initialLowStock = searchParams.get("lowStock") === "true";

  const [items, setItems] = useState<SukuCadang[]>([]);
  const [kategoriList, setKategoriList] = useState<KategoriOpt[]>([]);
  const [supplierList, setSupplierList] = useState<SupplierOpt[]>([]);
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(initialLowStock);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SukuCadang | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SukuCadang | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    kategoriId: "",
    supplierId: "",
    kodeSku: "",
    namaSukuCadang: "",
    satuan: "PCS",
    hargaBeli: "0",
    hargaJual: "0",
    stokSaatIni: "0",
    alasanKoreksiStok: "",
    stokMinimum: "5",
    lokasiRak: "",
  });

  async function loadAll(search = q, low = lowStockOnly) {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (low) params.set("lowStock", "true");

      const [meRes, sRes, kRes, supRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/suku-cadang?${params.toString()}`),
        fetch("/api/kategori-sukucadang"),
        fetch("/api/supplier"),
      ]);
      const [meJson, sJson, kJson, supJson] = await Promise.all([
        meRes.json(),
        sRes.json(),
        kRes.json(),
        supRes.ok ? supRes.json() : Promise.resolve({ data: [] }),
      ]);
      if (!sRes.ok) throw new Error(sJson.error || "Gagal memuat suku cadang");
      setRole(meJson.user?.role || "");
      setItems(sJson.data || []);
      setKategoriList(kJson.data || []);
      setSupplierList(supJson.data || []);
      setPage(1);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll("", initialLowStock);
  }, [initialLowStock]);

  const canManage = role === "ADMIN" || role === "GUDANG";
  const isMekanik = role === "MEKANIK";
  const tableColSpan = canManage ? 6 : isMekanik ? 3 : 4;
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const pagedItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openCreate() {
    setEditing(null);
    setForm({
      kategoriId: kategoriList[0]?.id?.toString() || "",
      supplierId: "",
      kodeSku: "",
      namaSukuCadang: "",
      satuan: "PCS",
      hargaBeli: "0",
      hargaJual: "0",
      stokSaatIni: "0",
      alasanKoreksiStok: "",
      stokMinimum: "5",
      lokasiRak: "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(item: SukuCadang) {
    setEditing(item);
    setForm({
      kategoriId: String(item.kategoriId),
      supplierId: item.supplierId ? String(item.supplierId) : "",
      kodeSku: item.kodeSku,
      namaSukuCadang: item.namaSukuCadang,
      satuan: item.satuan,
      hargaBeli: String(Number(item.hargaBeli ?? 0)),
      hargaJual: String(Number(item.hargaJual)),
      stokSaatIni: String(item.stokSaatIni),
      alasanKoreksiStok: "",
      stokMinimum: String(item.stokMinimum),
      lokasiRak: item.lokasiRak || "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const nextStokNum = Number(form.stokSaatIni);
      const stockChanged = editing && nextStokNum !== editing.stokSaatIni;
      const payload = {
        kategoriId: Number(form.kategoriId),
        supplierId: form.supplierId ? Number(form.supplierId) : null,
        kodeSku: form.kodeSku || undefined,
        namaSukuCadang: form.namaSukuCadang,
        satuan: form.satuan,
        hargaBeli: Number(form.hargaBeli),
        hargaJual: Number(form.hargaJual),
        stokSaatIni: nextStokNum,
        ...(stockChanged && form.alasanKoreksiStok.trim()
          ? { alasanKoreksiStok: form.alasanKoreksiStok.trim() }
          : {}),
        stokMinimum: Number(form.stokMinimum),
        lokasiRak: form.lokasiRak || null,
      };
      const url = editing ? `/api/suku-cadang/${editing.id}` : "/api/suku-cadang";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan suku cadang");
      setModalOpen(false);
      showToast(
        editing
          ? stockChanged
            ? "Suku cadang & koreksi stok diperbarui (otomatis tercatat di Mutasi Stok)."
            : "Data suku cadang berhasil diperbarui."
          : "Suku cadang baru berhasil ditambahkan."
      );
      window.dispatchEvent(new Event("bf:stock-changed"));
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
      const res = await fetch(`/api/suku-cadang/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Gagal menghapus suku cadang", "error");
        setListError(json.error || "Gagal menghapus suku cadang");
        return;
      }
      showToast(`Suku cadang "${deleteTarget.namaSukuCadang}" dihapus.`);
      setDeleteTarget(null);
      window.dispatchEvent(new Event("bf:stock-changed"));
      await loadAll();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="fluid-h1 font-bold">
            Persediaan Suku Cadang
          </h1>
          <p className="text-sm ui-muted max-w-xl mt-0.5">
            {canManage
              ? "Katalog suku cadang bengkel, lokasi rak, harga beli dan jual, serta pemantauan stok minimum."
              : isMekanik
                ? "Cek ketersediaan stok dan lokasi rak suku cadang."
                : "Cek ketersediaan stok, lokasi rak, dan harga jual suku cadang."}
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            Tambah Suku Cadang
          </button>
        )}
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadAll(q, lowStockOnly);
        }}
        className="ui-card p-4 flex flex-wrap items-center gap-2"
      >
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <label htmlFor="search-part" className="sr-only">
            Cari suku cadang
          </label>
          <Search
            className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="search-part"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari kode SKU, nama suku cadang, atau rak..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 ui-input text-sm"
          />
          {q && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => {
                setQ("");
                loadAll("", lowStockOnly);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg ui-btn-ghost ui-muted"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="button"
          aria-pressed={lowStockOnly}
          onClick={() => {
            const next = !lowStockOnly;
            setLowStockOnly(next);
            loadAll(q, next);
          }}
          className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold transition-colors ${
            lowStockOnly ? "ui-chip-active" : "ui-btn-soft ui-warn-text"
          }`}
        >
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          Hanya Stok Menipis
        </button>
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
                <th className="px-3 2xl:px-5 py-3.5 text-left font-semibold">
                  SKU &amp; Nama
                </th>
                <th className="px-2.5 2xl:px-5 py-3.5 text-left font-semibold">
                  Kategori / Rak
                </th>
                {canManage && (
                  <th className="px-2.5 2xl:px-5 py-3.5 text-right font-semibold whitespace-nowrap">
                    Harga Beli
                  </th>
                )}
                {!isMekanik && (
                  <th className="px-2.5 2xl:px-5 py-3.5 text-right font-semibold whitespace-nowrap">
                    Harga Jual
                  </th>
                )}
                <th className="px-2.5 2xl:px-5 py-3.5 text-center font-semibold">Stok</th>
                {canManage && (
                  <th className="px-3 2xl:px-5 py-3.5 text-right font-semibold">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y ui-divider">
              {loading ? (
                <tr>
                  <td
                    colSpan={tableColSpan}
                    className="px-5 py-8 text-center ui-muted"
                  >
                    Memuat persediaan suku cadang...
                  </td>
                </tr>
              ) : pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={tableColSpan} className="px-5 py-10 text-center">
                    <div className="space-y-2.5 max-w-sm mx-auto">
                      <p className="text-sm font-semibold">
                        {lowStockOnly && !q
                          ? "Semua stok suku cadang aman"
                          : q || lowStockOnly
                            ? "Tidak ada suku cadang yang cocok"
                            : "Belum ada suku cadang terdaftar"}
                      </p>
                      <p className="text-xs ui-muted">
                        {lowStockOnly && !q
                          ? "Tidak ada SKU yang berada di bawah batas minimum saat ini."
                          : q || lowStockOnly
                            ? "Coba ubah kata kunci pencarian atau tampilkan semua suku cadang."
                            : "Tambahkan SKU suku cadang pertama untuk mulai melacak stok dan lokasi rak."}
                      </p>
                      <div className="pt-1 flex justify-center gap-2">
                        {q || lowStockOnly ? (
                          <button
                            type="button"
                            onClick={() => {
                              setQ("");
                              setLowStockOnly(false);
                              loadAll("", false);
                            }}
                            className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                          >
                            Tampilkan Semua
                          </button>
                        ) : canManage ? (
                          <button
                            type="button"
                            onClick={openCreate}
                            className="ui-btn-primary px-4 min-h-[38px] text-xs"
                          >
                            + Tambah Suku Cadang
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedItems.map((item) => {
                  const isLow = item.stokSaatIni <= item.stokMinimum;
                  return (
                    <tr key={item.id} className="ui-table-row">
                      <td className="px-3 2xl:px-5 py-3.5 max-w-[190px] 2xl:max-w-[280px]">
                        <p className="font-bold leading-snug">
                          {item.namaSukuCadang}
                        </p>
                        <p className="text-xs font-tech ui-muted truncate">
                          {item.kodeSku}
                          {item.supplier
                            ? ` · ${item.supplier.namaSupplier}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-2.5 2xl:px-5 py-3.5 whitespace-nowrap">
                        <span className="ui-tag st-ANTRIAN !text-[11px] !py-0.5 !px-2">
                          {item.kategori.namaKategori}
                        </span>
                        <p className="text-xs ui-muted mt-0.5">
                          Rak: <strong>{item.lokasiRak || "-"}</strong>
                        </p>
                      </td>
                      {canManage && (
                        <td className="px-2.5 2xl:px-5 py-3.5 text-right font-tech text-xs 2xl:text-sm ui-muted whitespace-nowrap">
                          {formatRupiah(item.hargaBeli)}
                        </td>
                      )}
                      {!isMekanik && (
                        <td className="px-2.5 2xl:px-5 py-3.5 text-right font-tech text-xs 2xl:text-sm font-bold whitespace-nowrap">
                          {formatRupiah(item.hargaJual)}
                        </td>
                      )}
                      <td className="px-2.5 2xl:px-5 py-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 ui-tag font-tech ${
                            isLow
                              ? "st-DANGER"
                              : "st-DIBAYAR"
                          }`}
                        >
                          {isLow && (
                            <AlertTriangle
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          )}
                          {item.stokSaatIni} {item.satuan}
                        </span>
                        <p className="text-xs ui-muted mt-0.5">
                          Min: {item.stokMinimum}
                        </p>
                      </td>
                      {canManage && (
                        <td className="px-3 2xl:px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-0.5 2xl:gap-1">
                            <Link
                              href={`/mutasi-stok?restockId=${item.id}`}
                              aria-label={`Restock ${item.namaSukuCadang}`}
                              title="Restock Cepat"
                              className="min-h-[36px] inline-flex items-center gap-1 px-2 2xl:px-2.5 py-1 ui-btn-soft ui-accent-text text-xs"
                            >
                              <PackagePlus
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="hidden 2xl:inline">Restock</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              aria-label={`Edit suku cadang ${item.namaSukuCadang}`}
                              title="Edit"
                              className="min-w-[34px] 2xl:min-w-[38px] min-h-[36px] 2xl:min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Hapus suku cadang ${item.namaSukuCadang}`}
                              title="Hapus"
                              className="min-w-[34px] 2xl:min-w-[38px] min-h-[36px] 2xl:min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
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
            {Math.min(page * PAGE_SIZE, items.length)} dari {items.length} SKU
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
        title={editing ? "Edit Suku Cadang" : "Tambah Suku Cadang Baru"}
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
                htmlFor="part-sku"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kode SKU (kosongkan untuk otomatis)
              </label>
              <input
                id="part-sku"
                disabled={!!editing}
                value={form.kodeSku}
                onChange={(e) =>
                  setForm({ ...form, kodeSku: e.target.value.toUpperCase() })
                }
                placeholder="OLI-MTR-001"
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech uppercase"
              />
            </div>
            <div>
              <label
                htmlFor="part-kat"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kategori *
              </label>
              <select
                id="part-kat"
                required
                value={form.kategoriId}
                onChange={(e) =>
                  setForm({ ...form, kategoriId: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="">-- Pilih Kategori --</option>
                {kategoriList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.namaKategori}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="part-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Suku Cadang *
            </label>
            <input
              id="part-nama"
              required
              value={form.namaSukuCadang}
              onChange={(e) =>
                setForm({ ...form, namaSukuCadang: e.target.value })
              }
              className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="part-sup"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Supplier Utama
              </label>
              <select
                id="part-sup"
                value={form.supplierId}
                onChange={(e) =>
                  setForm({ ...form, supplierId: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="">-- Opsional --</option>
                {supplierList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaSupplier}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="part-satuan"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Satuan *
              </label>
              <input
                id="part-satuan"
                required
                value={form.satuan}
                onChange={(e) =>
                  setForm({ ...form, satuan: e.target.value.toUpperCase() })
                }
                placeholder="PCS / BOTOL / SET"
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm uppercase"
              />
            </div>
            <div>
              <label
                htmlFor="part-rak"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Lokasi Rak
              </label>
              <input
                id="part-rak"
                value={form.lokasiRak}
                onChange={(e) =>
                  setForm({ ...form, lokasiRak: e.target.value })
                }
                placeholder="RAK-A1"
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="part-beli"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Harga Beli *
              </label>
              <input
                id="part-beli"
                type="number"
                min={0}
                required
                value={form.hargaBeli}
                onChange={(e) =>
                  setForm({ ...form, hargaBeli: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="part-jual"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Harga Jual *
              </label>
              <input
                id="part-jual"
                type="number"
                min={0}
                required
                value={form.hargaJual}
                onChange={(e) =>
                  setForm({ ...form, hargaJual: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="part-stok"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                {editing ? "Stok Saat Ini *" : "Stok Awal"}
              </label>
              <input
                id="part-stok"
                type="number"
                min={0}
                required={!!editing}
                value={form.stokSaatIni}
                onChange={(e) =>
                  setForm({ ...form, stokSaatIni: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="part-min"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Stok Minimum *
              </label>
              <input
                id="part-min"
                type="number"
                min={0}
                required
                value={form.stokMinimum}
                onChange={(e) =>
                  setForm({ ...form, stokMinimum: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>

          {editing && Number(form.stokSaatIni) !== editing.stokSaatIni && (
            <div className="ui-soft p-3.5 space-y-2">
              <p className="text-xs font-semibold">
                Koreksi stok: <span className="font-tech">{editing.stokSaatIni} → {Number(form.stokSaatIni || 0)} {editing.satuan}</span>
              </p>
              <div>
                <label
                  htmlFor="part-koreksi-alasan"
                  className="block text-xs ui-muted mb-1"
                >
                  Alasan koreksi (opsional, otomatis tercatat sebagai Stok Opname di Mutasi Stok)
                </label>
                <input
                  id="part-koreksi-alasan"
                  type="text"
                  value={form.alasanKoreksiStok}
                  onChange={(e) =>
                    setForm({ ...form, alasanKoreksiStok: e.target.value })
                  }
                  placeholder="Contoh: Salah input jumlah awal / hasil cek rak fisik"
                  className="w-full min-h-[40px] px-3 py-1.5 ui-input text-xs"
                />
              </div>
            </div>
          )}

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

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus Suku Cadang?"
        description={`Suku cadang "${deleteTarget?.namaSukuCadang}" akan dihapus permanen jika belum pernah dipakai pada transaksi servis atau mutasi stok.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  );
}

export default function SukuCadangPage() {
  return (
    <Suspense
      fallback={<p className="text-sm ui-muted">Memuat suku cadang...</p>}
    >
      <SukuCadangContent />
    </Suspense>
  );
}
