# Panduan Desain Warna Bengkel Faye: Opsi A (Deep Ember) & Opsi B (Muted Copper)

Dokumen ini berisi spesifikasi token warna, gradasi, rasio kontras WCAG AA, serta potongan CSS & JSX siap pakai untuk menerapkan tema gelap bergaya **Smoked Graphite + Warm Ember** ke website Next.js Bengkel Faye (`e:\DB Bengkel`) tanpa merusak tema terang `Sage Teal` yang sudah ada.

---

## 1. Perbandingan Opsi A vs Opsi B

| Aspek | Opsi A: Deep Ember *(Rekomendasi)* | Opsi B: Muted Copper |
|---|---|---|
| Karakter visual | Bara gelap hangat, tenang, dewasa, paling adem untuk pemakaian kerja lama | Tembaga *matte* (anodized copper), sedikit lebih hangat seperti tooltip referensi |
| Warna aksen utama | `#C24D12` (gradasi `#C85214 -> #B4440D -> #9E3A0A`) | `#D47438` (gradasi `#DC7E42 -> #CC6B2E -> #BA5E24`) |
| Warna teks di tombol utama | Putih `#FFFFFF` | Hitam arang `#12100E` |
| Kontras tombol utama (WCAG AA) | **4.81:1 – 6.13:1 (PASS)** | **5.16:1 – 5.74:1 (PASS)** |
| Warna teks aksen di latar gelap | `#E58545` (**6.62:1 PASS**) | `#E28E56` (**6.80:1 PASS**) |
| Gradasi batang grafik 7 hari | `#E07A3A -> #B84710 -> rgba(124,45,18,0.16)` | `#E6955E -> #C6682D -> rgba(154,74,28,0.16)` |
| Latar & permukaan kartu | Smoked Graphite diagonal (`#0E0E10 -> #1A1A1D -> #232327`) + kartu `#1B1B1F -> #141417` | Sama (Smoked Graphite diagonal + kartu karbon matte) |
| Border input (WCAG AA) | `#868692` pada `#17171A` (**4.97:1 PASS**) | `#868692` pada `#17171A` (**4.97:1 PASS**) |

### Rasio Kontras Tambahan (Berlaku untuk Opsi A & B)
- Teks utama `#F5F5F7` pada `#17171A`: **16.43:1 (PASS AAA)**
- Teks sekunder `#A1A1AA` pada `#17171A`: **6.98:1 (PASS AA)**
- Tag `Selesai / Kasir`: `#F2A875` pada `#291A11` (**9.4:1+ PASS**)
- Tag `Lunas`: `#86EFAC` pada `#12261C` (**11.10:1 PASS**)
- Tag `Dikerjakan`: `#7DD3FC` pada `#122334` (**9.47:1 PASS**)
- Tag `Diperiksa`: `#F3D082` pada `#2A2112` (**11.5:1+ PASS**)
- Tag `Stok Menipis / Danger`: `#FDA4AF` pada `#2C141A` (**9.02:1 PASS**)

---

## 2. Aturan Pemakaian Warna (Agar Tidak Terlalu Terang)

Agar warna oranye/tembaga tetap elegan dan tidak "teriak" di atas latar gelap:
1. **Oranye/Tembaga solid (`.ui-btn-primary`) hanya untuk aksi utama**: `+ Servis Baru`, `Selesaikan & Bayar`, `Lanjut` / `Bayar`, `+ Tambah Suku Cadang`, `Export CSV`, dan `Simpan Perubahan`.
2. **Filter chip aktif dan tab gunakan `.ui-chip-active`** (isi transparan `--accent-soft` + teks `--accent-soft-fg` + border `1px solid var(--accent)`), bukan blok oranye solid. Terapkan pada filter Dashboard (`Aktif`, `Siap Bayar`, `Mobil`, `Motor`, `Semua`), filter status di `/servis`, tombol `Papan Antrian / Daftar Tabel`, dan filter `Hanya Stok Menipis`.
3. **Menu sidebar aktif** menggunakan gradasi frosted graphite tipis (`rgba(255,255,255,0.11) -> rgba(255,255,255,0.03)`) dengan teks putih tajam, bukan blok oranye pekat.
4. **Latar belakang halaman** memakai gradasi diagonal Smoked Graphite + kilau ambien halus agar kartu terlihat berdimensi tanpa bayangan berlebihan.

