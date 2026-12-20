# Bengkel Prima AutoCare — Sistem Manajemen Bengkel (16 Tabel PostgreSQL)

Website manajemen bengkel **Mobil & Motor (Umum)** berbasis **Next.js (App Router, TypeScript, Tailwind CSS) + Prisma ORM + PostgreSQL Cloud**.

## Fitur Utama
- **Multi-Role RBAC (4 Role):** Admin, Kasir / Service Advisor, Mekanik (paperless), dan Staff Gudang.
- **Skema Database Tepat 16 Tabel Ternormalisasi:**
  - **Akses & SDM (3):** `roles`, `users`, `mekanik`
  - **Pelanggan & Kendaraan (3):** `pelanggan`, `merek_kendaraan`, `kendaraan`
  - **Jasa, Servis & Pembayaran (6):** `kategori_jasa`, `jasa_servis`, `transaksi_servis`, `detail_servis_jasa`, `detail_servis_sukucadang`, `pembayaran`
  - **Suku Cadang & Stok (4):** `kategori_sukucadang`, `supplier`, `suku_cadang`, `mutasi_stok`
- **Alur Transaksi Servis Paperless & Pemotongan Stok Otomatis:**
  - Mekanik memantau tugas dan memperbarui progres (`ANTRIAN` → `DIPERIKSA` → `DIKERJAKAN` → `SELESAI`) langsung dari web tanpa kertas SPK.
  - Stok suku cadang divalidasi dan dipotong otomatis secara atomik & idempotent saat status mencapai `SELESAI` / `DIBAYAR`, sekaligus mencatat kartu `mutasi_stok` (`KELUAR_SERVIS`) dan memperbarui kilometer terakhir kendaraan.
- **Pembayaran Lunas & Cetak Nota/Invoice:** Mendukung Tunai, Transfer, QRIS, Kartu + halaman Invoice siap print/PDF dari browser.
- **Manajemen Gudang:** Master suku cadang, supplier, restock masuk, stock opname, retur, dan peringatan stok menipis.
- **Dashboard Analitik & Laporan Export CSV:** Omzet harian/bulanan, grafik tren 7 hari, laporan pendapatan, kinerja mekanik, dan mutasi stok.

---

## Cara Menjalankan Project

### 1. Salin & Atur `.env` untuk PostgreSQL Cloud
Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi `DATABASE_URL` dan `DIRECT_URL` dari penyedia PostgreSQL Cloud Anda (**Supabase**, **Neon**, atau **Railway**):
- **Supabase:** `DATABASE_URL` menggunakan *Transaction Pooler* (port `6543` + `?pgbouncer=true`), sedangkan `DIRECT_URL` menggunakan *Direct Connection* (port `5432`).
- **Neon / Railway:** Anda dapat menggunakan connection string PostgreSQL SSL (`?sslmode=require`) pada `DATABASE_URL` dan `DIRECT_URL`.

### 2. Install Dependensi & Sinkronkan 16 Tabel ke PostgreSQL

```bash
npm install
npx prisma generate
npx prisma db push
```

*(Atau gunakan `npx prisma migrate dev --name init` jika ingin menyimpan histori file migrasi).*

### 3. Jalankan Seeder Data Demo

```bash
npm run db:seed
```

Seeder akan mengisi data contoh bengkel mobil & motor beserta **4 akun demo** (password semua akun: `bengkel123`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@bengkel.id` | `bengkel123` |
| **Kasir / Service Advisor** | `kasir@bengkel.id` | `bengkel123` |
| **Mekanik** | `mekanik@bengkel.id` | `bengkel123` |
| **Staff Gudang** | `gudang@bengkel.id` | `bengkel123` |

### 4. Jalankan Aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser Anda.
