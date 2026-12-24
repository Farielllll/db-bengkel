# Bengkel Faye: Dashboard Web
Aplikasi web manajemen bengkel **Mobil & Motor** berbasis **Next.js 15 (App Router, TypeScript, Tailwind CSS v4) + Prisma ORM + PostgreSQL (Neon)** dengan visualisasi kendaraan **3D WebGL (Three.js)** dan sistem desain **Deep Ember (Mode Terang & Mode Gelap)**.

## Video Demo & Database Query
- **Link Video Demo & File Query SQL (`.sql`):** https://drive.google.com/drive/folders/11P5Z0Oli-YfslogCM6UMY5BJYQENNXjT

---

## Fitur Utama

### 1. Multi-Role RBAC & Privasi Data (4 Role)
Akses halaman, menu sidebar, pencarian cepat (`Ctrl+K`), dan respon API dipisahkan berdasarkan peran staf:

| Role | Hak Akses Utama | Pembatasan Privasi |
| :--- | :--- | :--- |
| **Administrator** | Akses penuh seluruh operasional, pengguna & mekanik, katalog & tarif, gudang, laporan, dan pembayaran cadangan (*backup kasir*) | Tidak ada |
| **Kasir / Service Advisor** | Dashboard Kasir, pendaftaran servis baru, antrian & detail servis, panel kasir (pembayaran + cetak nota/struk + WhatsApp), pelanggan, kendaraan, cek stok, laporan pendapatan | Tidak melihat harga beli modal (HPP), mutasi stok, supplier, dan pengguna |
| **Mekanik** | Dashboard Mekanik, klaim antrian menunggu mekanik, progres servis 1-klik (`Antrian → Diperiksa → Dikerjakan → Selesai`), riwayat teknis kendaraan, cek stok & lokasi rak | Tidak melihat menu Pelanggan, no HP/alamat pemilik, harga jasa/suku cadang, maupun panel pembayaran |
| **Staff Gudang** | Dashboard Gudang, persediaan suku cadang, mutasi stok (restok, stok opname, retur), supplier, kategori suku cadang, laporan mutasi stok | Tidak mengakses menu Servis, Pelanggan, Kendaraan, maupun laporan keuangan kasir |

### 2. Skema Database 16 Tabel Ternormalisasi (PostgreSQL + Prisma)
- **Akses & SDM (3 tabel):** `roles`, `users`, `mekanik`
- **Pelanggan & Kendaraan (3 tabel):** `pelanggan`, `merek_kendaraan`, `kendaraan`
- **Jasa, Servis & Pembayaran (6 tabel):** `kategori_jasa`, `jasa_servis`, `transaksi_servis`, `detail_servis_jasa`, `detail_servis_sukucadang`, `pembayaran`
- **Suku Cadang & Mutasi Stok (4 tabel):** `kategori_sukucadang`, `supplier`, `suku_cadang`, `mutasi_stok`

### 3. Alur Servis Paperless & Studio 3D Kendaraan
- **Papan Antrian & Daftar Tabel:** Memantau status servis real-time dengan progres 4 tahap dan pemotongan stok otomatis secara atomik saat status mencapai `SELESAI` / `DIBAYAR` (serta pengembalian stok otomatis jika Admin membuka ulang servis).
- **Interactive 3D Vehicle Studio (Three.js WebGL PBR):** Ditampilkan di halaman Detail Servis menggunakan *lazy loading* (`next/dynamic`), mendukung 9 tipe bodi kendaraan umum Indonesia (56 katalog model mobil & motor), warna cat otomatis dari data kendaraan, kontrol orbit 360° + zoom, 4 preset kamera, serta titik hotspot servis interaktif yang terhubung dengan daftar jasa & suku cadang.

### 4. Pembayaran, Cetak Nota/Struk & Integrasi WhatsApp
- **Metode Pembayaran:** Tunai (dengan kalkulasi kembalian & tombol nominal cepat), Transfer Bank, QRIS, dan Kartu Debit/Kredit.
- **Cetak Ganda:** Format **Nota A4** dan **Struk Thermal 80mm** siap cetak/PDF dari browser, plus tombol kirim ringkasan ke **WhatsApp** pelanggan.

### 5. Manajemen Gudang & Audit Stok Real-Time
- Peringatan stok menipis (`stokSaatIni <= stokMinimum`) tersinkronisasi real-time di sidebar dan topbar.
- Koreksi stok dapat dilakukan langsung dari modal **Edit Suku Cadang** maupun halaman **Mutasi Stok**, dan setiap perubahan saldo otomatis tercatat sebagai audit `PENYESUAIAN_OPNAME` (`Stok Opname`).

### 6. Laporan & Export CSV Aman
- Laporan **Pendapatan**, **Kinerja Mekanik**, dan **Mutasi Stok Gudang** dengan preset rentang tanggal 1-klik (`Hari Ini`, `7 Hari`, `Bulan Ini`, `30 Hari`, atau rentang kustom WIB) serta export CSV dengan proteksi *CSV Formula Injection*.

### 7. Sistem Desain Deep Ember & Aksesibilitas
- **Tema Terang (Warm Porcelain + Deep Ember)** dan **Tema Gelap (Smoked Graphite + Deep Ember)** dengan transisi *cross-fade* 280ms (`View Transitions API` + CSS fallback) dan dukungan `prefers-reduced-motion`.
- Navigasi keyboard penuh, *Command Palette* (`Ctrl+K`), sidebar *collapsible* dengan `aria-label`, dan layout responsif desktop hingga ponsel.

---

## Menjalankan Secara Lokal

### 1. Konfigurasi `.env`
Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi variabel koneksi PostgreSQL Cloud (**Neon** / **Supabase**) dan identitas bengkel:
- `DATABASE_URL`: Connection pooler URL (`?pgbouncer=true&sslmode=require`)
- `DIRECT_URL`: Direct connection URL (port `5432`) untuk `prisma db push` / migrasi
- `JWT_SECRET`: String acak minimal 32 karakter (wajib diisi di lingkungan produksi)
- `NEXT_PUBLIC_BENGKEL_NAME`, `NEXT_PUBLIC_BENGKEL_ADDRESS`, `NEXT_PUBLIC_BENGKEL_PHONE`
- `NEXT_PUBLIC_DEMO_MODE`: Set `"false"` di produksi bengkel nyata untuk menyembunyikan panel Akun Demo di halaman `/login`

### 2. Install Dependensi & Sinkronkan Database

```bash
npm install
npx prisma db push
```

### 3. Jalankan Seeder Data Awal

```bash
npm run db:seed
```

Seeder menyediakan 4 akun demo (password: `bengkel123`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@bengkel.id` | `bengkel123` |
| **Kasir / Advisor** | `kasir@bengkel.id` | `bengkel123` |
| **Mekanik** | `mekanik@bengkel.id` | `bengkel123` |
| **Staff Gudang** | `gudang@bengkel.id` | `bengkel123` |

### 4. Jalankan Server Pengembangan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Deploy ke Vercel
1. Hubungkan repository GitHub ke **Vercel → Add New Project**.
2. Import seluruh variabel dari `.env` ke **Project Settings → Environment Variables**.
3. Script `postinstall` dan `build` pada `package.json` sudah otomatis menjalankan `prisma generate && next build`.
4. *(Disarankan)* Atur **Project Settings → Functions → Function Region** ke **Singapore (`sin1`)** agar satu wilayah dengan database Neon (`ap-southeast-1`).