---

## 3. Token CSS Siap Pakai (`src/app/globals.css`)

Pilih salah satu blok token di bawah ini (Opsi A atau Opsi B), atau masukkan keduanya sekaligus bila ingin menyediakan pemilih tema. Jika ingin langsung mengganti mode gelap yang ada saat ini, cukup ganti selector `[data-theme="ember"]` atau `[data-theme="copper"]` menjadi `[data-theme="dusk"]`.

### 3A. Opsi A: Deep Ember (Teks Tombol Putih)

```css
[data-theme="ember"] {
  --bg-canvas: #121214;
  --bg-canvas-layer:
    radial-gradient(ellipse 68% 45% at 82% 8%, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 64%),
    radial-gradient(ellipse 55% 40% at 15% 88%, rgba(194, 77, 18, 0.07) 0%, rgba(194, 77, 18, 0) 62%),
    linear-gradient(128deg, #0E0E10 0%, #1A1A1D 36%, #232327 54%, #131316 74%, #1C1C20 100%);
  --bg-surface: linear-gradient(162deg, #1B1B1F 0%, #141417 100%);
  --bg-surface-solid: #17171A;
  --bg-island: linear-gradient(180deg, #161619 0%, #111114 100%);
  --bg-soft: linear-gradient(180deg, #232328 0%, #1D1D21 100%);
  --bg-soft-solid: #202025;
  --bg-hero:
    radial-gradient(circle at 92% 14%, rgba(194, 77, 18, 0.14) 0%, rgba(194, 77, 18, 0) 50%),
    linear-gradient(155deg, #1E1E22 0%, #131316 100%);
  --bg-hero-solid: #17171A;
  --hero-fg: #F5F5F7;
  --hero-muted: #A1A1AA;
  --hero-chip: rgba(255, 255, 255, 0.06);

  --text-primary: #F5F5F7;
  --text-secondary: #A1A1AA;
  --border-soft: rgba(255, 255, 255, 0.075);
  --border-input: #868692;
  --border-hover: rgba(224, 122, 58, 0.34);

  --btn-sec-bg: #222227;
  --btn-sec-hover: #2B2B32;
  --btn-sec-fg: #E4E4E7;

  --accent: #C24D12;
  --accent-hover: #D95E1B;
  --accent-text: #E58545;
  --accent-grad: linear-gradient(135deg, #C85214 0%, #B4440D 58%, #9E3A0A 100%);
  --accent-hover-grad: linear-gradient(135deg, #D95E1B 0%, #C24D12 58%, #AD420C 100%);
  --accent-fg: #FFFFFF;
  --accent-soft: rgba(194, 77, 18, 0.16);
  --accent-soft-fg: #F2A875;

  --chart-jasa: #E07A3A;
  --chart-part: #F4F4F5;
  --chart-bar-top: #E07A3A;
  --chart-bar-mid: #B84710;
  --chart-bar-bot: rgba(124, 45, 18, 0.16);

  --sidebar-fg: #B4B4BC;
  --sidebar-muted: #A1A1AA;
  --sidebar-hover: rgba(255, 255, 255, 0.055);
  --sidebar-active-bg: linear-gradient(90deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.03) 100%);
  --sidebar-active-fg: #FFFFFF;
  --sidebar-active-border: rgba(255, 255, 255, 0.11);

  --st-antrian-bg: #25252B; --st-antrian-fg: #D4D4D8;
  --st-diperiksa-bg: #2A2112; --st-diperiksa-fg: #F3D082;
  --st-dikerjakan-bg: #122334; --st-dikerjakan-fg: #7DD3FC;
  --st-selesai-bg: #291A11; --st-selesai-fg: #F2A875;
  --st-dibayar-bg: #12261C; --st-dibayar-fg: #86EFAC;
  --st-batal-bg: rgba(161, 161, 170, 0.16); --st-batal-fg: #D4D4D8;
  --st-danger-bg: #2C141A; --st-danger-fg: #FDA4AF;
  --danger-solid: #DC2626;
  --danger-solid-hover: #B91C1C;

  --plate-bg: #0B0B0D;
  --plate-fg: #F5F5F7;
  --plate-border: rgba(255, 255, 255, 0.14);
  --row-hover: rgba(255, 255, 255, 0.032);
  --scrim: rgba(0, 0, 0, 0.72);
  --shadow-float: 0 20px 44px -18px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --shadow-card: 0 12px 28px -18px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  --shadow-card-hover: 0 16px 34px -16px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(224, 122, 58, 0.22);
}
```

