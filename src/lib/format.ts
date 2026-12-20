export function formatRupiah(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatTanggal(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatTanggalWaktu(
  date: Date | string | null | undefined
): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatAngka(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("id-ID").format(Number.isNaN(num) ? 0 : num);
}

export const STATUS_SERVIS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  ANTRIAN: {
    label: "Antrian",
    badgeClass: "ui-tag st-ANTRIAN",
  },
  DIPERIKSA: {
    label: "Diperiksa",
    badgeClass: "ui-tag st-DIPERIKSA",
  },
  DIKERJAKAN: {
    label: "Dikerjakan",
    badgeClass: "ui-tag st-DIKERJAKAN",
  },
  SELESAI: {
    label: "Selesai / Kasir",
    badgeClass: "ui-tag st-SELESAI",
  },
  DIBAYAR: {
    label: "Lunas",
    badgeClass: "ui-tag st-DIBAYAR",
  },
  BATAL: {
    label: "Dibatalkan",
    badgeClass: "ui-tag st-BATAL",
  },
};

export const TIPE_MUTASI_META: Record<
  string,
  { label: string; badgeClass: string; sign: string }
> = {
  MASUK_RESTOCK: {
    label: "Restock Masuk",
    badgeClass: "ui-tag st-DIBAYAR",
    sign: "+",
  },
  KELUAR_SERVIS: {
    label: "Keluar Servis",
    badgeClass: "ui-tag st-DIPERIKSA",
    sign: "-",
  },
  PENYESUAIAN_OPNAME: {
    label: "Stock Opname",
    badgeClass: "ui-tag st-DIKERJAKAN",
    sign: "±",
  },
  RETUR: {
    label: "Retur Supplier",
    badgeClass: "ui-tag st-DANGER",
    sign: "-",
  },
};

export const CAKUPAN_KENDARAAN_LABELS: Record<string, string> = {
  MOBIL: "Mobil",
  MOTOR: "Motor",
  KEDUANYA: "Mobil & Motor",
};

export const STATUS_MEKANIK_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  TERSEDIA: {
    label: "Tersedia",
    badgeClass: "ui-tag st-DIBAYAR",
  },
  SIBUK: {
    label: "Sibuk",
    badgeClass: "ui-tag st-DIPERIKSA",
  },
  NONAKTIF: {
    label: "Nonaktif",
    badgeClass: "ui-tag st-BATAL",
  },
};

export const METODE_BAYAR_LABELS: Record<string, string> = {
  TUNAI: "Tunai",
  TRANSFER: "Transfer Bank",
  QRIS: "QRIS",
  KARTU: "Kartu Debit / Kredit",
};

export function formatDurasiMenit(menit: number | null | undefined): string {
  const m = Math.round(Number(menit ?? 0));
  if (!m || m <= 0) return "-";
  const jam = Math.floor(m / 60);
  const sisa = m % 60;
  if (jam === 0) return `${sisa} mnt`;
  if (sisa === 0) return `${jam} jam`;
  return `${jam} jam ${sisa} mnt`;
}

export function getWibDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8) return null;
  let normalized = digits;
  if (normalized.startsWith("0")) {
    normalized = `62${normalized.slice(1)}`;
  } else if (!normalized.startsWith("62")) {
    normalized = `62${normalized}`;
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function generateCode(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
