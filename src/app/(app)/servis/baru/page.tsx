"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  AlertCircle,
  UserPlus,
  Car,
  Clock,
} from "lucide-react";
import {
  formatRupiah,
  formatDurasiMenit,
  CAKUPAN_KENDARAAN_LABELS,
  STATUS_MEKANIK_META,
} from "@/lib/format";
import { SearchableSelect } from "@/components/SearchableSelect";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";

interface PelangganOpt {
  id: number;
  namaPelanggan: string;
  noHp: string;
}

interface KendaraanOpt {
  id: number;
  pelangganId: number;
  platNomor: string;
  jenisKendaraan: "MOBIL" | "MOTOR";
  modelTipe: string;
  kilometerTerakhir: number;
  merek: { namaMerek: string };
}

interface MerekOpt {
  id: number;
  namaMerek: string;
  jenis: string;
}

interface MekanikOpt {
  id: number;
  kodeMekanik: string;
  namaMekanik: string;
  spesialisasi: string;
  status: string;
}

interface JasaOpt {
  id: number;
  kodeJasa: string;
  namaJasa: string;
  jenisKendaraan: string;
  hargaJasa: string;
  estimasiMenit: number;
}

interface PartOpt {
  id: number;
  kodeSku: string;
  namaSukuCadang: string;
  satuan: string;
  hargaJual: string;
  stokSaatIni: number;
  lokasiRak: string | null;
}

function ServisBaruContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const presetKendaraanId = searchParams.get("kendaraanId");

  const [pelangganList, setPelangganList] = useState<PelangganOpt[]>([]);
  const [kendaraanList, setKendaraanList] = useState<KendaraanOpt[]>([]);
  const [merekList, setMerekList] = useState<MerekOpt[]>([]);
  const [mekanikList, setMekanikList] = useState<MekanikOpt[]>([]);
  const [jasaList, setJasaList] = useState<JasaOpt[]>([]);
  const [partList, setPartList] = useState<PartOpt[]>([]);
  const [loadingOpts, setLoadingOpts] = useState(true);

  const [pelangganId, setPelangganId] = useState("");
  const [kendaraanId, setKendaraanId] = useState("");
  const [mekanikId, setMekanikId] = useState("");
  const [kilometerSaatServis, setKilometerSaatServis] = useState("0");
  const [keluhan, setKeluhan] = useState("");
  const [diskon, setDiskon] = useState("0");
  const [pajak, setPajak] = useState("0");

  const [selectedJasa, setSelectedJasa] = useState<
    Array<{
      jasaServisId: number;
      qty: number;
      hargaSatuan: number;
      catatan: string;
    }>
  >([]);
  const [selectedParts, setSelectedParts] = useState<
    Array<{ sukuCadangId: number; qty: number; hargaSatuan: number }>
  >([]);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Quick-create Pelanggan
  const [quickPlgOpen, setQuickPlgOpen] = useState(false);
  const [quickPlgForm, setQuickPlgForm] = useState({
    namaPelanggan: "",
    noHp: "",
    alamat: "",
  });
  const [quickPlgSaving, setQuickPlgSaving] = useState(false);

  // Quick-create Kendaraan
  const [quickKndOpen, setQuickKndOpen] = useState(false);
  const [quickKndForm, setQuickKndForm] = useState({
    platNomor: "",
    jenisKendaraan: "MOBIL" as "MOBIL" | "MOTOR",
    merekId: "",
    modelTipe: "",
    tahun: String(new Date().getFullYear()),
    warna: "",
    kilometerTerakhir: "0",
  });
  const [quickKndSaving, setQuickKndSaving] = useState(false);

  async function loadOptions() {
    setLoadingOpts(true);
    setError(null);
    try {
      const [p, k, mk, m, j, s] = await Promise.all([
        fetch("/api/pelanggan").then((r) => r.json()),
        fetch("/api/kendaraan").then((r) => r.json()),
        fetch("/api/merek-kendaraan").then((r) => r.json()),
        fetch("/api/mekanik").then((r) => r.json()),
        fetch("/api/jasa-servis?aktif=true").then((r) => r.json()),
        fetch("/api/suku-cadang?aktif=true").then((r) => r.json()),
      ]);
      const kData: KendaraanOpt[] = k.data || [];
      setPelangganList(p.data || []);
      setKendaraanList(kData);
      setMerekList(mk.data || []);
      if (mk.data?.[0]) {
        setQuickKndForm((prev) => ({
          ...prev,
          merekId: String(mk.data[0].id),
        }));
      }
      setMekanikList(
        (m.data || []).filter((x: MekanikOpt) => x.status !== "NONAKTIF")
      );
      setJasaList(j.data || []);
      setPartList(s.data || []);

      if (presetKendaraanId) {
        const found = kData.find((x) => String(x.id) === presetKendaraanId);
        if (found) {
          setPelangganId(String(found.pelangganId));
          setKendaraanId(String(found.id));
          setKilometerSaatServis(String(found.kilometerTerakhir));
        }
      }
    } catch {
      setError("Gagal memuat data formulir servis.");
    } finally {
      setLoadingOpts(false);
    }
  }

  useEffect(() => {
    loadOptions();
  }, [presetKendaraanId]);

  const selectedVehicle = useMemo(
    () => kendaraanList.find((k) => String(k.id) === kendaraanId) || null,
    [kendaraanList, kendaraanId]
  );

  const filteredKendaraan = useMemo(
    () =>
      pelangganId
        ? kendaraanList.filter((k) => String(k.pelangganId) === pelangganId)
        : kendaraanList,
    [kendaraanList, pelangganId]
  );

  // Filter jasa otomatis agar sesuai jenis kendaraan yang dipilih
  const compatibleJasaList = useMemo(() => {
    if (!selectedVehicle) return jasaList;
    const filtered = jasaList.filter(
      (j) =>
        j.jenisKendaraan === "KEDUANYA" ||
        j.jenisKendaraan === selectedVehicle.jenisKendaraan
    );
    return filtered.length > 0 ? filtered : jasaList;
  }, [jasaList, selectedVehicle]);

  function handleKendaraanChange(newKendaraanId: string) {
    setKendaraanId(newKendaraanId);
    const found = kendaraanList.find((k) => String(k.id) === newKendaraanId);
    if (found) {
      setPelangganId(String(found.pelangganId));
      setKilometerSaatServis(String(found.kilometerTerakhir));
    }
  }

  function addJasaRow() {
    if (compatibleJasaList.length === 0) return;
    const first = compatibleJasaList[0];
    setSelectedJasa([
      ...selectedJasa,
      {
        jasaServisId: first.id,
        qty: 1,
        hargaSatuan: Number(first.hargaJasa),
        catatan: "",
      },
    ]);
  }

  function addPartRow() {
    if (partList.length === 0) return;
    const first = partList[0];
    setSelectedParts([
      ...selectedParts,
      {
        sukuCadangId: first.id,
        qty: 1,
        hargaSatuan: Number(first.hargaJual),
      },
    ]);
  }

  const subtotalJasa = selectedJasa.reduce(
    (s, item) => s + item.qty * item.hargaSatuan,
    0
  );
  const subtotalPart = selectedParts.reduce(
    (s, item) => s + item.qty * item.hargaSatuan,
    0
  );
  const totalBiaya = Math.max(
    0,
    subtotalJasa + subtotalPart - Number(diskon || 0) + Number(pajak || 0)
  );
  const totalEstimasiMenit = selectedJasa.reduce((sum, row) => {
    const j = jasaList.find((x) => x.id === row.jasaServisId);
    return sum + (j ? j.estimasiMenit * row.qty : 0);
  }, 0);

  async function handleQuickCreatePelanggan(e: React.FormEvent) {
    e.preventDefault();
    setQuickPlgSaving(true);
    try {
      const res = await fetch("/api/pelanggan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quickPlgForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menambah pelanggan");
      const created: PelangganOpt = json.data;
      setPelangganList((prev) => [created, ...prev]);
      setPelangganId(String(created.id));
      setKendaraanId("");
      setQuickPlgForm({ namaPelanggan: "", noHp: "", alamat: "" });
      setQuickPlgOpen(false);
      showToast(`Pelanggan "${created.namaPelanggan}" berhasil ditambahkan.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambah pelanggan",
        "error"
      );
    } finally {
      setQuickPlgSaving(false);
    }
  }

  async function handleQuickCreateKendaraan(e: React.FormEvent) {
    e.preventDefault();
    if (!pelangganId) {
      showToast("Pilih atau tambahkan pelanggan terlebih dahulu.", "error");
      return;
    }
    setQuickKndSaving(true);
    try {
      const res = await fetch("/api/kendaraan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pelangganId: Number(pelangganId),
          merekId: Number(quickKndForm.merekId),
          platNomor: quickKndForm.platNomor,
          jenisKendaraan: quickKndForm.jenisKendaraan,
          modelTipe: quickKndForm.modelTipe,
          tahun: quickKndForm.tahun ? Number(quickKndForm.tahun) : null,
          warna: quickKndForm.warna.trim() || null,
          kilometerTerakhir: Number(quickKndForm.kilometerTerakhir || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menambah kendaraan");
      const created: KendaraanOpt = json.data;
      setKendaraanList((prev) => [created, ...prev]);
      setKendaraanId(String(created.id));
      setKilometerSaatServis(String(created.kilometerTerakhir));
      setQuickKndForm((prev) => ({
        ...prev,
        platNomor: "",
        modelTipe: "",
        warna: "",
        kilometerTerakhir: "0",
      }));
      setQuickKndOpen(false);
      showToast(`Kendaraan ${created.platNomor} berhasil didaftarkan.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambah kendaraan",
        "error"
      );
    } finally {
      setQuickKndSaving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pelangganId || !kendaraanId) {
      setError("Pelanggan dan kendaraan wajib dipilih terlebih dahulu.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/servis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pelangganId: Number(pelangganId),
          kendaraanId: Number(kendaraanId),
          mekanikId: mekanikId ? Number(mekanikId) : null,
          kilometerSaatServis: Number(kilometerSaatServis || 0),
          keluhan,
          diskon: Number(diskon || 0),
          pajak: Number(pajak || 0),
          detailJasa: selectedJasa,
          detailSukuCadang: selectedParts,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal membuat servis");
      showToast(`Servis ${json.data.noInvoice} berhasil dibuat.`);
      router.push(`/servis/${json.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl pb-8">
      <div className="flex items-center gap-3">
        <Link
          href="/servis"
          aria-label="Kembali ke daftar servis"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center ui-btn-soft"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="fluid-h1 font-bold">
            Servis Baru
          </h1>
          <p className="text-sm ui-muted">
            Servis langsung masuk antrian mekanik. Stok suku cadang terpotong otomatis saat servis selesai.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[14px] st-DANGER text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          {pelangganList.length === 0 && (
            <button
              type="button"
              onClick={loadOptions}
              className="min-h-[36px] px-3 py-1 ui-btn-soft text-xs font-semibold"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {loadingOpts ? (
        <div className="space-y-4">
          <div className="h-48 ui-card animate-pulse" />
          <div className="h-32 ui-card animate-pulse" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Data Pelanggan & Kendaraan */}
          <div className="ui-card p-6 space-y-4">
            <h2 className="text-base font-bold">
              1. Data Pelanggan, Kendaraan &amp; Keluhan
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="wo-pelanggan"
                    className="block text-xs font-semibold ui-muted"
                  >
                    Pelanggan *
                  </label>
                  <button
                    type="button"
                    onClick={() => setQuickPlgOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold ui-accent-text hover:underline"
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    Pelanggan Baru
                  </button>
                </div>
                <SearchableSelect
                  id="wo-pelanggan"
                  value={pelangganId}
                  onChange={(val) => {
                    setPelangganId(val);
                    setKendaraanId("");
                  }}
                  placeholder="Pilih atau cari pelanggan..."
                  searchPlaceholder="Ketik nama atau nomor HP..."
                  options={pelangganList.map((p) => ({
                    value: String(p.id),
                    label: p.namaPelanggan,
                    sublabel: p.noHp,
                  }))}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="wo-kendaraan"
                    className="block text-xs font-semibold ui-muted"
                  >
                    Kendaraan *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!pelangganId) {
                        showToast(
                          "Pilih pelanggan dulu sebelum menambah kendaraan.",
                          "info"
                        );
                        return;
                      }
                      setQuickKndOpen(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold ui-accent-text hover:underline"
                  >
                    <Car className="w-3.5 h-3.5" aria-hidden="true" />
                    Kendaraan Baru
                  </button>
                </div>
                <SearchableSelect
                  id="wo-kendaraan"
                  value={kendaraanId}
                  onChange={handleKendaraanChange}
                  placeholder="Pilih atau cari plat nomor..."
                  searchPlaceholder="Ketik plat nomor atau model..."
                  emptyText={
                    pelangganId
                      ? "Pelanggan ini belum memiliki kendaraan. Klik Kendaraan Baru."
                      : "Tidak ada kendaraan ditemukan."
                  }
                  options={filteredKendaraan.map((k) => ({
                    value: String(k.id),
                    label: `${k.platNomor} · ${k.merek.namaMerek} ${k.modelTipe}`,
                    badge: CAKUPAN_KENDARAAN_LABELS[k.jenisKendaraan] || k.jenisKendaraan,
                  }))}
                />
              </div>

              <div>
                <label
                  htmlFor="wo-mekanik"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Tugaskan Mekanik
                </label>
                <select
                  id="wo-mekanik"
                  value={mekanikId}
                  onChange={(e) => setMekanikId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
                >
                  <option value="">-- Belum Ditugaskan (Masuk Antrian) --</option>
                  {mekanikList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.namaMekanik} (
                      {CAKUPAN_KENDARAAN_LABELS[m.spesialisasi] || m.spesialisasi} ·{" "}
                      {STATUS_MEKANIK_META[m.status]?.label || m.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wo-km"
                  className="block text-xs font-semibold ui-muted mb-1"
                >
                  Kilometer Saat Masuk (km)
                </label>
                <input
                  id="wo-km"
                  type="number"
                  min={0}
                  value={kilometerSaatServis}
                  onChange={(e) => setKilometerSaatServis(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm font-tech"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="wo-keluhan"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Keluhan / Permintaan Servis *
              </label>
              <textarea
                id="wo-keluhan"
                required
                rows={3}
                placeholder="Contoh: Ganti oli mesin, rem depan berdecit, cek tarikan bawah..."
                value={keluhan}
                onChange={(e) => setKeluhan(e.target.value)}
                className="w-full px-3.5 py-2.5 ui-input text-sm"
              />
            </div>
          </div>

          {/* 2. Daftar Jasa */}
          <div className="ui-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">
                  2. Daftar Jasa Servis
                </h2>
                {selectedVehicle && (
                  <p className="text-xs ui-muted">
                    Menampilkan katalog jasa yang sesuai untuk{" "}
                    {CAKUPAN_KENDARAAN_LABELS[selectedVehicle.jenisKendaraan]}.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={addJasaRow}
                disabled={compatibleJasaList.length === 0}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 ui-btn-soft ui-accent-text text-xs"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah Jasa
              </button>
            </div>

            {selectedJasa.length === 0 ? (
              <p className="text-xs ui-muted">
                Belum ada jasa dipilih. Anda bisa memilih jasa sekarang atau melengkapinya setelah pemeriksaan mekanik.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedJasa.map((row, idx) => (
                  <div
                    key={idx}
                    className="ui-soft p-3 space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-12 md:col-span-5">
                        <SearchableSelect
                          ariaLabel={`Pilih jasa baris ${idx + 1}`}
                          value={String(row.jasaServisId)}
                          onChange={(val) => {
                            const chosen = jasaList.find(
                              (j) => j.id === Number(val)
                            );
                            const next = [...selectedJasa];
                            next[idx] = {
                              ...row,
                              jasaServisId: Number(val),
                              hargaSatuan: chosen ? Number(chosen.hargaJasa) : 0,
                            };
                            setSelectedJasa(next);
                          }}
                          searchPlaceholder="Cari jasa servis..."
                          options={compatibleJasaList.map((j) => ({
                            value: String(j.id),
                            label: j.namaJasa,
                            sublabel: `${CAKUPAN_KENDARAAN_LABELS[j.jenisKendaraan] || j.jenisKendaraan} · ~${j.estimasiMenit} mnt`,
                            badge: formatRupiah(j.hargaJasa),
                          }))}
                        />
                      </div>
                      <div className="col-span-3 md:col-span-1">
                        <input
                          aria-label={`Jumlah jasa baris ${idx + 1}`}
                          type="number"
                          min={1}
                          value={row.qty}
                          onChange={(e) => {
                            const next = [...selectedJasa];
                            next[idx] = {
                              ...row,
                              qty: Math.max(1, Number(e.target.value)),
                            };
                            setSelectedJasa(next);
                          }}
                          className="w-full min-h-[44px] px-2 py-2 ui-input text-sm text-center font-tech"
                        />
                      </div>
                      <div className="col-span-5 md:col-span-3">
                        <input
                          aria-label={`Harga jasa baris ${idx + 1}`}
                          type="number"
                          min={0}
                          value={row.hargaSatuan}
                          onChange={(e) => {
                            const next = [...selectedJasa];
                            next[idx] = {
                              ...row,
                              hargaSatuan: Number(e.target.value),
                            };
                            setSelectedJasa(next);
                          }}
                          className="w-full min-h-[44px] px-3 py-2 ui-input text-sm text-right font-tech"
                        />
                      </div>
                      <div className="col-span-3 md:col-span-2 text-right text-xs font-bold font-tech whitespace-nowrap">
                        {formatRupiah(row.qty * row.hargaSatuan)}
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          aria-label={`Hapus jasa baris ${idx + 1}`}
                          onClick={() =>
                            setSelectedJasa(
                              selectedJasa.filter((_, i) => i !== idx)
                            )
                          }
                          className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <input
                      aria-label={`Catatan jasa baris ${idx + 1}`}
                      type="text"
                      value={row.catatan}
                      onChange={(e) => {
                        const next = [...selectedJasa];
                        next[idx] = { ...row, catatan: e.target.value };
                        setSelectedJasa(next);
                      }}
                      placeholder="Catatan singkat pekerjaan jasa (opsional)..."
                      className="w-full min-h-[36px] px-3 py-1.5 ui-input text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Pemakaian Suku Cadang */}
          <div className="ui-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold">
                3. Pemakaian Suku Cadang
              </h2>
              <button
                type="button"
                onClick={addPartRow}
                disabled={partList.length === 0}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 ui-btn-soft ui-accent-text text-xs"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah Suku
                Cadang
              </button>
            </div>

            {selectedParts.length === 0 ? (
              <p className="text-xs ui-muted">
                Belum ada suku cadang dipilih.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedParts.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center ui-soft p-3"
                  >
                    <div className="col-span-12 md:col-span-5">
                      <SearchableSelect
                        ariaLabel={`Pilih suku cadang baris ${idx + 1}`}
                        value={String(row.sukuCadangId)}
                        onChange={(val) => {
                          const chosen = partList.find(
                            (p) => p.id === Number(val)
                          );
                          const next = [...selectedParts];
                          next[idx] = {
                            ...row,
                            sukuCadangId: Number(val),
                            hargaSatuan: chosen ? Number(chosen.hargaJual) : 0,
                          };
                          setSelectedParts(next);
                        }}
                        searchPlaceholder="Cari nama, SKU, atau rak..."
                        options={partList.map((p) => ({
                          value: String(p.id),
                          label: p.namaSukuCadang,
                          sublabel: `${p.kodeSku}${p.lokasiRak ? ` · Rak ${p.lokasiRak}` : ""}`,
                          badge: `Stok ${p.stokSaatIni} ${p.satuan}`,
                        }))}
                      />
                    </div>
                    <div className="col-span-3 md:col-span-1">
                      <input
                        aria-label={`Jumlah suku cadang baris ${idx + 1}`}
                        type="number"
                        min={1}
                        value={row.qty}
                        onChange={(e) => {
                          const next = [...selectedParts];
                          next[idx] = {
                            ...row,
                            qty: Math.max(1, Number(e.target.value)),
                          };
                          setSelectedParts(next);
                        }}
                        className="w-full min-h-[44px] px-2 py-2 ui-input text-sm text-center font-tech"
                      />
                    </div>
                    <div className="col-span-5 md:col-span-3">
                      <input
                        aria-label={`Harga suku cadang baris ${idx + 1}`}
                        type="number"
                        min={0}
                        value={row.hargaSatuan}
                        onChange={(e) => {
                          const next = [...selectedParts];
                          next[idx] = {
                            ...row,
                            hargaSatuan: Number(e.target.value),
                          };
                          setSelectedParts(next);
                        }}
                        className="w-full min-h-[44px] px-3 py-2 ui-input text-sm text-right font-tech"
                      />
                    </div>
                    <div className="col-span-3 md:col-span-2 text-right text-xs font-bold font-tech whitespace-nowrap">
                      {formatRupiah(row.qty * row.hargaSatuan)}
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        aria-label={`Hapus suku cadang baris ${idx + 1}`}
                        onClick={() =>
                          setSelectedParts(
                            selectedParts.filter((_, i) => i !== idx)
                          )
                        }
                        className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center ui-btn-ghost ui-danger-text"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ringkasan Biaya */}
          <div className="ui-card p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="wo-diskon"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Diskon (Rp)
                    </label>
                    <input
                      id="wo-diskon"
                      type="number"
                      min={0}
                      value={diskon}
                      onChange={(e) => setDiskon(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wo-pajak"
                      className="block text-xs font-semibold ui-muted mb-1"
                    >
                      Pajak / PPN (Rp)
                    </label>
                    <input
                      id="wo-pajak"
                      type="number"
                      min={0}
                      value={pajak}
                      onChange={(e) => setPajak(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
                    />
                  </div>
                </div>
                {totalEstimasiMenit > 0 && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold ui-muted ui-soft px-3 py-2 rounded-lg border ui-divider">
                    <Clock className="w-3.5 h-3.5 ui-accent-text" aria-hidden="true" />
                    Estimasi durasi pengerjaan:{" "}
                    <strong>{formatDurasiMenit(totalEstimasiMenit)}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between ui-muted">
                  <span>Subtotal Jasa</span>
                  <span className="font-tech">{formatRupiah(subtotalJasa)}</span>
                </div>
                <div className="flex justify-between ui-muted">
                  <span>Subtotal Suku Cadang</span>
                  <span className="font-tech">{formatRupiah(subtotalPart)}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold pt-2 border-t ui-divider">
                  <span>Estimasi Total</span>
                  <span className="font-tech">{formatRupiah(totalBiaya)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Link
                href="/servis"
                className="min-h-[44px] inline-flex items-center px-5 py-2.5 ui-btn-soft text-sm"
              >
                Batal
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 ui-btn-primary text-sm"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                {saving ? "Menyimpan..." : "Simpan Servis"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Modal Tambah Cepat Pelanggan */}
      <Modal
        open={quickPlgOpen}
        onClose={() => setQuickPlgOpen(false)}
        title="Tambah Cepat Pelanggan Baru"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleQuickCreatePelanggan} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="qp-nama"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Nama Lengkap *
            </label>
            <input
              id="qp-nama"
              required
              value={quickPlgForm.namaPelanggan}
              onChange={(e) =>
                setQuickPlgForm({ ...quickPlgForm, namaPelanggan: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="qp-hp"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              No. HP / WhatsApp *
            </label>
            <input
              id="qp-hp"
              required
              value={quickPlgForm.noHp}
              onChange={(e) =>
                setQuickPlgForm({ ...quickPlgForm, noHp: e.target.value })
              }
              placeholder="0812xxxxxxxx"
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="qp-alamat"
              className="block text-xs font-semibold ui-muted mb-1"
            >
              Alamat (Opsional)
            </label>
            <input
              id="qp-alamat"
              value={quickPlgForm.alamat}
              onChange={(e) =>
                setQuickPlgForm({ ...quickPlgForm, alamat: e.target.value })
              }
              className="w-full min-h-[44px] px-3.5 py-2 ui-input text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuickPlgOpen(false)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={quickPlgSaving}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {quickPlgSaving ? "Menyimpan..." : "Simpan & Pilih"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Tambah Cepat Kendaraan */}
      <Modal
        open={quickKndOpen}
        onClose={() => setQuickKndOpen(false)}
        title="Tambah Cepat Kendaraan"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleQuickCreateKendaraan} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="qk-plat"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Plat Nomor *
              </label>
              <input
                id="qk-plat"
                required
                placeholder="B 1234 XYZ"
                value={quickKndForm.platNomor}
                onChange={(e) =>
                  setQuickKndForm({
                    ...quickKndForm,
                    platNomor: e.target.value.toUpperCase(),
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech uppercase"
              />
            </div>
            <div>
              <label
                htmlFor="qk-jenis"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Jenis Kendaraan *
              </label>
              <select
                id="qk-jenis"
                value={quickKndForm.jenisKendaraan}
                onChange={(e) =>
                  setQuickKndForm({
                    ...quickKndForm,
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="qk-merek"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Merek *
              </label>
              <select
                id="qk-merek"
                required
                value={quickKndForm.merekId}
                onChange={(e) =>
                  setQuickKndForm({ ...quickKndForm, merekId: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              >
                {merekList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.namaMerek}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="qk-model"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Model / Tipe *
              </label>
              <input
                id="qk-model"
                required
                placeholder="Avanza / Vario 160"
                value={quickKndForm.modelTipe}
                onChange={(e) =>
                  setQuickKndForm({ ...quickKndForm, modelTipe: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="qk-tahun"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Tahun
              </label>
              <input
                id="qk-tahun"
                type="number"
                value={quickKndForm.tahun}
                onChange={(e) =>
                  setQuickKndForm({ ...quickKndForm, tahun: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
            <div>
              <label
                htmlFor="qk-warna"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Warna
              </label>
              <input
                id="qk-warna"
                type="text"
                placeholder="Putih / Hitam / Biru"
                value={quickKndForm.warna}
                onChange={(e) =>
                  setQuickKndForm({ ...quickKndForm, warna: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="qk-km"
                className="block text-xs font-semibold ui-muted mb-1"
              >
                Kilometer Awal
              </label>
              <input
                id="qk-km"
                type="number"
                min={0}
                value={quickKndForm.kilometerTerakhir}
                onChange={(e) =>
                  setQuickKndForm({
                    ...quickKndForm,
                    kilometerTerakhir: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 ui-input text-sm font-tech"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuickKndOpen(false)}
              className="min-h-[44px] px-4 py-2 ui-btn-soft text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={quickKndSaving}
              className="min-h-[44px] px-5 py-2 ui-btn-primary text-sm"
            >
              {quickKndSaving ? "Menyimpan..." : "Simpan & Pilih"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function ServisBaruPage() {
  return (
    <Suspense
      fallback={<p className="text-sm ui-muted">Memuat formulir...</p>}
    >
      <ServisBaruContent />
    </Suspense>
  );
}
