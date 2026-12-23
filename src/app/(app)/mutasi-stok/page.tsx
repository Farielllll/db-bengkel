"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Plus, ArrowLeftRight, AlertCircle } from "lucide-react";
import {
  formatRupiah,
  formatTanggalWaktu,
  TIPE_MUTASI_META,
} from "@/lib/format";
import { Modal } from "@/components/Modal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { useToast } from "@/components/ToastProvider";

interface MutasiRow {
  id: number;
  tipeMutasi: string;
  qty: number;
  stokSebelum: number;
  stokSesudah: number;
  hargaSatuan: string | null;
  noReferensi: string | null;
  catatan: string | null;
  createdAt: string;
  sukuCadang: { kodeSku: string; namaSukuCadang: string; satuan: string };
  supplier: { namaSupplier: string } | null;
  transaksiServis: { noInvoice: string } | null;
  dicatatOleh: { namaLengkap: string };
}

interface PartOpt {
  id: number;
  kodeSku: string;
  namaSukuCadang: string;
  stokSaatIni: number;
  satuan: string;
  hargaBeli: string;
  supplierId: number | null;
  lokasiRak: string | null;
}

interface SupplierOpt {
  id: number;
  namaSupplier: string;
}

function MutasiStokContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const presetRestockId = searchParams.get("restockId");

  const [items, setItems] = useState<MutasiRow[]>([]);
  const [parts, setParts] = useState<PartOpt[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOpt[]>([]);
  const [tipeFilter, setTipeFilter] = useState("");
  const [partFilter, setPartFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    sukuCadangId: "",
    supplierId: "",
    tipeMutasi: "MASUK_RESTOCK" as
      | "MASUK_RESTOCK"
      | "PENYESUAIAN_OPNAME"
      | "RETUR",
    qty: "10",
    hargaSatuan: "",
    noReferensi: "",
    catatan: "",
  });

  async function loadAll(tipe = tipeFilter, partId = partFilter) {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams();
      if (tipe) params.set("tipe", tipe);
      if (partId) params.set("sukuCadangId", partId);
      const qs = params.toString();
      const url = qs ? `/api/mutasi-stok?${qs}` : "/api/mutasi-stok";
      const [mRes, pRes, sRes] = await Promise.all([
        fetch(url),
        fetch("/api/suku-cadang"),
        fetch("/api/supplier"),
      ]);
      const [mJson, pJson, sJson] = await Promise.all([
        mRes.json(),
        pRes.json(),
        sRes.json(),
      ]);
      if (!mRes.ok)
        throw new Error(mJson.error || "Gagal memuat data mutasi stok");
      const loadedParts: PartOpt[] = pJson.data || [];
      setItems(mJson.data || []);
      setParts(loadedParts);
      setSuppliers(sJson.data || []);

      if (presetRestockId && loadedParts.length > 0) {
        const target = loadedParts.find(
          (p) => String(p.id) === presetRestockId
        );
        if (target) {
          setForm({
            sukuCadangId: String(target.id),
            supplierId: target.supplierId ? String(target.supplierId) : "",
            tipeMutasi: "MASUK_RESTOCK",
            qty: "10",
            hargaSatuan: String(Number(target.hargaBeli ?? 0)),
            noReferensi: "",
            catatan: "",
          });
          setFormError(null);
          setModalOpen(true);
          router.replace("/mutasi-stok");
        }
      }
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll("");
  }, []);

  function openModal() {
    const first = parts[0];
    setForm({
      sukuCadangId: first ? String(first.id) : "",
      supplierId: first?.supplierId ? String(first.supplierId) : "",
      tipeMutasi: "MASUK_RESTOCK",
      qty: "10",
      hargaSatuan: first ? String(Number(first.hargaBeli ?? 0)) : "",
      noReferensi: "",
      catatan: "",
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.sukuCadangId) {
      setFormError("Suku cadang wajib dipilih.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/mutasi-stok", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sukuCadangId: Number(form.sukuCadangId),
          supplierId: form.supplierId ? Number(form.supplierId) : null,
          tipeMutasi: form.tipeMutasi,
          qty: Number(form.qty),
          hargaSatuan: form.hargaSatuan ? Number(form.hargaSatuan) : null,
          noReferensi: form.noReferensi || null,
          catatan: form.catatan || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mencatat mutasi stok");
      setModalOpen(false);
      showToast("Mutasi stok berhasil dicatat dan saldo diperbarui.");
      window.dispatchEvent(new Event("bf:stock-changed"));
      router.refresh();
      await loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setSaving(false);
    }
  }

  const selectedPart = parts.find((p) => String(p.id) === form.sukuCadangId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="fluid-h1 font-bold">
            Mutasi Stok Gudang
          </h1>
          <p className="text-sm ui-muted max-w-xl mt-0.5">
            Catat restok dari supplier, stok opname, retur barang, dan audit pemakaian otomatis dari transaksi servis.
          </p>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 ui-btn-primary text-sm shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          Catat Mutasi Stok
        </button>
      </div>

      {/* Filter Bar */}
      <div className="ui-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "", label: "Semua Mutasi" },
            { key: "MASUK_RESTOCK", label: "Restok Masuk" },
            { key: "KELUAR_SERVIS", label: "Keluar Servis (Otomatis)" },
            { key: "PENYESUAIAN_OPNAME", label: "Stok Opname" },
            { key: "RETUR", label: "Retur Supplier" },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={tipeFilter === f.key}
              onClick={() => {
                setTipeFilter(f.key);
                loadAll(f.key, partFilter);
              }}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tipeFilter === f.key ? "ui-chip-active" : "ui-btn-soft"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <SearchableSelect
            ariaLabel="Filter mutasi per suku cadang"
            clearable
            value={partFilter}
            onChange={(val) => {
              setPartFilter(val);
              loadAll(tipeFilter, val);
            }}
            placeholder="Filter per suku cadang..."
            searchPlaceholder="Cari nama atau kode SKU..."
            options={parts.map((p) => ({
              value: String(p.id),
              label: p.namaSukuCadang,
              sublabel: p.kodeSku,
              badge: `${p.stokSaatIni} ${p.satuan}`,
            }))}
          />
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
                <th className="px-5 py-3.5 text-left font-semibold">Waktu</th>
                <th className="px-5 py-3.5 text-left font-semibold">
                  Suku Cadang
                </th>
                <th className="px-5 py-3.5 text-left font-semibold">
                  Tipe Mutasi
                </th>
                <th className="px-5 py-3.5 text-center font-semibold">
                  Perubahan
                </th>
                <th className="px-5 py-3.5 text-left font-semibold">
                  Referensi / Keterangan
                </th>
                <th className="px-5 py-3.5 text-left font-semibold">Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y ui-divider">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center ui-muted"
                  >
                    Memuat data mutasi stok...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center">
                    <div className="space-y-2.5 max-w-sm mx-auto">
                      <p className="text-sm font-semibold">
                        {tipeFilter || partFilter
                          ? "Tidak ada mutasi stok untuk filter ini"
                          : "Belum ada catatan mutasi stok"}
                      </p>
                      <p className="text-xs ui-muted">
                        {tipeFilter || partFilter
                          ? "Reset filter untuk melihat seluruh riwayat keluar-masuk gudang."
                          : "Catat restok supplier atau stok opname pertama untuk mulai merekam pergerakan stok."}
                      </p>
                      <div className="pt-1 flex justify-center gap-2">
                        {tipeFilter || partFilter ? (
                          <button
                            type="button"
                            onClick={() => {
                              setTipeFilter("");
                              setPartFilter("");
                              loadAll("", "");
                            }}
                            className="ui-btn-soft px-3.5 min-h-[38px] text-xs"
                          >
                            Reset Filter
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={openModal}
                            className="ui-btn-primary px-4 min-h-[38px] text-xs"
                          >
                            + Catat Mutasi Stok
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const meta = TIPE_MUTASI_META[row.tipeMutasi] || {
                    label: row.tipeMutasi,
                    badgeClass: "ui-tag st-ANTRIAN",
                    sign: "",
                  };
                  const deltaLabel =
                    row.tipeMutasi === "KELUAR_SERVIS" ||
                    row.tipeMutasi === "RETUR"
                      ? `-${row.qty}`
                      : row.qty > 0
                        ? `+${row.qty}`
                        : String(row.qty);
                  return (
                    <tr key={row.id} className="ui-table-row">
                      <td className="px-5 py-3.5 text-xs ui-muted whitespace-nowrap">
                        {formatTanggalWaktu(row.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold">
                          {row.sukuCadang.namaSukuCadang}
                        </p>
                        <p className="text-xs font-tech ui-muted">
                          {row.sukuCadang.kodeSku}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={meta.badgeClass}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 xl:px-5 py-3.5 text-center font-tech whitespace-nowrap">
                        <p className="font-bold">
                          {row.stokSebelum} → {row.stokSesudah}{" "}
                          <span className="text-xs font-semibold ui-muted">
                            ({deltaLabel})
                          </span>
                        </p>
                      </td>
                      <td className="px-4 xl:px-5 py-3.5 text-xs">
                        <p className="font-tech font-semibold whitespace-nowrap">
                          {row.transaksiServis?.noInvoice ||
                            row.noReferensi ||
                            "-"}
                        </p>
                        <p className="ui-muted">
                          {row.supplier?.namaSupplier || row.catatan || "-"}
                        </p>
                        {row.hargaSatuan && (
                          <p className="text-xs font-tech ui-muted">
                            @ {formatRupiah(row.hargaSatuan)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs ui-muted">
                        {row.dicatatOleh.namaLengkap}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Catat Mutasi */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <ArrowLeftRight
              className="w-4 h-4 ui-accent-text"
              aria-hidden="true"
            />
            Catat Mutasi Stok Gudang
          </span>
        }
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
              htmlFor="mut-tipe"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Jenis Aktivitas Gudang *
            </label>
            <select
              id="mut-tipe"
              value={form.tipeMutasi}
              onChange={(e) =>
                setForm({
                  ...form,
                  tipeMutasi: e.target.value as
                    | "MASUK_RESTOCK"
                    | "PENYESUAIAN_OPNAME"
                    | "RETUR",
                })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm font-semibold"
            >
              <option value="MASUK_RESTOCK">
                Restok Masuk dari Supplier (+)
              </option>
              <option value="PENYESUAIAN_OPNAME">
                Stok Opname (Set Stok Fisik Aktual)
              </option>
              <option value="RETUR">Retur Barang ke Supplier (-)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="mut-part"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Suku Cadang *
            </label>
            <SearchableSelect
              id="mut-part"
              value={form.sukuCadangId}
              onChange={(val) => {
                const p = parts.find((x) => String(x.id) === val);
                setForm({
                  ...form,
                  sukuCadangId: val,
                  supplierId: p?.supplierId ? String(p.supplierId) : "",
                  hargaSatuan: p ? String(Number(p.hargaBeli ?? 0)) : "",
                });
              }}
              placeholder="Pilih suku cadang..."
              searchPlaceholder="Cari SKU, nama, atau lokasi rak..."
              options={parts.map((p) => ({
                value: String(p.id),
                label: p.namaSukuCadang,
                sublabel: `${p.kodeSku}${p.lokasiRak ? ` · Rak ${p.lokasiRak}` : ""}`,
                badge: `Stok ${p.stokSaatIni} ${p.satuan}`,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="mut-qty"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                {form.tipeMutasi === "PENYESUAIAN_OPNAME"
                  ? `Stok Fisik Aktual (${selectedPart?.satuan || "Unit"}) *`
                  : `Jumlah Qty (${selectedPart?.satuan || "Unit"}) *`}
              </label>
              <input
                id="mut-qty"
                type="number"
                required
                min={form.tipeMutasi === "PENYESUAIAN_OPNAME" ? 0 : 1}
                value={form.qty}
                onChange={(e) => setForm({ ...form, qty: e.target.value })}
                className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm font-tech font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mut-harga"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Harga Beli Satuan (Rp)
              </label>
              <input
                id="mut-harga"
                type="number"
                min={0}
                value={form.hargaSatuan}
                onChange={(e) =>
                  setForm({ ...form, hargaSatuan: e.target.value })
                }
                className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="mut-sup"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Supplier
              </label>
              <select
                id="mut-sup"
                value={form.supplierId}
                onChange={(e) =>
                  setForm({ ...form, supplierId: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                <option value="">-- Opsional --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namaSupplier}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="mut-ref"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                No. Faktur / Referensi
              </label>
              <input
                id="mut-ref"
                value={form.noReferensi}
                onChange={(e) =>
                  setForm({ ...form, noReferensi: e.target.value })
                }
                placeholder="PO-2026-001"
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="mut-cat"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Catatan
            </label>
            <textarea
              id="mut-cat"
              rows={2}
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className="w-full px-3 py-2 ui-input text-sm"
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
              {saving ? "Menyimpan..." : "Simpan Mutasi"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function MutasiStokPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm ui-muted">Memuat data mutasi stok...</p>
      }
    >
      <MutasiStokContent />
    </Suspense>
  );
}
