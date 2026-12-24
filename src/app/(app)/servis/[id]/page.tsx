"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  CheckCircle2,
  CreditCard,
  AlertCircle,
  Gauge,
  Plus,
  Trash2,
  Save,
  Clock,
  MessageCircle,
  RotateCcw,
  Hand,
  MapPin,
  Car,
  Bike,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  formatAngka,
  formatRupiah,
  formatTanggalWaktu,
  formatDurasiMenit,
  STATUS_SERVIS_META,
  CAKUPAN_KENDARAAN_LABELS,
  STATUS_MEKANIK_META,
  METODE_BAYAR_LABELS,
  buildWhatsAppUrl,
} from "@/lib/format";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SearchableSelect } from "@/components/SearchableSelect";
import { useToast } from "@/components/ToastProvider";
import type { StudioServiceItem } from "@/components/VehicleStudioViewer";

const VehicleStudioViewer = dynamic(
  () =>
    import("@/components/VehicleStudioViewer").then(
      (mod) => mod.VehicleStudioViewer
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        aria-label="Memuat pratinjau 3D kendaraan"
        className="rounded-2xl border overflow-hidden min-h-[346px] sm:min-h-[386px] flex flex-col justify-between ui-soft"
        style={{ borderColor: "var(--border-soft)" }}
      >
        <div
          className="h-11 px-3.5 border-b flex items-center justify-between"
          style={{ borderColor: "var(--border-soft)" }}
        >
          <div className="h-3.5 w-44 rounded bg-black/10 dark:bg-white/10" />
          <div className="h-6 w-28 rounded bg-black/10 dark:bg-white/10" />
        </div>
        <div className="flex-1 flex items-center justify-center text-xs ui-muted">
          Memuat studio 3D kendaraan...
        </div>
        <div
          className="h-10 px-3.5 border-t flex items-center gap-1.5"
          style={{ borderColor: "var(--border-soft)" }}
        >
          <div className="h-6 w-16 rounded-lg bg-black/10 dark:bg-white/10" />
          <div className="h-6 w-16 rounded-lg bg-black/10 dark:bg-white/10" />
          <div className="h-6 w-16 rounded-lg bg-black/10 dark:bg-white/10" />
        </div>
      </div>
    ),
  }
);

interface ServisDetail {
  id: number;
  noInvoice: string;
  tanggalMasuk: string;
  tanggalSelesai: string | null;
  kilometerSaatServis: number;
  keluhan: string;
  catatanMekanik: string | null;
  status: string;
  stokTerpotong: boolean;
  subtotalJasa: string;
  subtotalSukuCadang: string;
  diskon: string;
  pajak: string;
  totalBiaya: string;
  mekanikId: number | null;
  pelanggan: { namaPelanggan: string; noHp: string; alamat: string | null };
  kendaraan: {
    id: number;
    platNomor: string;
    jenisKendaraan: "MOBIL" | "MOTOR";
    modelTipe: string;
    warna?: string | null;
    tahun?: number | null;
    merek: { namaMerek: string };
  };
  mekanik: { id: number; namaMekanik: string } | null;
  dibuatOleh: { namaLengkap: string };
  detailJasa: Array<{
    id: number;
    jasaServisId: number;
    qty: number;
    hargaSatuan: string;
    subtotal: string;
    catatan: string | null;
    jasaServis: {
      namaJasa: string;
      kodeJasa: string;
      estimasiMenit: number;
    };
  }>;
  detailSukuCadang: Array<{
    id: number;
    sukuCadangId: number;
    qty: number;
    hargaSatuan: string;
    subtotal: string;
    sukuCadang: {
      namaSukuCadang: string;
      kodeSku: string;
      satuan: string;
      stokSaatIni: number;
      lokasiRak: string | null;
    };
  }>;
  pembayaran: {
    id: number;
    noPembayaran: string;
    tanggalBayar: string;
    metodeBayar: string;
    totalTagihan: string;
    jumlahBayar: string;
    kembalian: string;
    noReferensi: string | null;
    kasir: { namaLengkap: string };
  } | null;
}

interface JasaOpt {
  id: number;
  namaJasa: string;
  jenisKendaraan: string;
  hargaJasa: string;
  estimasiMenit: number;
}

interface PartOpt {
  id: number;
  kodeSku: string;
  namaSukuCadang: string;
  hargaJual: string;
  stokSaatIni: number;
  satuan: string;
  lokasiRak: string | null;
}

interface MekanikOpt {
  id: number;
  namaMekanik: string;
  spesialisasi: string;
  status: string;
}

const QUICK_FINDINGS = [
  "Kampas rem depan tipis",
  "Oli mesin keruh",
  "Filter udara kotor",
  "CVT berdebu",
  "Freon AC berkurang",
  "Aki mulai lemah",
];

const WORKSHOP_STEPS = ["ANTRIAN", "DIPERIKSA", "DIKERJAKAN", "SELESAI"] as const;