### 3B. Opsi B: Muted Copper (Teks Tombol Gelap)

```css
[data-theme="copper"] {
  --bg-canvas: #121214;
  --bg-canvas-layer:
    radial-gradient(ellipse 68% 45% at 82% 8%, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 64%),
    radial-gradient(ellipse 55% 40% at 15% 88%, rgba(212, 116, 56, 0.07) 0%, rgba(212, 116, 56, 0) 62%),
    linear-gradient(128deg, #0E0E10 0%, #1A1A1D 36%, #232327 54%, #131316 74%, #1C1C20 100%);
  --bg-surface: linear-gradient(162deg, #1B1B1F 0%, #141417 100%);
  --bg-surface-solid: #17171A;
  --bg-island: linear-gradient(180deg, #161619 0%, #111114 100%);
  --bg-soft: linear-gradient(180deg, #232328 0%, #1D1D21 100%);
  --bg-soft-solid: #202025;
  --bg-hero:
    radial-gradient(circle at 92% 14%, rgba(212, 116, 56, 0.13) 0%, rgba(212, 116, 56, 0) 50%),
    linear-gradient(155deg, #1E1E22 0%, #131316 100%);
  --bg-hero-solid: #17171A;
  --hero-fg: #F5F5F7;
  --hero-muted: #A1A1AA;
  --hero-chip: rgba(255, 255, 255, 0.06);

  --text-primary: #F5F5F7;
  --text-secondary: #A1A1AA;
  --border-soft: rgba(255, 255, 255, 0.075);
  --border-input: #868692;
  --border-hover: rgba(212, 116, 56, 0.34);

  --btn-sec-bg: #222227;
  --btn-sec-hover: #2B2B32;
  --btn-sec-fg: #E4E4E7;

  --accent: #D47438;
  --accent-hover: #E58D54;
  --accent-text: #E28E56;
  --accent-grad: linear-gradient(135deg, #DC7E42 0%, #CC6B2E 58%, #BA5E24 100%);
  --accent-hover-grad: linear-gradient(135deg, #E58D54 0%, #D47438 58%, #C46429 100%);
  --accent-fg: #12100E;
  --accent-soft: rgba(212, 116, 56, 0.15);
  --accent-soft-fg: #F0B082;

  --chart-jasa: #E6955E;
  --chart-part: #F4F4F5;
  --chart-bar-top: #E6955E;
  --chart-bar-mid: #C6682D;
  --chart-bar-bot: rgba(154, 74, 28, 0.16);

  --sidebar-fg: #B4B4BC;
  --sidebar-muted: #A1A1AA;
  --sidebar-hover: rgba(255, 255, 255, 0.055);
  --sidebar-active-bg: linear-gradient(90deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.03) 100%);
  --sidebar-active-fg: #FFFFFF;
  --sidebar-active-border: rgba(255, 255, 255, 0.11);

  --st-antrian-bg: #25252B; --st-antrian-fg: #D4D4D8;
  --st-diperiksa-bg: #2A2112; --st-diperiksa-fg: #F3D082;
  --st-dikerjakan-bg: #122334; --st-dikerjakan-fg: #7DD3FC;
  --st-selesai-bg: #291B12; --st-selesai-fg: #F0B082;
  --st-dibayar-bg: #12261C; --st-dibayar-fg: #86EFAC;
  --st-batal-bg: rgba(161, 161, 170, 0.16); --st-batal-fg: #D4D4D8;
  --st-danger-bg: #2C141A; --st-danger-fg: #FDA4AF;
  --danger-solid: #DC2626;
  --danger-solid-hover: #B91C1C;

  --plate-bg: #0B0B0D;
  --plate-fg: #F5F5F7;
  --plate-border: rgba(255, 255, 255, 0.14);
  --row-hover: rgba(255, 255, 255, 0.032);
  --scrim: rgba(0, 0, 0, 0.72);
  --shadow-float: 0 20px 44px -18px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --shadow-card: 0 12px 28px -18px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  --shadow-card-hover: 0 16px 34px -16px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(212, 116, 56, 0.22);
}
```

