"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Phone,
  Mail,
  AlertCircle,
  MessageCircle,
  Search,
  X,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";
import { buildWhatsAppUrl } from "@/lib/format";

interface Supplier {
  id: number;
  kodeSupplier: string;
  namaSupplier: string;
  kontakPerson: string | null;
  noHp: string;
  email: string | null;
  alamat: string | null;
  _count: { sukuCadang: number; mutasiStok: number };
}

export default function SupplierPage() {
  const { showToast } = useToast();
  const bengkelName =
    process.env.NEXT_PUBLIC_BENGKEL_NAME || "Bengkel Faye";
  const [items, setItems] = useState<Supplier[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    namaSupplier: "",
    kontakPerson: "",
    noHp: "",
    email: "",
    alamat: "",
  });

  async function loadData() {
    setLoading(true);
    setListError(null);
    try {
      const res = await fetch("/api/supplier");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat data supplier");
      setItems(json.data || []);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({
      namaSupplier: "",
      kontakPerson: "",
      noHp: "",
      email: "",
      alamat: "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(item: Supplier) {
    setEditing(item);
    setForm({
      namaSupplier: item.namaSupplier,
      kontakPerson: item.kontakPerson || "",
      noHp: item.noHp,
      email: item.email || "",
      alamat: item.alamat || "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const url = editing ? `/api/supplier/${editing.id}` : "/api/supplier";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan supplier");
      setModalOpen(false);
      showToast(
        editing
          ? "Data supplier berhasil diperbarui."
          : "Supplier baru berhasil ditambahkan."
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
      const res = await fetch(`/api/supplier/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setListError(json.error || "Gagal menghapus supplier");
        showToast(json.error || "Gagal menghapus supplier", "error");
        return;
      }
      showToast(`Supplier "${deleteTarget.namaSupplier}" dihapus.`);
      setDeleteTarget(null);
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  const filteredItems = items.filter((item) => {
    const query = q.trim().toLowerCase();
    if (!query) return true;
    const hay = `${item.namaSupplier} ${item.kodeSupplier} ${item.kontakPerson || ""} ${item.noHp} ${item.alamat || ""}`.toLowerCase();
    return hay.includes(query);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="fluid-h1 font-bold">
            Data Supplier
          </h1>
          <p className="text-sm ui-muted">
            Master pemasok suku cadang dan pelumas untuk kebutuhan restok gudang.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Tambah Supplier
        </button>
      </div>

      {/* Quick Search */}
      <div className="ui-card p-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <label htmlFor="search-supplier" className="sr-only">
            Cari supplier
          </label>
          <Search
            className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="search-supplier"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama supplier, kode, PIC, atau nomor HP..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 ui-input text-sm"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg ui-muted hover:opacity-80"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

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
            onClick={loadData}
            className="px-3 py-1.5 ui-btn-danger text-xs"
          >
            Muat Ulang
          </button>
        </div>
      )}

      <div className="ui-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="ui-thead text-xs">
              <tr>
                <th className="px-5 py-3.5 text-left font-semibold">
                  Supplier
                </th>
                <th className="px-5 py-3.5 text-left font-semibold">Kontak</th>
                <th className="px-5 py-3.5 text-left font-semibold">Alamat</th>
                <th className="px-5 py-3.5 text-center font-semibold">SKU</th>
                <th className="px-5 py-3.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y ui-divider">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-5 space-y-2.5">
                    <div className="h-10 ui-soft animate-pulse" />
                    <div className="h-10 ui-soft animate-pulse" />
                    <div className="h-10 ui-soft animate-pulse" />
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center">
                    <div className="space-y-2.5 max-w-sm mx-auto">
                      <p className="text-sm font-semibold">
                        {q
                          ? "Tidak ada supplier yang cocok"
                          : "Belum ada supplier terdaftar"}
                      </p>
                      <p className="text-xs ui-muted">
                        {q
                          ? `Tidak ditemukan supplier untuk "${q}". Periksa ejaan atau hapus pencarian.`
                          : "Tambahkan pemasok suku cadang pertama untuk memudahkan pencatatan restok."}
                      </p>
                      <div className="pt-1 flex justify-center gap-2">
                        {q ? (
                          <button
                            type="button"
                            onClick={() => setQ("")}
                            className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                          >
                            Reset Pencarian
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={openCreate}
                            className="ui-btn-primary px-4 min-h-[38px] text-xs"
                          >
                            + Tambah Supplier
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const waUrl = buildWhatsAppUrl(
                    item.noHp,
                    `Halo ${item.kontakPerson || item.namaSupplier}, kami dari ${bengkelName} ingin menanyakan stok suku cadang.`
                  );
                  return (
                    <tr key={item.id} className="ui-table-row">
                      <td className="px-5 py-3.5">
                        <p className="font-bold">
                          {item.namaSupplier}
                        </p>
                        <p className="text-xs font-tech ui-muted">
                          {item.kodeSupplier}
                          {item.kontakPerson
                            ? ` · PIC: ${item.kontakPerson}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1.5 font-tech text-xs">
                            <Phone
                              className="w-3.5 h-3.5 ui-muted"
                              aria-hidden="true"
                            />
                            {item.noHp}
                          </span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Hubungi ${item.namaSupplier} via WhatsApp`}
                              title="Hubungi via WhatsApp"
                              className="p-1.5 rounded-lg ui-btn-soft ui-accent-text"
                            >
                              <MessageCircle
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                        {item.email && (
                          <p className="flex items-center gap-1.5 text-xs ui-muted">
                            <Mail
                              className="w-3.5 h-3.5 ui-muted"
                              aria-hidden="true"
                            />
                            {item.email}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 ui-muted max-w-xs truncate">
                        {item.alamat || "-"}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="ui-tag st-DIKERJAKAN font-tech">
                          {item._count.sukuCadang}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Edit supplier ${item.namaSupplier}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Hapus supplier ${item.namaSupplier}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Supplier" : "Tambah Supplier Baru"}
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
              htmlFor="sup-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Perusahaan / Supplier *
            </label>
            <input
              id="sup-nama"
              required
              value={form.namaSupplier}
              onChange={(e) =>
                setForm({ ...form, namaSupplier: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sup-pic"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kontak Person (PIC)
              </label>
              <input
                id="sup-pic"
                value={form.kontakPerson}
                onChange={(e) =>
                  setForm({ ...form, kontakPerson: e.target.value })
                }
                className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="sup-hp"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. Telepon / HP *
              </label>
              <input
                id="sup-hp"
                required
                value={form.noHp}
                onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="sup-email"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Email
            </label>
            <input
              id="sup-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="sup-alamat"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Alamat
            </label>
            <textarea
              id="sup-alamat"
              rows={2}
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="w-full px-3.5 py-2 ui-input text-sm"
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

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus Supplier?"
        description={`Supplier "${deleteTarget?.namaSupplier}" akan dihapus permanen. Suku cadang terkait akan dilepaskan dari supplier ini.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  );
}