export default function ServisDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [data, setData] = useState<ServisDetail | null>(null);
  const [role, setRole] = useState("");
  const [myMekanikId, setMyMekanikId] = useState<number | null>(null);
  const [jasaList, setJasaList] = useState<JasaOpt[]>([]);
  const [partList, setPartList] = useState<PartOpt[]>([]);
  const [mekanikList, setMekanikList] = useState<MekanikOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Editable fields
  const [keluhan, setKeluhan] = useState("");
  const [mekanikId, setMekanikId] = useState("");
  const [catatanMekanik, setCatatanMekanik] = useState("");
  const [kilometer, setKilometer] = useState("0");
  const [diskon, setDiskon] = useState("0");
  const [pajak, setPajak] = useState("0");
  const [editJasa, setEditJasa] = useState<
    Array<{
      jasaServisId: number;
      qty: number;
      hargaSatuan: number;
      catatan: string;
    }>
  >([]);
  const [editParts, setEditParts] = useState<
    Array<{ sukuCadangId: number; qty: number; hargaSatuan: number }>
  >([]);

  // Sticky Panel Kasir state
  const [metodeBayar, setMetodeBayar] = useState<
    "TUNAI" | "TRANSFER" | "QRIS" | "KARTU"
  >("TUNAI");
  const [jumlahBayar, setJumlahBayar] = useState("");
  const [noReferensi, setNoReferensi] = useState("");
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false);
  const [adminPayExpanded, setAdminPayExpanded] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#panel-kasir") {
      setAdminPayExpanded(true);
    }
  }, []);

  async function loadDetail() {
    setLoading(true);
    setError(null);
    try {
      const [meRes, sRes, jRes, pRes, mRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/servis/${params.id}`),
        fetch("/api/jasa-servis?aktif=true"),
        fetch("/api/suku-cadang?aktif=true"),
        fetch("/api/mekanik"),
      ]);
      const [meJson, sJson, jJson, pJson, mJson] = await Promise.all([
        meRes.json(),
        sRes.json(),
        jRes.json(),
        pRes.json(),
        mRes.ok ? mRes.json() : Promise.resolve({ data: [] }),
      ]);
      setRole(meJson.user?.role || "");
      setMyMekanikId(meJson.user?.mekanikId ?? null);
      setJasaList(jJson.data || []);
      setPartList(pJson.data || []);
      setMekanikList(
        (mJson.data || []).filter((x: MekanikOpt) => x.status !== "NONAKTIF")
      );
      if (sRes.ok && sJson.data) {
        const d: ServisDetail = sJson.data;
        setData(d);
        setKeluhan(d.keluhan);
        setMekanikId(d.mekanikId ? String(d.mekanikId) : "");
        setCatatanMekanik(d.catatanMekanik || "");
        setKilometer(String(d.kilometerSaatServis));
        setDiskon(String(Number(d.diskon)));
        setPajak(String(Number(d.pajak)));
        setEditJasa(
          d.detailJasa.map((x) => ({
            jasaServisId: x.jasaServisId,
            qty: x.qty,
            hargaSatuan: Number(x.hargaSatuan),
            catatan: x.catatan || "",
          }))
        );
        setEditParts(
          d.detailSukuCadang.map((x) => ({
            sukuCadangId: x.sukuCadangId,
            qty: x.qty,
            hargaSatuan: Number(x.hargaSatuan),
          }))
        );
        setJumlahBayar(String(Number(d.totalBiaya)));
      } else if (!sRes.ok && sRes.status !== 404) {
        setError(sJson.error || "Gagal memuat detail servis.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat detail servis."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [params.id]);

  const compatibleJasaList = useMemo(() => {
    if (!data) return jasaList;
    const filtered = jasaList.filter(
      (j) =>
        j.jenisKendaraan === "KEDUANYA" ||
        j.jenisKendaraan === data.kendaraan.jenisKendaraan
    );
    return filtered.length > 0 ? filtered : jasaList;
  }, [jasaList, data]);

  const liveSubtotalJasa = useMemo(
    () => editJasa.reduce((sum, item) => sum + item.qty * item.hargaSatuan, 0),
    [editJasa]
  );
  const liveSubtotalParts = useMemo(
    () => editParts.reduce((sum, item) => sum + item.qty * item.hargaSatuan, 0),
    [editParts]
  );
  const liveGross = liveSubtotalJasa + liveSubtotalParts;
  const liveTotalBiaya = useMemo(
    () =>
      Math.max(
        0,
        liveSubtotalJasa +
          liveSubtotalParts -
          Number(diskon || 0) +
          Number(pajak || 0)
      ),
    [liveSubtotalJasa, liveSubtotalParts, diskon, pajak]
  );
  const liveEstimasiMenit = useMemo(() => {
    return editJasa.reduce((sum, row) => {
      const found = jasaList.find((j) => j.id === row.jasaServisId);
      return sum + (found ? found.estimasiMenit * row.qty : 0);
    }, 0);
  }, [editJasa, jasaList]);

  async function updateServis(payload: Record<string, unknown>, msg: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/servis/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memperbarui servis");
      showToast(msg, "success");
      window.dispatchEvent(new Event("bf:stock-changed"));
      await loadDetail();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  function toggleQuickFinding(text: string) {
    const parts = catatanMekanik
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    const idx = parts.findIndex((p) => p.toLowerCase() === text.toLowerCase());
    if (idx >= 0) {
      parts.splice(idx, 1);
    } else {
      parts.push(text);
    }
    setCatatanMekanik(parts.join("; "));
  }

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-72 ui-soft animate-pulse" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 h-96 ui-card animate-pulse" />
          <div className="xl:col-span-4 h-96 ui-card animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 ui-card space-y-3">
        <p className="font-semibold">
          {error || "Data servis tidak ditemukan."}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {error && (
            <button
              type="button"
              onClick={loadDetail}
              className="min-h-[40px] px-4 py-1.5 ui-btn-soft text-xs font-semibold"
            >
              Coba Lagi
            </button>
          )}
          <Link
            href="/servis"
            className="text-sm font-semibold hover:underline inline-flex items-center gap-1.5"
            style={{ color: "var(--accent)" }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Kembali ke daftar servis
          </Link>
        </div>
      </div>
    );
  }

  const meta = STATUS_SERVIS_META[data.status] || {
    label: data.status,
    badgeClass: "ui-tag st-ANTRIAN",
  };
  const isAdmin = role === "ADMIN";
  const isKasir = role === "KASIR";
  const isAdminOrKasir = role === "ADMIN" || role === "KASIR";
  const isMekanik = role === "MEKANIK";
  const isAssignedToOtherMechanic =
    isMekanik && data.mekanikId !== null && data.mekanikId !== myMekanikId;
  const canMechanicClaim =
    isMekanik &&
    myMekanikId !== null &&
    data.mekanikId === null &&
    !["DIBAYAR", "BATAL"].includes(data.status);

  const canEditWorkOrder =
    !["DIBAYAR", "BATAL"].includes(data.status) &&
    (isAdminOrKasir ||
      (isMekanik && !isAssignedToOtherMechanic && myMekanikId !== null));

  const canEditItems = canEditWorkOrder && !data.stokTerpotong;
  const canEditPrices = isAdminOrKasir;
  const canPay =
    isAdminOrKasir && !["DIBAYAR", "BATAL"].includes(data.status);

  const displayedJasa = canEditItems ? liveSubtotalJasa : Number(data.subtotalJasa);
  const displayedPart = canEditItems ? liveSubtotalParts : Number(data.subtotalSukuCadang);
  const displayedGross = displayedJasa + displayedPart;
  const displayedTotal = canEditWorkOrder ? liveTotalBiaya : Number(data.totalBiaya);

  const bengkelName =
    process.env.NEXT_PUBLIC_BENGKEL_NAME || "Bengkel Faye";

  const waMessage = `Halo ${data.pelanggan.namaPelanggan}, info dari ${bengkelName}: kendaraan ${data.kendaraan.merek.namaMerek} ${data.kendaraan.modelTipe} (${data.kendaraan.platNomor}) dengan nomor servis ${data.noInvoice} saat ini berstatus *${meta.label}*. Total biaya: ${formatRupiah(displayedTotal)}. Terima kasih.`;
  const waUrl = buildWhatsAppUrl(data.pelanggan.noHp, waMessage);

  function buildFullUpdatePayload(extra: Record<string, unknown> = {}) {
    return {
      catatanMekanik,
      kilometerSaatServis: Number(kilometer || 0),
      ...(isAdminOrKasir
        ? {
            keluhan,
            mekanikId: mekanikId ? Number(mekanikId) : null,
            diskon: Number(diskon || 0),
            pajak: Number(pajak || 0),
          }
        : {}),
      ...(canEditItems
        ? { detailJasa: editJasa, detailSukuCadang: editParts }
        : {}),
      ...extra,
    };
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !canPay) return;
    setBusy(true);
    setError(null);
    try {
      // 1. Selaraskan perubahan terbaru (diskon, pajak, item, catatan) sebelum bayar
      let syncedTotal = displayedTotal;
      if (canEditWorkOrder) {
        const patchRes = await fetch(`/api/servis/${params.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildFullUpdatePayload()),
        });
        const patchJson = await patchRes.json();
        if (!patchRes.ok) {
          throw new Error(
            patchJson.error || "Gagal menyelaraskan rincian sebelum pembayaran"
          );
        }
        syncedTotal = Number(patchJson.data?.totalBiaya ?? displayedTotal);
      }

      const bayarFinal =
        metodeBayar === "TUNAI" ? Number(jumlahBayar || 0) : syncedTotal;
      if (metodeBayar === "TUNAI" && bayarFinal < syncedTotal) {
        throw new Error(
          `Jumlah uang diterima kurang dari total tagihan (${formatRupiah(syncedTotal)}).`
        );
      }

      // 2. Proses pembayaran lunas
      const payRes = await fetch("/api/pembayaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transaksiServisId: data.id,
          metodeBayar,
          jumlahBayar: bayarFinal,
          noReferensi,
        }),
      });
      const payJson = await payRes.json();
      if (!payRes.ok) {
        throw new Error(payJson.error || "Gagal memproses pembayaran");
      }
      showToast("Pembayaran lunas berhasil dicatat. Nota siap dicetak.", "success");
      await loadDetail();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses pembayaran";
      setError(message);
      showToast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  const curStepIdx =
    data.status === "DIBAYAR"
      ? 4
      : WORKSHOP_STEPS.indexOf(data.status as (typeof WORKSHOP_STEPS)[number]);
  const nextWorkshopStep =
    curStepIdx >= 0 && curStepIdx < WORKSHOP_STEPS.length - 1
      ? WORKSHOP_STEPS[curStepIdx + 1]
      : null;

  const cashDiff = Number(jumlahBayar || 0) - displayedTotal;
  const cashSuggestions = Array.from(
    new Set(
      [
        displayedTotal,
        Math.ceil(displayedTotal / 50000) * 50000,
        Math.ceil(displayedTotal / 100000) * 100000,
        Math.ceil(displayedTotal / 100000) * 100000 + 100000,
      ].filter((v) => v >= displayedTotal && v > 0)
    )
  ).slice(0, 4);

  const studioServiceItems: StudioServiceItem[] = canEditItems
    ? [
        ...editJasa.map((row, idx) => {
          const opt = jasaList.find((j) => j.id === row.jasaServisId);
          return {
            id: `jasa-${row.jasaServisId}-${idx}`,
            label: opt?.namaJasa || `Jasa #${row.jasaServisId}`,
            category: "jasa" as const,
            qty: row.qty,
            unit: "x",
            subtotal: row.qty * row.hargaSatuan,
          };
        }),
        ...editParts.map((row, idx) => {
          const opt = partList.find((p) => p.id === row.sukuCadangId);
          return {
            id: `part-${row.sukuCadangId}-${idx}`,
            label: opt?.namaSukuCadang || `Suku Cadang #${row.sukuCadangId}`,
            category: "part" as const,
            qty: row.qty,
            unit: opt?.satuan || "pcs",
            subtotal: row.qty * row.hargaSatuan,
          };
        }),
      ]
    : [
        ...data.detailJasa.map((d) => ({
          id: `dj-${d.id}`,
          label: d.jasaServis.namaJasa,
          category: "jasa" as const,
          qty: d.qty,
          unit: "x",
          subtotal: Number(d.subtotal),
        })),
        ...data.detailSukuCadang.map((d) => ({
          id: `dp-${d.id}`,
          label: d.sukuCadang.namaSukuCadang,
          category: "part" as const,
          qty: d.qty,
          unit: d.sukuCadang.satuan,
          subtotal: Number(d.subtotal),
        })),
      ];

  return (
    <div className="space-y-5 pb-8">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/servis"
            aria-label="Kembali ke daftar servis"
            className="ui-btn-soft min-w-[42px] min-h-[42px] flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs ui-muted font-tech truncate">
              {data.noInvoice} · Dibuat oleh {data.dibuatOleh.namaLengkap}
            </p>
            <h1 className="fluid-h1 font-bold truncate">
              Detail Servis{isKasir ? " & Panel Kasir" : ""}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canMechanicClaim && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                updateServis(
                  { mekanikId: myMekanikId, status: "DIPERIKSA" },
                  "Tugas servis berhasil Anda ambil."
                )
              }
              className="ui-btn-primary min-h-[42px] inline-flex items-center gap-2 px-4 text-xs"
            >
              <Hand className="w-4 h-4" aria-hidden="true" />
              Ambil Tugas Ini
            </button>
          )}
          {isAdminOrKasir && waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-btn-soft min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs"
              style={{ color: "var(--accent)" }}
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              WhatsApp
            </a>
          )}
          {isAdminOrKasir && (
            <Link
              href={`/servis/${data.id}/invoice`}
              className="ui-btn-soft min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Cetak Nota / Struk
            </Link>
          )}
        </div>
      </div>

      {isAssignedToOtherMechanic && (
        <div
          role="status"
          className="p-4 rounded-[14px] st-DIPERIKSA text-sm flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Servis ini sedang ditangani oleh{" "}
            <strong>{data.mekanik?.namaMekanik}</strong>. Anda hanya dapat melihat detailnya.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[14px] st-DANGER text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* 2-COLUMN SPLIT LAYOUT (8 cols Work Order + 4 cols Sticky Panel Kasir) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div
          className={`${
            isMekanik ? "xl:col-span-12" : "xl:col-span-8"
          } space-y-5 min-w-0`}
        >
          {/* 1. Vehicle Identity Card (Decluttered per Point #1) */}
          <section className="ui-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-[14px] ui-soft flex items-center justify-center shrink-0">
                  {data.kendaraan.jenisKendaraan === "MOTOR" ? (
                    <Bike className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <Car className="w-6 h-6" strokeWidth={1.8} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="ui-plate">{data.kendaraan.platNomor}</span>
                    <span className={meta.badgeClass}>{meta.label}</span>
                  </div>
                  <h2 className="text-lg font-bold tracking-tight">
                    {data.kendaraan.merek.namaMerek} {data.kendaraan.modelTipe}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs ui-muted">
                    <span className="font-tech font-medium">
                      {formatAngka(Number(kilometer || 0))} km
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Masuk: {formatTanggalWaktu(data.tanggalMasuk)}</span>
                    {liveEstimasiMenit > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          Est. {formatDurasiMenit(liveEstimasiMenit)}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span
                      className="font-medium"
                      style={
                        data.stokTerpotong
                          ? { color: "var(--accent)" }
                          : undefined
                      }
                    >
                      {data.stokTerpotong
                        ? "Stok sudah terpotong"
                        : "Stok belum dipotong"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-full sm:w-auto sm:min-w-[215px] space-y-1.5">
                {isAdminOrKasir && canEditWorkOrder ? (
                  <>
                    <label
                      htmlFor="detail-mekanik"
                      className="block text-xs font-semibold ui-muted"
                    >
                      Mekanik penanggung jawab
                    </label>
                    <select
                      id="detail-mekanik"
                      value={mekanikId}
                      onChange={(e) => setMekanikId(e.target.value)}
                      className="ui-input w-full px-3 h-[42px] py-2 text-xs font-semibold"
                    >
                      <option value="">-- Belum Ditugaskan --</option>
                      {mekanikList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.namaMekanik} (
                          {CAKUPAN_KENDARAAN_LABELS[m.spesialisasi] ||
                            m.spesialisasi}{" "}
                          · {STATUS_MEKANIK_META[m.status]?.label || m.status})
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <div className="ui-soft px-3.5 py-2.5 text-xs">
                    <p className="ui-muted font-medium">Mekanik bertugas</p>
                    <p className="text-sm font-semibold mt-0.5">
                      {data.mekanik?.namaMekanik || "Belum ditugaskan"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <VehicleStudioViewer
              jenisKendaraan={data.kendaraan.jenisKendaraan}
              merek={data.kendaraan.merek.namaMerek}
              modelTipe={data.kendaraan.modelTipe}
              platNomor={data.kendaraan.platNomor}
              warna={data.kendaraan.warna}
              tahun={data.kendaraan.tahun}
              showPrices={!isMekanik}
              serviceItems={studioServiceItems}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="ui-soft p-3.5 text-xs flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="ui-muted font-medium">
                    {isMekanik ? "Pemilik Kendaraan" : "Pelanggan & Kontak"}
                  </p>
                  <p className="text-sm font-semibold truncate">
                    {data.pelanggan.namaPelanggan}
                  </p>
                  {!isMekanik && (
                    <p className="font-tech ui-muted">{data.pelanggan.noHp}</p>
                  )}
                </div>
                <Link
                  href={`/kendaraan/${data.kendaraan.id}`}
                  className="ui-btn-ghost px-2.5 py-1.5 text-xs font-semibold shrink-0"
                  style={{ color: "var(--accent)" }}
                >
                  Riwayat Unit
                </Link>
              </div>

              <div className="ui-soft p-3.5 text-xs space-y-1">
                <label
                  htmlFor="detail-km"
                  className="ui-muted font-medium flex items-center gap-1.5"
                >
                  <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                  Kilometer saat servis (km)
                </label>
                <input
                  id="detail-km"
                  type="number"
                  min={0}
                  disabled={!canEditWorkOrder}
                  value={kilometer}
                  onChange={(e) => setKilometer(e.target.value)}
                  className="ui-input font-tech w-full px-3 min-h-[38px] text-sm font-semibold"
                />
              </div>
            </div>
          </section>

          {/* 2. Interactive 1-Click 4-Stage Workshop Stepper */}
          {canEditWorkOrder && (
            <section className="ui-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">
                    Progres Tahapan Servis (1-Klik)
                  </h2>
                  <p className="text-xs ui-muted mt-0.5">
                    Menekan tahap otomatis menyimpan rincian item dan catatan. Stok terpotong di tahap Selesai.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {nextWorkshopStep && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        updateServis(
                          buildFullUpdatePayload({ status: nextWorkshopStep }),
                          nextWorkshopStep === "SELESAI"
                            ? "Servis selesai dikerjakan. Stok suku cadang dipotong otomatis."
                            : `Status servis diubah ke ${STATUS_SERVIS_META[nextWorkshopStep]?.label}.`
                        )
                      }
                      className="ui-btn-primary px-4 min-h-[40px] text-xs"
                    >
                      Lanjut ke{" "}
                      {nextWorkshopStep === "SELESAI"
                        ? "Selesai"
                        : STATUS_SERVIS_META[nextWorkshopStep]?.label}
                    </button>
                  )}
                  {isAdmin && data.status === "SELESAI" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setReopenConfirmOpen(true)}
                      className="ui-btn-soft px-3.5 min-h-[40px] inline-flex items-center gap-1.5 text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Buka Ulang
                    </button>
                  )}
                  {isAdminOrKasir && !data.stokTerpotong && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setCancelConfirmOpen(true)}
                      className="ui-btn-soft px-3.5 min-h-[40px] text-xs"
                      style={{ color: "var(--st-danger-fg)" }}
                    >
                      Batalkan
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {WORKSHOP_STEPS.map((st, idx) => {
                  const isCurrent = data.status === st;
                  const isDone = curStepIdx > idx;
                  const stateCls = isCurrent
                    ? "is-current"
                    : isDone
                      ? "is-done"
                      : "is-idle";
                  const disabled =
                    busy || isCurrent || (data.stokTerpotong && st !== "SELESAI");

                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={disabled}
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() =>
                        updateServis(
                          buildFullUpdatePayload({ status: st }),
                          st === "SELESAI"
                            ? "Servis selesai dikerjakan. Stok suku cadang berhasil dipotong otomatis."
                            : `Status servis diubah ke ${STATUS_SERVIS_META[st]?.label}.`
                        )
                      }
                      className={`stepper-node ${stateCls} border px-3 py-2.5 rounded-[12px] text-left flex items-center gap-2.5 min-h-[50px] disabled:opacity-65`}
                    >
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: "rgba(255,255,255,0.18)" }}
                      >
                        {isDone ? (
                          <Check className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden="true" />
                        ) : (
                          <span className="font-tech text-[11px] font-bold">
                            {idx + 1}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-bold leading-tight truncate">
                          {st === "SELESAI"
                            ? "Selesai"
                            : STATUS_SERVIS_META[st]?.label}
                        </span>
                        <span className="block text-[10px] opacity-80 truncate">
                          {isDone
                            ? "Selesai"
                            : isCurrent
                              ? "Tahap aktif"
                              : "Klik pindah"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. Rincian Jasa & Suku Cadang */}
          <section className="ui-card p-5 sm:p-6 space-y-6">
            {/* Jasa */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold">Rincian Jasa Servis</h2>
                {canEditItems && compatibleJasaList.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditJasa([
                        ...editJasa,
                        {
                          jasaServisId: compatibleJasaList[0].id,
                          qty: 1,
                          hargaSatuan: Number(compatibleJasaList[0].hargaJasa),
                          catatan: "",
                        },
                      ])
                    }
                    className="ui-btn-soft min-h-[38px] inline-flex items-center gap-1.5 px-3 text-xs"
                    style={{ color: "var(--accent)" }}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah Jasa
                  </button>
                )}
              </div>

              {canEditItems ? (
                <div className="space-y-2.5">
                  {editJasa.length === 0 ? (
                    <p className="text-xs ui-muted ui-soft p-4 text-center">
                      Belum ada jasa servis ditambahkan.
                    </p>
                  ) : (
                    editJasa.map((row, idx) => (
                      <div key={idx} className="ui-soft p-3 space-y-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-12 sm:col-span-6">
                            <SearchableSelect
                              ariaLabel={`Jasa servis baris ${idx + 1}`}
                              value={String(row.jasaServisId)}
                              onChange={(val) => {
                                const chosen = jasaList.find(
                                  (j) => j.id === Number(val)
                                );
                                const next = [...editJasa];
                                next[idx] = {
                                  ...row,
                                  jasaServisId: Number(val),
                                  hargaSatuan: chosen
                                    ? Number(chosen.hargaJasa)
                                    : 0,
                                };
                                setEditJasa(next);
                              }}
                              searchPlaceholder="Cari jasa servis..."
                              options={compatibleJasaList.map((j) => ({
                                value: String(j.id),
                                label: j.namaJasa,
                                sublabel: `~${j.estimasiMenit} mnt`,
                                badge: formatRupiah(j.hargaJasa),
                              }))}
                            />
                          </div>
                          <input
                            aria-label={`Qty jasa baris ${idx + 1}`}
                            type="number"
                            min={1}
                            value={row.qty}
                            onChange={(e) => {
                              const next = [...editJasa];
                              next[idx] = {
                                ...row,
                                qty: Math.max(1, Number(e.target.value)),
                              };
                              setEditJasa(next);
                            }}
                            className="ui-input col-span-4 sm:col-span-2 min-h-[44px] px-2 text-sm text-center font-tech"
                          />
                          {canEditPrices ? (
                            <input
                              aria-label={`Harga jasa baris ${idx + 1}`}
                              type="number"
                              min={0}
                              value={row.hargaSatuan}
                              onChange={(e) => {
                                const next = [...editJasa];
                                next[idx] = {
                                  ...row,
                                  hargaSatuan: Number(e.target.value),
                                };
                                setEditJasa(next);
                              }}
                              className="ui-input col-span-6 sm:col-span-3 min-h-[44px] px-2.5 text-sm text-right font-tech"
                            />
                          ) : (
                            <div className="col-span-6 sm:col-span-3 min-h-[44px] px-3 ui-card text-xs ui-muted flex items-center justify-center">
                              Tarif katalog
                            </div>
                          )}
                          <button
                            type="button"
                            aria-label={`Hapus jasa baris ${idx + 1}`}
                            onClick={() =>
                              setEditJasa(editJasa.filter((_, i) => i !== idx))
                            }
                            className="ui-btn-ghost col-span-2 sm:col-span-1 min-h-[44px] flex items-center justify-center"
                            style={{ color: "var(--st-danger-fg)" }}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <input
                          aria-label={`Catatan jasa baris ${idx + 1}`}
                          type="text"
                          value={row.catatan}
                          onChange={(e) => {
                            const next = [...editJasa];
                            next[idx] = { ...row, catatan: e.target.value };
                            setEditJasa(next);
                          }}
                          placeholder="Catatan singkat pekerjaan jasa (opsional)..."
                          className="ui-input w-full min-h-[36px] px-3 py-1.5 text-xs"
                        />
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-[12px] border ui-divider">
                  <table className="w-full text-sm text-left">
                    <thead
                      className="text-xs ui-muted border-b ui-divider"
                      style={{ background: "var(--bg-soft)" }}
                    >
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Jasa</th>
                        <th className="px-4 py-2.5 text-center font-semibold">
                          Qty
                        </th>
                        {!isMekanik && (
                          <>
                            <th className="px-4 py-2.5 text-right font-semibold">
                              Harga
                            </th>
                            <th className="px-4 py-2.5 text-right font-semibold">
                              Subtotal
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y ui-divider">
                      {data.detailJasa.length === 0 ? (
                        <tr>
                          <td
                            colSpan={isMekanik ? 2 : 4}
                            className="px-4 py-5 text-center text-xs ui-muted"
                          >
                            Tidak ada jasa servis.
                          </td>
                        </tr>
                      ) : (
                        data.detailJasa.map((item) => (
                          <tr key={item.id} className="ui-table-row">
                            <td className="px-4 py-2.5">
                              <p className="font-semibold">
                                {item.jasaServis.namaJasa}
                              </p>
                              {item.catatan && (
                                <p className="text-xs ui-muted">{item.catatan}</p>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-center font-tech">
                              {item.qty}
                            </td>
                            {!isMekanik && (
                              <>
                                <td className="px-4 py-2.5 text-right font-tech ui-muted">
                                  {formatRupiah(item.hargaSatuan)}
                                </td>
                                <td className="px-4 py-2.5 text-right font-bold font-tech">
                                  {formatRupiah(item.subtotal)}
                                </td>
                              </>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Suku Cadang */}
            <div className="pt-5 border-t ui-divider">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold">
                  Rincian Pemakaian Suku Cadang
                </h2>
                {canEditItems && partList.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditParts([
                        ...editParts,
                        {
                          sukuCadangId: partList[0].id,
                          qty: 1,
                          hargaSatuan: Number(partList[0].hargaJual),
                        },
                      ])
                    }
                    className="ui-btn-soft min-h-[38px] inline-flex items-center gap-1.5 px-3 text-xs"
                    style={{ color: "var(--accent)" }}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah
                    Suku Cadang
                  </button>
                )}
              </div>

              {canEditItems ? (
                <div className="space-y-2.5">
                  {editParts.length === 0 ? (
                    <p className="text-xs ui-muted ui-soft p-4 text-center">
                      Belum ada suku cadang ditambahkan.
                    </p>
                  ) : (
                    editParts.map((row, idx) => {
                      const partInfo = partList.find(
                        (p) => p.id === row.sukuCadangId
                      );
                      return (
                        <div key={idx} className="ui-soft p-3 space-y-1.5">
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-12 sm:col-span-6">
                              <SearchableSelect
                                ariaLabel={`Suku cadang baris ${idx + 1}`}
                                value={String(row.sukuCadangId)}
                                onChange={(val) => {
                                  const chosen = partList.find(
                                    (p) => p.id === Number(val)
                                  );
                                  const next = [...editParts];
                                  next[idx] = {
                                    ...row,
                                    sukuCadangId: Number(val),
                                    hargaSatuan: chosen
                                      ? Number(chosen.hargaJual)
                                      : 0,
                                  };
                                  setEditParts(next);
                                }}
                                searchPlaceholder="Cari SKU, nama, atau lokasi rak..."
                                options={partList.map((p) => ({
                                  value: String(p.id),
                                  label: p.namaSukuCadang,
                                  sublabel: `${p.kodeSku}${p.lokasiRak ? ` · Rak ${p.lokasiRak}` : ""}`,
                                  badge: `Stok ${p.stokSaatIni} ${p.satuan}`,
                                }))}
                              />
                            </div>
                            <input
                              aria-label={`Qty suku cadang baris ${idx + 1}`}
                              type="number"
                              min={1}
                              value={row.qty}
                              onChange={(e) => {
                                const next = [...editParts];
                                next[idx] = {
                                  ...row,
                                  qty: Math.max(1, Number(e.target.value)),
                                };
                                setEditParts(next);
                              }}
                              className="ui-input col-span-4 sm:col-span-2 min-h-[44px] px-2 text-sm text-center font-tech"
                            />
                            {canEditPrices ? (
                              <input
                                aria-label={`Harga suku cadang baris ${idx + 1}`}
                                type="number"
                                min={0}
                                value={row.hargaSatuan}
                                onChange={(e) => {
                                  const next = [...editParts];
                                  next[idx] = {
                                    ...row,
                                    hargaSatuan: Number(e.target.value),
                                  };
                                  setEditParts(next);
                                }}
                                className="ui-input col-span-6 sm:col-span-3 min-h-[44px] px-2.5 text-sm text-right font-tech"
                              />
                            ) : (
                              <div className="col-span-6 sm:col-span-3 min-h-[44px] px-3 ui-card text-xs ui-muted flex items-center justify-center">
                                Harga katalog
                              </div>
                            )}
                            <button
                              type="button"
                              aria-label={`Hapus suku cadang baris ${idx + 1}`}
                              onClick={() =>
                                setEditParts(
                                  editParts.filter((_, i) => i !== idx)
                                )
                              }
                              className="ui-btn-ghost col-span-2 sm:col-span-1 min-h-[44px] flex items-center justify-center"
                              style={{ color: "var(--st-danger-fg)" }}
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                          {partInfo && (
                            <p className="text-[11px] ui-muted flex flex-wrap items-center gap-3 px-1">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3" aria-hidden="true" />
                                Rak: <strong>{partInfo.lokasiRak || "-"}</strong>
                              </span>
                              <span>
                                Stok tersedia:{" "}
                                <strong
                                  className="font-tech"
                                  style={{
                                    color:
                                      partInfo.stokSaatIni < row.qty
                                        ? "var(--st-danger-fg)"
                                        : "var(--accent)",
                                  }}
                                >
                                  {partInfo.stokSaatIni} {partInfo.satuan}
                                </strong>
                              </span>
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-[12px] border ui-divider">
                  <table className="w-full text-sm text-left">
                    <thead
                      className="text-xs ui-muted border-b ui-divider"
                      style={{ background: "var(--bg-soft)" }}
                    >
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">
                          Suku Cadang
                        </th>
                        <th className="px-4 py-2.5 font-semibold">Rak</th>
                        <th className="px-4 py-2.5 text-center font-semibold">
                          Qty
                        </th>
                        {!isMekanik && (
                          <>
                            <th className="px-4 py-2.5 text-right font-semibold">
                              Harga
                            </th>
                            <th className="px-4 py-2.5 text-right font-semibold">
                              Subtotal
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y ui-divider">
                      {data.detailSukuCadang.length === 0 ? (
                        <tr>
                          <td
                            colSpan={isMekanik ? 3 : 5}
                            className="px-4 py-5 text-center text-xs ui-muted"
                          >
                            Tidak ada pemakaian suku cadang.
                          </td>
                        </tr>
                      ) : (
                        data.detailSukuCadang.map((item) => (
                          <tr key={item.id} className="ui-table-row">
                            <td className="px-4 py-2.5 font-semibold">
                              {item.sukuCadang.namaSukuCadang}{" "}
                              <span className="text-xs font-tech font-normal ui-muted">
                                ({item.sukuCadang.kodeSku})
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-xs ui-muted font-tech">
                              {item.sukuCadang.lokasiRak || "-"}
                            </td>
                            <td className="px-4 py-2.5 text-center font-tech">
                              {item.qty} {item.sukuCadang.satuan}
                            </td>
                            {!isMekanik && (
                              <>
                                <td className="px-4 py-2.5 text-right font-tech ui-muted">
                                  {formatRupiah(item.hargaSatuan)}
                                </td>
                                <td className="px-4 py-2.5 text-right font-bold font-tech">
                                  {formatRupiah(item.subtotal)}
                                </td>
                              </>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* 4. Keluhan & Temuan Mekanik Cepat */}
          <section className="ui-card p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold">
              Keluhan &amp; Temuan Mekanik Cepat
            </h2>

            {isAdminOrKasir && canEditWorkOrder ? (
              <div>
                <label
                  htmlFor="detail-keluhan"
                  className="block text-xs font-semibold ui-muted mb-1.5"
                >
                  Keluhan pelanggan
                </label>
                <textarea
                  id="detail-keluhan"
                  rows={2}
                  value={keluhan}
                  onChange={(e) => setKeluhan(e.target.value)}
                  className="ui-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            ) : (
              <div className="ui-soft p-3.5 text-sm">
                <p className="text-xs ui-muted font-semibold mb-1">
                  Keluhan pelanggan
                </p>
                <p>{data.keluhan}</p>
              </div>
            )}

            {canEditWorkOrder && (
              <div className="space-y-2">
                <p className="text-xs font-semibold ui-muted">
                  Ketuk chip temuan untuk menambahkan ke catatan teknis:
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_FINDINGS.map((chip) => {
                    const picked = catatanMekanik
                      .toLowerCase()
                      .includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        aria-pressed={picked}
                        onClick={() => toggleQuickFinding(chip)}
                        className={`finding-chip ${
                          picked ? "is-picked" : ""
                        } px-3 min-h-[38px] text-xs inline-flex items-center gap-1.5`}
                      >
                        <span>{picked ? "✓" : "+"}</span>
                        <span>{chip}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="detail-catatan"
                className="block text-xs font-semibold ui-muted mb-1.5"
              >
                Catatan / temuan mekanik &amp; rekomendasi servis berikutnya
              </label>
              <textarea
                id="detail-catatan"
                rows={3}
                disabled={!canEditWorkOrder}
                value={catatanMekanik}
                onChange={(e) => setCatatanMekanik(e.target.value)}
                placeholder="Catat hasil pemeriksaan atau rekomendasi servis berikutnya..."
                className="ui-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {canEditWorkOrder && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    updateServis(
                      buildFullUpdatePayload(),
                      "Perubahan servis berhasil disimpan."
                    )
                  }
                  className="ui-btn-primary min-h-[44px] inline-flex items-center gap-2 px-5 text-sm"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  {busy ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: STICKY RINGKASAN BIAYA / PANEL KASIR (Hidden from Mekanik) */}
        {!isMekanik && (
          <aside
            id="panel-kasir"
            className="xl:col-span-4 xl:sticky xl:top-24 space-y-4"
            aria-label={isKasir ? "Panel pembayaran kasir" : "Ringkasan biaya servis"}
          >
            <div className="ui-card p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold tracking-tight">
                    {isKasir
                      ? "Panel Kasir"
                      : isAdmin
                        ? "Ringkasan Biaya & Pembayaran"
                        : "Ringkasan Biaya"}
                  </h2>
                  <p className="font-tech text-xs ui-muted mt-0.5">
                    {data.noInvoice} · {data.kendaraan.platNomor}
                  </p>
                </div>
                <span
                  className={`ui-tag ${
                    data.pembayaran ? "st-DIBAYAR" : "st-SELESAI"
                  }`}
                >
                  {data.pembayaran ? "Lunas" : "Belum Lunas"}
                </span>
              </div>

              {/* Cost Breakdown */}
              <div className="ui-soft p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="ui-muted">Subtotal jasa servis</span>
                  <strong className="font-tech font-semibold">
                    {formatRupiah(displayedJasa)}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="ui-muted">Subtotal suku cadang</span>
                  <strong className="font-tech font-semibold">
                    {formatRupiah(displayedPart)}
                  </strong>
                </div>

                {isAdminOrKasir && canEditWorkOrder ? (
                  <div className="pt-2.5 border-t ui-divider space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="detail-diskon"
                          className="ui-muted font-medium"
                        >
                          Diskon (Rp)
                        </label>
                        <div className="flex items-center gap-1">
                          {[0, 5, 10].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() =>
                                setDiskon(
                                  String(Math.round((displayedGross * pct) / 100))
                                )
                              }
                              className="ui-btn-ghost px-2 py-0.5 text-[11px] font-tech"
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        id="detail-diskon"
                        type="number"
                        min={0}
                        value={diskon}
                        onChange={(e) => setDiskon(e.target.value)}
                        className="ui-input font-tech w-full px-3 min-h-[38px] text-xs text-right font-semibold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="detail-pajak"
                        className="block ui-muted font-medium"
                      >
                        Pajak / PPN (Rp)
                      </label>
                      <input
                        id="detail-pajak"
                        type="number"
                        min={0}
                        value={pajak}
                        onChange={(e) => setPajak(e.target.value)}
                        className="ui-input font-tech w-full px-3 min-h-[38px] text-xs text-right font-semibold"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {Number(data.diskon) > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="ui-muted">Diskon</span>
                        <strong className="font-tech">
                          - {formatRupiah(data.diskon)}
                        </strong>
                      </div>
                    )}
                    {Number(data.pajak) > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="ui-muted">Pajak</span>
                        <strong className="font-tech">
                          {formatRupiah(data.pajak)}
                        </strong>
                      </div>
                    )}
                  </>
                )}

                <div className="pt-2.5 border-t ui-divider flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold">Total Tagihan</span>
                  <strong
                    className="font-tech text-xl font-bold tracking-tight"
                    style={{ color: "var(--accent)" }}
                  >
                    {formatRupiah(displayedTotal)}
                  </strong>
                </div>
              </div>

              {/* Payment Form OR Paid Receipt Summary */}
              {data.pembayaran ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-[12px] st-DIBAYAR space-y-2 text-xs">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Pembayaran Lunas Tercatat
                    </p>
                    <p className="font-tech text-sm font-bold">
                      {data.pembayaran.noPembayaran} ·{" "}
                      {METODE_BAYAR_LABELS[data.pembayaran.metodeBayar] ||
                        data.pembayaran.metodeBayar}
                    </p>
                    <p className="opacity-90">
                      Kasir: {data.pembayaran.kasir.namaLengkap} ·{" "}
                      {formatTanggalWaktu(data.pembayaran.tanggalBayar)}
                    </p>
                    {data.pembayaran.noReferensi && (
                      <p className="font-tech opacity-90">
                        Ref: {data.pembayaran.noReferensi}
                      </p>
                    )}
                    <div className="pt-2 border-t border-current/15 flex justify-between font-tech font-bold">
                      <span>Dibayar / Kembali</span>
                      <span>
                        {formatRupiah(data.pembayaran.jumlahBayar)} /{" "}
                        {formatRupiah(data.pembayaran.kembalian)}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/servis/${data.id}/invoice`}
                    className="ui-btn-primary w-full min-h-[46px] inline-flex items-center justify-center gap-2 text-sm"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    Cetak Nota / Struk
                  </Link>
                </div>
              ) : canPay ? (
                isAdmin && !adminPayExpanded ? (
                  <div className="space-y-3 pt-1">
                    <p className="text-xs ui-muted leading-relaxed">
                      Pembayaran umumnya diproses oleh Kasir. Buka form di bawah jika perlu membantu proses pembayaran.
                    </p>
                    <button
                      type="button"
                      aria-expanded={false}
                      onClick={() => setAdminPayExpanded(true)}
                      className="ui-btn-soft w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 text-xs"
                    >
                      <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Proses Pembayaran (Backup Kasir)</span>
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                  {isAdmin && (
                    <div className="flex items-center justify-between gap-2 pb-2 border-b ui-divider">
                      <span className="text-xs font-semibold ui-muted">
                        Mode Backup Kasir
                      </span>
                      <button
                        type="button"
                        onClick={() => setAdminPayExpanded(false)}
                        className="ui-btn-ghost px-2 py-1 text-xs ui-muted inline-flex items-center gap-1"
                      >
                        <span>Sembunyikan</span>
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {data.status !== "SELESAI" && (
                    <div
                      role="status"
                      className="p-3 rounded-[11px] st-DIPERIKSA text-xs flex items-start gap-2"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        Status masih <strong>{meta.label}</strong>. Memproses bayar akan otomatis memotong stok dan menandai servis lunas.
                      </span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-semibold">Metode Pembayaran</p>
                    <div
                      className="grid grid-cols-2 gap-2"
                      role="radiogroup"
                      aria-label="Pilih metode pembayaran"
                    >
                      {(
                        [
                          { id: "TUNAI", title: "Tunai", sub: "Hitung kembalian" },
                          { id: "QRIS", title: "QRIS", sub: "Scan instan" },
                          { id: "TRANSFER", title: "Transfer", sub: "Rekening bank" },
                          { id: "KARTU", title: "Debit / Kartu", sub: "Mesin EDC" },
                        ] as const
                      ).map((m) => {
                        const on = metodeBayar === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => {
                              setMetodeBayar(m.id);
                              if (m.id !== "TUNAI") {
                                setJumlahBayar(String(displayedTotal));
                              }
                            }}
                            className={`pay-card ${
                              on ? "is-picked" : ""
                            } px-3 py-2.5 text-left min-h-[48px]`}
                          >
                            <span className="block text-xs font-bold">
                              {m.title}
                            </span>
                            <span className="block text-[11px] opacity-80">
                              {m.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {metodeBayar === "TUNAI" ? (
                    <div className="space-y-2.5">
                      <label
                        htmlFor="pay-jumlah"
                        className="block text-xs font-semibold"
                      >
                        Uang Diterima (Rp)
                      </label>
                      <input
                        id="pay-jumlah"
                        type="number"
                        required
                        min={0}
                        value={jumlahBayar}
                        onChange={(e) => setJumlahBayar(e.target.value)}
                        className="ui-input font-tech w-full px-3.5 min-h-[44px] text-sm font-bold text-right"
                      />
                      {cashSuggestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {cashSuggestions.map((amt, i) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setJumlahBayar(String(amt))}
                              className={`${
                                Number(jumlahBayar) === amt
                                  ? "ui-chip-active"
                                  : "ui-btn-soft"
                              } px-2.5 py-1.5 text-[11px] font-tech`}
                            >
                              {i === 0 ? "Uang Pas" : formatRupiah(amt)}
                            </button>
                          ))}
                        </div>
                      )}
                      <div
                        className={`p-3.5 rounded-[11px] flex items-center justify-between text-xs font-semibold ${
                          cashDiff >= 0 ? "st-DIBAYAR" : "st-DANGER"
                        }`}
                      >
                        <span>
                          {cashDiff >= 0 ? "Kembalian pelanggan" : "Kurang bayar"}
                        </span>
                        <strong className="font-tech text-base font-bold">
                          {formatRupiah(Math.abs(cashDiff))}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <label
                        htmlFor="pay-ref"
                        className="block text-xs font-semibold"
                      >
                        No. Referensi / Bukti Bayar (Opsional)
                      </label>
                      <input
                        id="pay-ref"
                        value={noReferensi}
                        onChange={(e) => setNoReferensi(e.target.value)}
                        placeholder="Contoh: TRF-889210 / QRIS-123"
                        className="ui-input font-tech w-full px-3.5 min-h-[42px] text-xs"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      busy || (metodeBayar === "TUNAI" && cashDiff < 0)
                    }
                    className="ui-btn-primary w-full min-h-[48px] inline-flex items-center justify-center gap-2 text-sm"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    {busy
                      ? "Memproses..."
                      : `Selesaikan & Bayar (${formatRupiah(displayedTotal)})`}
                  </button>
                </form>
                )
              ) : (
                <p className="text-xs ui-muted text-center ui-soft p-3">
                  Transaksi ini berstatus {meta.label} dan tidak dapat dibayar.
                </p>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Dialog Konfirmasi Batalkan WO */}
      <ConfirmDialog
        open={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        onConfirm={() => {
          setCancelConfirmOpen(false);
          updateServis({ status: "BATAL" }, "Servis telah dibatalkan.");
        }}
        title="Batalkan Servis?"
        description={`Servis ${data.noInvoice} untuk kendaraan ${data.kendaraan.platNomor} akan ditandai Dibatalkan dan tidak dapat diubah lagi.`}
        confirmLabel="Ya, Batalkan"
        variant="danger"
        loading={busy}
      />

      {/* Dialog Konfirmasi Buka Ulang WO Selesai */}
      <ConfirmDialog
        open={reopenConfirmOpen}
        onClose={() => setReopenConfirmOpen(false)}
        onConfirm={() => {
          setReopenConfirmOpen(false);
          updateServis(
            { reopen: true },
            "Servis dibuka kembali ke status Dikerjakan dan stok suku cadang telah dikembalikan."
          );
        }}
        title="Buka Ulang Servis untuk Koreksi?"
        description={`Status ${data.noInvoice} akan dikembalikan menjadi Dikerjakan dan seluruh stok suku cadang yang terpotong akan dikembalikan ke gudang secara otomatis agar Anda dapat mengedit item.`}
        confirmLabel="Ya, Buka Ulang"
        variant="primary"
        loading={busy}
      />
    </div>
  );
}