---

## 4. Penyesuaian Kelas Utilitas di `src/app/globals.css`

Tambahkan/perbarui fallback berikut di blok `:root, [data-theme="sage"]` agar tema terang tetap berjalan mulus tanpa perubahan:

```css
:root,
[data-theme="sage"] {
  /* ...token sage yang sudah ada... */
  --bg-canvas-layer: none;
  --bg-surface-solid: #FFFFFF;
  --bg-soft-solid: #EAF1EE;
  --accent-text: #0F766E;
  --accent-grad: #0F766E;
  --accent-hover-grad: #0B5E58;
  --chart-bar-top: #5EEAD4;
  --chart-bar-mid: #2DD4BF;
  --chart-bar-bot: rgba(45, 212, 191, 0.45);
  --sidebar-active-border: transparent;
  --plate-border: transparent;
  --shadow-card: none;
}
```

Lalu perbarui kelas utilitas berikut di `src/app/globals.css` agar gradasi latar, kartu, tombol, dan chip aktif bekerja otomatis:

```css
.ui-canvas {
  background-color: var(--bg-canvas);
  background-image: var(--bg-canvas-layer, none);
  background-attachment: fixed;
  color: var(--text-primary);
}

.ui-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--r-card);
  box-shadow: var(--shadow-card, none);
  transition: transform 220ms var(--ease-fluid), border-color 200ms ease, box-shadow 220ms var(--ease-fluid);
}

.ui-soft {
  background: var(--bg-soft);
  border: 1px solid var(--border-soft);
  border-radius: var(--r-control);
}

.ui-thead {
  background: var(--bg-soft-solid, var(--bg-soft));
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-soft);
}

.ui-accent-text {
  color: var(--accent-text, var(--accent));
}

.ui-nav-btn {
  color: var(--sidebar-fg);
  border: 1px solid transparent;
  border-radius: var(--r-control);
  font-weight: 500;
  transition: background 180ms var(--ease-fluid), color 180ms ease, border-color 180ms ease;
}

.ui-nav-btn.is-active {
  background: var(--sidebar-active-bg);
  color: var(--sidebar-active-fg);
  border-color: var(--sidebar-active-border, transparent);
  font-weight: 600;
}

.ui-btn-primary {
  background: var(--accent-grad, var(--accent));
  color: var(--accent-fg);
  border: 1px solid transparent;
  border-radius: var(--r-control);
  font-weight: 600;
  transition: background 180ms var(--ease-fluid), transform 120ms ease, opacity 150ms ease;
}

.ui-btn-primary:hover:not(:disabled) {
  background: var(--accent-hover-grad, var(--accent-hover));
}

/* Filter chip & tab aktif yang lebih tenang (tidak terlalu ngejreng) */
.ui-chip-active {
  background: var(--accent-soft);
  color: var(--accent-soft-fg);
  border: 1px solid var(--accent);
  border-radius: var(--r-control);
  font-weight: 600;
  transition: background-color 160ms ease, border-color 160ms ease;
}

.ui-input {
  background: var(--bg-surface-solid, var(--bg-surface));
  color: var(--text-primary);
  border: 1px solid var(--border-input);
  border-radius: var(--r-control);
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.ui-plate {
  border: 1px solid var(--plate-border, transparent);
}

.step-seg {
  background: var(--bg-soft-solid, var(--bg-soft));
}

.step-seg.done {
  background: linear-gradient(90deg, var(--chart-bar-mid, var(--accent)), var(--chart-bar-top, var(--accent)));
}
```

