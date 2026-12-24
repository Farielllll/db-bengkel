"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, AlertCircle } from "lucide-react";
import { formatRupiah, CAKUPAN_KENDARAAN_LABELS } from "@/lib/format";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";

type TabKey = "jasa" | "katJasa" | "merek" | "katPart";

interface MerekItem {
  id: number;
  namaMerek: string;
  jenis: string;
  _count: { kendaraan: number };
}
interface KatJasaItem {
  id: number;
  namaKategori: string;
  deskripsi: string | null;
  _count: { jasaServis: number };
}
interface JasaItem {
  id: number;
  kategoriJasaId: number;
  kodeJasa: string;
  namaJasa: string;
  jenisKendaraan: string;
  hargaJasa: string;
  estimasiMenit: number;
  aktif: boolean;
  kategoriJasa: { namaKategori: string };
}
interface KatPartItem {
  id: number;
  namaKategori: string;
  deskripsi: string | null;
  _count: { sukuCadang: number };
}

export default function MasterDataPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<TabKey>("jasa");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [merekList, setMerekList] = useState<MerekItem[]>([]);
  const [katJasaList, setKatJasaList] = useState<KatJasaItem[]>([]);
  const [jasaList, setJasaList] = useState<JasaItem[]>([]);
  const [katPartList, setKatPartList] = useState<KatPartItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [newMerek, setNewMerek] = useState({ namaMerek: "", jenis: "KEDUANYA" });
  const [newKatJasa, setNewKatJasa] = useState({
    namaKategori: "",
    deskripsi: "",
  });
  const [newKatPart, setNewKatPart] = useState({
    namaKategori: "",
    deskripsi: "",
  });
  const [newJasa, setNewJasa] = useState({
    kategoriJasaId: "",
    namaJasa: "",
    jenisKendaraan: "KEDUANYA",
    hargaJasa: "50000",
    estimasiMenit: "30",
  });

  // Edit modals
  const [editJasa, setEditJasa] = useState<JasaItem | null>(null);
  const [editJasaForm, setEditJasaForm] = useState({
    kategoriJasaId: "",
    namaJasa: "",
    jenisKendaraan: "KEDUANYA",
    hargaJasa: "0",
    estimasiMenit: "30",
    aktif: true,
  });

  const [editKat, setEditKat] = useState<{
    type: "katJasa" | "katPart";
    id: number;
    namaKategori: string;
    deskripsi: string;
  } | null>(null);

  const [editMerek, setEditMerek] = useState<MerekItem | null>(null);
  const [editMerekForm, setEditMerekForm] = useState({
    namaMerek: "",
    jenis: "KEDUANYA",
  });

  const [savingEdit, setSavingEdit] = useState(false);

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = useState<{
    url: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [meRes, mRes, kjRes, jRes, kpRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/merek-kendaraan"),
        fetch("/api/kategori-jasa"),
        fetch("/api/jasa-servis"),
        fetch("/api/kategori-sukucadang"),
      ]);
      const [meJson, mJson, kjJson, jJson, kpJson] = await Promise.all([
        meRes.json(),
        mRes.json(),
        kjRes.json(),
        jRes.json(),
        kpRes.json(),
      ]);
      const userRole = meJson.user?.role || "";
      setRole(userRole);
      if (userRole === "GUDANG") {
        setTab("katPart");
      } else if (userRole === "KASIR" && tab === "katPart") {
        setTab("jasa");
      }
      setMerekList(mJson.data || []);
      setKatJasaList(kjJson.data || []);
      setJasaList(jJson.data || []);
      setKatPartList(kpJson.data || []);
      if (kjJson.data?.[0] && !newJasa.kategoriJasaId) {
        setNewJasa((prev) => ({
          ...prev,
          kategoriJasaId: String(kjJson.data[0].id),
        }));
      }
    } catch {
      setError("Gagal memuat data katalog dan tarif.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const isAdmin = role === "ADMIN";
  const isGudang = role === "GUDANG";
  const isKasir = role === "KASIR";
  const canManageKatPart = role === "ADMIN" || role === "GUDANG";

  const visibleTabs: Array<{ key: TabKey; label: string }> = [
    ...(!isGudang
      ? [
          { key: "jasa" as const, label: `Katalog Jasa (${jasaList.length})` },
          {
            key: "katJasa" as const,
            label: `Kategori Jasa (${katJasaList.length})`,
          },
          {
            key: "merek" as const,
            label: `Merek Kendaraan (${merekList.length})`,
          },
        ]
      : []),
    ...(!isKasir
      ? [
          {
            key: "katPart" as const,
            label: `Kategori Suku Cadang (${katPartList.length})`,
          },
        ]
      : []),
  ];

  async function postJson(
    url: string,
    payload: unknown,
    successMsg: string,
    onSuccess: () => void
  ) {
    setError(null);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menambah data");
      showToast(json.error || "Gagal menambah data", "error");
      return;
    }
    showToast(successMsg);
    onSuccess();
    await loadAll();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(deleteTarget.url, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menghapus data");
        showToast(json.error || "Gagal menghapus data", "error");
        return;
      }
      showToast(`"${deleteTarget.label}" berhasil dihapus.`);
      setDeleteTarget(null);
      await loadAll();
    } finally {
      setDeleting(false);
    }
  }

  async function saveEditJasa(e: React.FormEvent) {
    e.preventDefault();
    if (!editJasa) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/jasa-servis/${editJasa.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kategoriJasaId: Number(editJasaForm.kategoriJasaId),
          namaJasa: editJasaForm.namaJasa,
          jenisKendaraan: editJasaForm.jenisKendaraan,
          hargaJasa: Number(editJasaForm.hargaJasa),
          estimasiMenit: Number(editJasaForm.estimasiMenit),
          aktif: editJasaForm.aktif,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengubah jasa");
      showToast("Katalog jasa berhasil diperbarui.");
      setEditJasa(null);
      await loadAll();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengubah jasa",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function saveEditKat(e: React.FormEvent) {
    e.preventDefault();
    if (!editKat) return;
    setSavingEdit(true);
    try {
      const url =
        editKat.type === "katJasa"
          ? `/api/kategori-jasa/${editKat.id}`
          : `/api/kategori-sukucadang/${editKat.id}`;
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaKategori: editKat.namaKategori,
          deskripsi: editKat.deskripsi || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengubah kategori");
      showToast("Kategori berhasil diperbarui.");
      setEditKat(null);
      await loadAll();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengubah kategori",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function saveEditMerek(e: React.FormEvent) {
    e.preventDefault();
    if (!editMerek) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/merek-kendaraan/${editMerek.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editMerekForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengubah merek");
      showToast("Merek kendaraan berhasil diperbarui.");
      setEditMerek(null);
      await loadAll();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengubah merek",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        {loading && !role ? (
          <div className="space-y-2">
            <div className="h-8 w-52 ui-soft animate-pulse" />
            <div className="h-4 w-80 ui-soft animate-pulse" />
          </div>
        ) : (
          <>
            <h1 className="fluid-h1 font-bold">
              {isGudang ? "Kategori Suku Cadang" : "Katalog & Tarif"}
            </h1>
            <p className="text-sm ui-muted">
              {isGudang
                ? "Kelola kategori suku cadang untuk pengelompokan persediaan gudang."
                : isKasir
                  ? "Lihat daftar jasa servis, tarif standar, kategori, dan merek kendaraan."
                  : "Kelola katalog jasa servis, tarif standar, kategori, dan merek kendaraan."}
            </p>
          </>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[14px] st-DANGER text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={loadAll}
            className="min-h-[36px] px-3 py-1 ui-btn-soft text-xs font-semibold"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Tabs */}
      {!loading && visibleTabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Kategori katalog dan tarif"
          className="flex flex-wrap gap-2 border-b ui-divider pb-3"
        >
          {visibleTabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`min-h-[42px] px-4 py-2 text-sm font-semibold transition-colors ${
                tab === t.key ? "ui-chip-active" : "ui-btn-soft"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat katalog dan tarif"
          className="space-y-4"
        >
          <div className="h-24 ui-card animate-pulse" />
          <div className="h-64 ui-card animate-pulse" />
        </div>
      ) : (
        <>
          {/* Tab 1: Jasa Servis */}
          {tab === "jasa" && (
            <div className="space-y-4">
              {isAdmin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    postJson(
                      "/api/jasa-servis",
                      {
                        ...newJasa,
                        kategoriJasaId: Number(newJasa.kategoriJasaId),
                        hargaJasa: Number(newJasa.hargaJasa),
                        estimasiMenit: Number(newJasa.estimasiMenit),
                      },
                      "Jasa servis baru berhasil ditambahkan.",
                      () =>
                        setNewJasa((p) => ({
                          ...p,
                          namaJasa: "",
                          hargaJasa: "50000",
                          estimasiMenit: "30",
                        }))
                    );
                  }}
                  className="ui-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-3 items-end"
                >
                  <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
                    <label
                      htmlFor="m-jasa-nama"
                      className="block text-xs font-semibold ui-muted mb-1 whitespace-nowrap"
                    >
                      Nama Jasa Servis *
                    </label>
                    <input
                      id="m-jasa-nama"
                      required
                      value={newJasa.namaJasa}
                      onChange={(e) =>
                        setNewJasa({ ...newJasa, namaJasa: e.target.value })
                      }
                      placeholder="Contoh: Spooring & Balancing"
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="m-jasa-kat"
                      className="block text-xs font-semibold ui-muted mb-1 whitespace-nowrap"
                    >
                      Kategori *
                    </label>
                    <select
                      id="m-jasa-kat"
                      required
                      value={newJasa.kategoriJasaId}
                      onChange={(e) =>
                        setNewJasa({
                          ...newJasa,
                          kategoriJasaId: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    >
                      {katJasaList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.namaKategori}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="m-jasa-jenis"
                      className="block text-xs font-semibold ui-muted mb-1 whitespace-nowrap"
                    >
                      Kendaraan
                    </label>
                    <select
                      id="m-jasa-jenis"
                      value={newJasa.jenisKendaraan}
                      onChange={(e) =>
                        setNewJasa({
                          ...newJasa,
                          jenisKendaraan: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    >
                      <option value="KEDUANYA">Mobil &amp; Motor</option>
                      <option value="MOBIL">Mobil</option>
                      <option value="MOTOR">Motor</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="m-jasa-tarif"
                      className="block text-xs font-semibold ui-muted mb-1 whitespace-nowrap"
                    >
                      Tarif (Rp)
                    </label>
                    <input
                      id="m-jasa-tarif"
                      type="number"
                      min={0}
                      required
                      value={newJasa.hargaJasa}
                      onChange={(e) =>
                        setNewJasa({ ...newJasa, hargaJasa: e.target.value })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm font-tech"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="m-jasa-menit"
                      className="block text-xs font-semibold ui-muted mb-1 whitespace-nowrap"
                    >
                      Est. Menit
                    </label>
                    <input
                      id="m-jasa-menit"
                      type="number"
                      min={5}
                      required
                      value={newJasa.estimasiMenit}
                      onChange={(e) =>
                        setNewJasa({
                          ...newJasa,
                          estimasiMenit: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm font-tech"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 ui-btn-primary text-sm whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" /> Tambah
                  </button>
                </form>
              )}

              <div className="ui-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="ui-thead text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left">Kode &amp; Jasa</th>
                      <th className="px-5 py-3 text-left">Kategori</th>
                      <th className="px-5 py-3 text-left">Kendaraan</th>
                      <th className="px-5 py-3 text-center">Status</th>
                      <th className="px-5 py-3 text-right">Tarif Standar</th>
                      {isAdmin && <th className="px-5 py-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y ui-divider">
                    {jasaList.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-8 text-center ui-muted"
                        >
                          Belum ada katalog jasa servis.
                        </td>
                      </tr>
                    ) : (
                      jasaList.map((j) => (
                        <tr key={j.id} className="ui-table-row">
                          <td className="px-5 py-3">
                            <p className="font-bold">
                              {j.namaJasa}
                            </p>
                            <p className="text-xs font-tech ui-muted">
                              {j.kodeJasa} · ~{j.estimasiMenit} mnt
                            </p>
                          </td>
                          <td className="px-5 py-3 ui-muted">
                            {j.kategoriJasa.namaKategori}
                          </td>
                          <td className="px-5 py-3">
                            <span className="ui-tag st-ANTRIAN">
                              {CAKUPAN_KENDARAAN_LABELS[j.jenisKendaraan] ||
                                j.jenisKendaraan}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-center">
                            <span
                              className={`ui-tag ${
                                j.aktif ? "st-DIBAYAR" : "st-BATAL"
                              }`}
                            >
                              {j.aktif ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-tech font-bold">
                            {formatRupiah(j.hargaJasa)}
                          </td>
                          {isAdmin && (
                            <td className="px-5 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit jasa ${j.namaJasa}`}
                                  onClick={() => {
                                    setEditJasa(j);
                                    setEditJasaForm({
                                      kategoriJasaId: String(j.kategoriJasaId),
                                      namaJasa: j.namaJasa,
                                      jenisKendaraan: j.jenisKendaraan,
                                      hargaJasa: String(Number(j.hargaJasa)),
                                      estimasiMenit: String(j.estimasiMenit),
                                      aktif: j.aktif,
                                    });
                                  }}
                                  className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                                >
                                  <Pencil
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Hapus jasa ${j.namaJasa}`}
                                  onClick={() =>
                                    setDeleteTarget({
                                      url: `/api/jasa-servis/${j.id}`,
                                      label: j.namaJasa,
                                    })
                                  }
                                  className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                                >
                                  <Trash2
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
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
          )}

          {/* Tab 2: Kategori Jasa */}
          {tab === "katJasa" && (
            <div className="space-y-4">
              {isAdmin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    postJson(
                      "/api/kategori-jasa",
                      newKatJasa,
                      "Kategori jasa berhasil ditambahkan.",
                      () => setNewKatJasa({ namaKategori: "", deskripsi: "" })
                    );
                  }}
                  className="ui-card p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label
                      htmlFor="m-kj-nama"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Nama Kategori Jasa *
                    </label>
                    <input
                      id="m-kj-nama"
                      required
                      value={newKatJasa.namaKategori}
                      onChange={(e) =>
                        setNewKatJasa({
                          ...newKatJasa,
                          namaKategori: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    />
                  </div>
                  <div className="sm:col-span-1 xl:col-span-2">
                    <label
                      htmlFor="m-kj-desc"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Deskripsi
                    </label>
                    <input
                      id="m-kj-desc"
                      value={newKatJasa.deskripsi}
                      onChange={(e) =>
                        setNewKatJasa({
                          ...newKatJasa,
                          deskripsi: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 ui-btn-primary text-sm whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" /> Tambah
                  </button>
                </form>
              )}
              <div className="ui-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="ui-thead text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left">Nama Kategori</th>
                      <th className="px-5 py-3 text-left">Deskripsi</th>
                      <th className="px-5 py-3 text-center">Jumlah Jasa</th>
                      {isAdmin && <th className="px-5 py-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y ui-divider">
                    {katJasaList.map((k) => (
                      <tr key={k.id} className="ui-table-row">
                        <td className="px-5 py-3 font-bold">
                          {k.namaKategori}
                        </td>
                        <td className="px-5 py-3 ui-muted">
                          {k.deskripsi || "-"}
                        </td>
                        <td className="px-5 py-3 text-center font-tech">
                          {k._count.jasaServis}
                        </td>
                        {isAdmin && (
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit kategori jasa ${k.namaKategori}`}
                                onClick={() =>
                                  setEditKat({
                                    type: "katJasa",
                                    id: k.id,
                                    namaKategori: k.namaKategori,
                                    deskripsi: k.deskripsi || "",
                                  })
                                }
                                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus kategori jasa ${k.namaKategori}`}
                                onClick={() =>
                                  setDeleteTarget({
                                    url: `/api/kategori-jasa/${k.id}`,
                                    label: k.namaKategori,
                                  })
                                }
                                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Merek Kendaraan */}
          {tab === "merek" && (
            <div className="space-y-4">
              {isAdmin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    postJson(
                      "/api/merek-kendaraan",
                      newMerek,
                      "Merek kendaraan berhasil ditambahkan.",
                      () => setNewMerek({ namaMerek: "", jenis: "KEDUANYA" })
                    );
                  }}
                  className="ui-card p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-end"
                >
                  <div className="sm:col-span-2 xl:col-span-2">
                    <label
                      htmlFor="m-merek-nama"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Nama Merek *
                    </label>
                    <input
                      id="m-merek-nama"
                      required
                      placeholder="Contoh: Hyundai, Vespa, Wuling"
                      value={newMerek.namaMerek}
                      onChange={(e) =>
                        setNewMerek({ ...newMerek, namaMerek: e.target.value })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="m-merek-jenis"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Cakupan Jenis
                    </label>
                    <select
                      id="m-merek-jenis"
                      value={newMerek.jenis}
                      onChange={(e) =>
                        setNewMerek({ ...newMerek, jenis: e.target.value })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    >
                      <option value="KEDUANYA">Mobil &amp; Motor</option>
                      <option value="MOBIL">Mobil</option>
                      <option value="MOTOR">Motor</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 ui-btn-primary text-sm whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" /> Tambah
                  </button>
                </form>
              )}
              <div className="ui-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="ui-thead text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left">Merek</th>
                      <th className="px-5 py-3 text-left">Jenis</th>
                      <th className="px-5 py-3 text-center">Unit Terdaftar</th>
                      {isAdmin && <th className="px-5 py-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y ui-divider">
                    {merekList.map((m) => (
                      <tr key={m.id} className="ui-table-row">
                        <td className="px-5 py-3 font-bold">
                          {m.namaMerek}
                        </td>
                        <td className="px-5 py-3">
                          {CAKUPAN_KENDARAAN_LABELS[m.jenis] || m.jenis}
                        </td>
                        <td className="px-5 py-3 text-center font-tech">
                          {m._count.kendaraan}
                        </td>
                        {isAdmin && (
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit merek ${m.namaMerek}`}
                                onClick={() => {
                                  setEditMerek(m);
                                  setEditMerekForm({
                                    namaMerek: m.namaMerek,
                                    jenis: m.jenis,
                                  });
                                }}
                                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus merek ${m.namaMerek}`}
                                onClick={() =>
                                  setDeleteTarget({
                                    url: `/api/merek-kendaraan/${m.id}`,
                                    label: m.namaMerek,
                                  })
                                }
                                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 4: Kategori Suku Cadang */}
          {tab === "katPart" && (
            <div className="space-y-4">
              {canManageKatPart && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    postJson(
                      "/api/kategori-sukucadang",
                      newKatPart,
                      "Kategori suku cadang berhasil ditambahkan.",
                      () => setNewKatPart({ namaKategori: "", deskripsi: "" })
                    );
                  }}
                  className="ui-card p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label
                      htmlFor="m-kp-nama"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Nama Kategori Suku Cadang *
                    </label>
                    <input
                      id="m-kp-nama"
                      required
                      value={newKatPart.namaKategori}
                      onChange={(e) =>
                        setNewKatPart({
                          ...newKatPart,
                          namaKategori: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    />
                  </div>
                  <div className="sm:col-span-1 xl:col-span-2">
                    <label
                      htmlFor="m-kp-desc"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Deskripsi
                    </label>
                    <input
                      id="m-kp-desc"
                      value={newKatPart.deskripsi}
                      onChange={(e) =>
                        setNewKatPart({
                          ...newKatPart,
                          deskripsi: e.target.value,
                        })
                      }
                      className="w-full h-[42px] px-3 py-2 ui-input text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 ui-btn-primary text-sm whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" /> Tambah
                  </button>
                </form>
              )}
              <div className="ui-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="ui-thead text-xs">
                    <tr>
                      <th className="px-5 py-3 text-left">
                        Kategori Suku Cadang
                      </th>
                      <th className="px-5 py-3 text-left">Deskripsi</th>
                      <th className="px-5 py-3 text-center">Jumlah SKU</th>
                      {canManageKatPart && (
                        <th className="px-5 py-3 text-right">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y ui-divider">
                    {katPartList.map((k) => (
                      <tr key={k.id} className="ui-table-row">
                        <td className="px-5 py-3 font-bold">
                          {k.namaKategori}
                        </td>
                        <td className="px-5 py-3 ui-muted">
                          {k.deskripsi || "-"}
                        </td>
                        <td className="px-5 py-3 text-center font-tech">
                          {k._count.sukuCadang}
                        </td>
                        {canManageKatPart && (
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit kategori suku cadang ${k.namaKategori}`}
                                onClick={() =>
                                  setEditKat({
                                    type: "katPart",
                                    id: k.id,
                                    namaKategori: k.namaKategori,
                                    deskripsi: k.deskripsi || "",
                                  })
                                }
                                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-muted ui-hover-accent"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus kategori suku cadang ${k.namaKategori}`}
                                onClick={() =>
                                  setDeleteTarget({
                                    url: `/api/kategori-sukucadang/${k.id}`,
                                    label: k.namaKategori,
                                  })
                                }
                                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Edit Jasa */}
      <Modal
        open={!!editJasa}
        onClose={() => setEditJasa(null)}
        title="Edit Katalog Jasa Servis"
      >
        <form onSubmit={saveEditJasa} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="ej-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Jasa *
            </label>
            <input
              id="ej-nama"
              required
              value={editJasaForm.namaJasa}
              onChange={(e) =>
                setEditJasaForm({ ...editJasaForm, namaJasa: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ej-kat"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kategori *
              </label>
              <select
                id="ej-kat"
                value={editJasaForm.kategoriJasaId}
                onChange={(e) =>
                  setEditJasaForm({
                    ...editJasaForm,
                    kategoriJasaId: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                {katJasaList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.namaKategori}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="ej-jenis"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kendaraan
              </label>
              <select
                id="ej-jenis"
                value={editJasaForm.jenisKendaraan}
                onChange={(e) =>
                  setEditJasaForm({
                    ...editJasaForm,
                    jenisKendaraan: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="KEDUANYA">Mobil &amp; Motor</option>
                <option value="MOBIL">Mobil</option>
                <option value="MOTOR">Motor</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ej-harga"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Tarif Standar (Rp) *
              </label>
              <input
                id="ej-harga"
                type="number"
                min={0}
                required
                value={editJasaForm.hargaJasa}
                onChange={(e) =>
                  setEditJasaForm({ ...editJasaForm, hargaJasa: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="ej-menit"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Estimasi Durasi (Menit) *
              </label>
              <input
                id="ej-menit"
                type="number"
                min={5}
                required
                value={editJasaForm.estimasiMenit}
                onChange={(e) =>
                  setEditJasaForm({
                    ...editJasaForm,
                    estimasiMenit: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editJasaForm.aktif}
              onChange={(e) =>
                setEditJasaForm({ ...editJasaForm, aktif: e.target.checked })
              }
              className="w-4 h-4 rounded ui-divider"
            />
            Jasa aktif dan muncul di pilihan servis
          </label>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditJasa(null)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Kategori */}
      <Modal
        open={!!editKat}
        onClose={() => setEditKat(null)}
        title={
          editKat?.type === "katJasa"
            ? "Edit Kategori Jasa"
            : "Edit Kategori Suku Cadang"
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveEditKat} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="ek-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Kategori *
            </label>
            <input
              id="ek-nama"
              required
              value={editKat?.namaKategori || ""}
              onChange={(e) =>
                editKat &&
                setEditKat({ ...editKat, namaKategori: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="ek-desc"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Deskripsi
            </label>
            <input
              id="ek-desc"
              value={editKat?.deskripsi || ""}
              onChange={(e) =>
                editKat && setEditKat({ ...editKat, deskripsi: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditKat(null)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Merek */}
      <Modal
        open={!!editMerek}
        onClose={() => setEditMerek(null)}
        title="Edit Merek Kendaraan"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveEditMerek} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="em-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Merek *
            </label>
            <input
              id="em-nama"
              required
              value={editMerekForm.namaMerek}
              onChange={(e) =>
                setEditMerekForm({
                  ...editMerekForm,
                  namaMerek: e.target.value,
                })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="em-jenis"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Cakupan Jenis
            </label>
            <select
              id="em-jenis"
              value={editMerekForm.jenis}
              onChange={(e) =>
                setEditMerekForm({ ...editMerekForm, jenis: e.target.value })
              }
              className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
            >
              <option value="KEDUANYA">Mobil &amp; Motor</option>
              <option value="MOBIL">Mobil</option>
              <option value="MOTOR">Motor</option>
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditMerek(null)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Hapus Item Katalog?"
        description={`Data "${deleteTarget?.label}" akan dihapus permanen jika belum terpakai di transaksi atau data lain.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
      />
    </div>
  );
}