> **Catatan kecil untuk `src/components/AppShell.tsx`:** pada `<header style={{ background: "var(--bg-canvas)" }}>`, sebaiknya ganti menjadi `background: "transparent"` agar gradasi diagonal Smoked Graphite di belakang Topbar mengambang (`.ui-float`) tetap terlihat menyatu mulus.

---

## 5. Gradasi Grafik 7 Hari & Ring Progres (`src/app/(app)/dashboard/page.tsx`)

### A. Batang Grafik 7 Hari (Efek Memudar Hangat ke Bawah)
Tambahkan `<defs>` di dalam `<svg>` grafik Hero pada `dashboard/page.tsx`, lalu ubah `fill` batang yang `day.total > 0` menjadi `"url(#emberBarGrad)"`:

```tsx
<defs>
  <linearGradient id="emberBarGrad" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor="var(--chart-bar-top)" />
    <stop offset="52%" stopColor="var(--chart-bar-mid)" />
    <stop offset="100%" stopColor="var(--chart-bar-bot)" />
  </linearGradient>
</defs>

{/* Pada elemen <rect> batang */}
<rect
  x={cx - 18}
  y={146 - barH}
  width={36}
  height={barH}
  rx={8}
  fill={day.total > 0 ? "url(#emberBarGrad)" : "rgba(255,255,255,0.14)"}
  opacity={opacity}
/>
```

### B. Ring Progres Penyelesaian
Tambahkan `<defs>` di dalam `<svg viewBox="0 0 120 120">` dan gunakan `stroke="url(#ringGrad)"`:

```tsx
<defs>
  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stopColor="var(--chart-bar-top)" />
    <stop offset="100%" stopColor="var(--chart-bar-mid)" />
  </linearGradient>
</defs>
<circle
  cx="60"
  cy="60"
  r="48"
  fill="none"
  stroke="var(--bg-soft-solid)"
  strokeWidth="11"
/>
<circle
  cx="60"
  cy="60"
  r="48"
  fill="none"
  stroke="url(#ringGrad)"
  strokeWidth="11"
  strokeLinecap="round"
  strokeDasharray={ringCirc}
  strokeDashoffset={ringOffset.toFixed(1)}
/>
```

---

## 6. Pilihan Cara Integrasi di Website Next.js

### Cara 1: Mengganti Mode Gelap Saat Ini (`Ocean Dusk` -> Opsi A atau B)
- Paling cepat dan tidak perlu mengubah struktur `localStorage`.
- Di `src/app/globals.css`, ganti isi blok `[data-theme="dusk"]` dengan isi blok **Opsi A (`ember`)** atau **Opsi B (`copper`)** dari Bagian 3.
- Di `src/components/ThemeProvider.tsx`, ubah label teks tombol toggle dari `"Ocean Dusk"` menjadi `"Deep Ember"` (atau `"Muted Copper"`).

### Cara 2: Menjadikan Opsi A / B sebagai Tema Default Website
1. Di `src/app/layout.tsx`, ubah nilai default `data-theme` dan `themeInitScript`:
   ```ts
   var t = (saved === "sage" || saved === "ember") ? saved : "ember";
   ```
   dan pada `<html lang="id" data-theme="ember" suppressHydrationWarning ...>`.
2. Di `src/components/ThemeProvider.tsx`, perbarui tipe & state awal:
   ```ts
   export type BengkelTheme = "ember" | "sage"; // atau "copper" | "sage"
   const [theme, setThemeState] = useState<BengkelTheme>("ember");
   ```
3. Pastikan halaman cetak nota (`src/app/(app)/servis/[id]/invoice/page.tsx`) tetap menggunakan kertas putih (`bg-white text-[#162524]`) agar hasil print A4 & struk thermal 80mm tetap hemat tinta.
