-- Database Query for Bengkel Faye (Faye Auto Garage)
-- DBMS: PostgreSQL

-- 1. ENUM TYPES
CREATE TYPE "RoleName" AS ENUM ('ADMIN', 'KASIR', 'MEKANIK', 'GUDANG');
CREATE TYPE "JenisKendaraan" AS ENUM ('MOBIL', 'MOTOR');
CREATE TYPE "CakupanKendaraan" AS ENUM ('MOBIL', 'MOTOR', 'KEDUANYA');
CREATE TYPE "StatusMekanik" AS ENUM ('TERSEDIA', 'SIBUK', 'NONAKTIF');
CREATE TYPE "StatusServis" AS ENUM ('ANTRIAN', 'DIPERIKSA', 'DIKERJAKAN', 'SELESAI', 'DIBAYAR', 'BATAL');
CREATE TYPE "MetodeBayar" AS ENUM ('TUNAI', 'TRANSFER', 'QRIS', 'KARTU');
CREATE TYPE "TipeMutasiStok" AS ENUM ('MASUK_RESTOCK', 'KELUAR_SERVIS', 'PENYESUAIAN_OPNAME', 'RETUR');

-- 2. TABLES (16 TABLES)
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    nama_role "RoleName" NOT NULL UNIQUE,
    deskripsi VARCHAR(255),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    nama_lengkap VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    no_hp VARCHAR(25),
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE mekanik (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    kode_mekanik VARCHAR(30) NOT NULL UNIQUE,
    nama_mekanik VARCHAR(120) NOT NULL,
    spesialisasi "CakupanKendaraan" NOT NULL DEFAULT 'KEDUANYA',
    no_hp VARCHAR(25),
    status "StatusMekanik" NOT NULL DEFAULT 'TERSEDIA',
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pelanggan (
    id SERIAL PRIMARY KEY,
    kode_pelanggan VARCHAR(30) NOT NULL UNIQUE,
    nama_pelanggan VARCHAR(120) NOT NULL,
    no_hp VARCHAR(25) NOT NULL,
    email VARCHAR(150),
    alamat TEXT,
    catatan TEXT,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE merek_kendaraan (
    id SERIAL PRIMARY KEY,
    nama_merek VARCHAR(80) NOT NULL UNIQUE,
    jenis "CakupanKendaraan" NOT NULL DEFAULT 'KEDUANYA',
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE kendaraan (
    id SERIAL PRIMARY KEY,
    pelanggan_id INTEGER NOT NULL REFERENCES pelanggan(id) ON DELETE RESTRICT,
    merek_id INTEGER NOT NULL REFERENCES merek_kendaraan(id) ON DELETE RESTRICT,
    plat_nomor VARCHAR(20) NOT NULL UNIQUE,
    jenis_kendaraan "JenisKendaraan" NOT NULL,
    model_tipe VARCHAR(100) NOT NULL,
    tahun INTEGER,
    warna VARCHAR(40),
    no_rangka VARCHAR(60),
    no_mesin VARCHAR(60),
    kilometer_terakhir INTEGER NOT NULL DEFAULT 0 CHECK (kilometer_terakhir >= 0),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE kategori_jasa (
    id SERIAL PRIMARY KEY,
    nama_kategori VARCHAR(80) NOT NULL UNIQUE,
    deskripsi VARCHAR(255),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE jasa_servis (
    id SERIAL PRIMARY KEY,
    kategori_jasa_id INTEGER NOT NULL REFERENCES kategori_jasa(id) ON DELETE RESTRICT,
    kode_jasa VARCHAR(30) NOT NULL UNIQUE,
    nama_jasa VARCHAR(150) NOT NULL,
    jenis_kendaraan "CakupanKendaraan" NOT NULL DEFAULT 'KEDUANYA',
    harga_jasa NUMERIC(14,2) NOT NULL CHECK (harga_jasa >= 0),
    estimasi_menit INTEGER NOT NULL DEFAULT 30 CHECK (estimasi_menit > 0),
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transaksi_servis (
    id SERIAL PRIMARY KEY,
    no_invoice VARCHAR(40) NOT NULL UNIQUE,
    pelanggan_id INTEGER NOT NULL REFERENCES pelanggan(id) ON DELETE RESTRICT,
    kendaraan_id INTEGER NOT NULL REFERENCES kendaraan(id) ON DELETE RESTRICT,
    mekanik_id INTEGER REFERENCES mekanik(id) ON DELETE SET NULL,
    dibuat_oleh_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    tanggal_masuk TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tanggal_selesai TIMESTAMP(3),
    kilometer_saat_servis INTEGER NOT NULL DEFAULT 0 CHECK (kilometer_saat_servis >= 0),
    keluhan TEXT NOT NULL,
    catatan_mekanik TEXT,
    status "StatusServis" NOT NULL DEFAULT 'ANTRIAN',
    stok_terpotong BOOLEAN NOT NULL DEFAULT FALSE,
    subtotal_jasa NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (subtotal_jasa >= 0),
    subtotal_sukucadang NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (subtotal_sukucadang >= 0),
    diskon NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (diskon >= 0),
    pajak NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (pajak >= 0),
    total_biaya NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_biaya >= 0),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE detail_servis_jasa (
    id SERIAL PRIMARY KEY,
    transaksi_servis_id INTEGER NOT NULL REFERENCES transaksi_servis(id) ON DELETE CASCADE,
    jasa_servis_id INTEGER NOT NULL REFERENCES jasa_servis(id) ON DELETE RESTRICT,
    qty INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
    harga_satuan NUMERIC(14,2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
    catatan VARCHAR(255)
);

CREATE TABLE kategori_sukucadang (
    id SERIAL PRIMARY KEY,
    nama_kategori VARCHAR(80) NOT NULL UNIQUE,
    deskripsi VARCHAR(255),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE supplier (
    id SERIAL PRIMARY KEY,
    kode_supplier VARCHAR(30) NOT NULL UNIQUE,
    nama_supplier VARCHAR(150) NOT NULL,
    kontak_person VARCHAR(100),
    no_hp VARCHAR(25) NOT NULL,
    email VARCHAR(150),
    alamat TEXT,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE suku_cadang (
    id SERIAL PRIMARY KEY,
    kategori_id INTEGER NOT NULL REFERENCES kategori_sukucadang(id) ON DELETE RESTRICT,
    supplier_id INTEGER REFERENCES supplier(id) ON DELETE SET NULL,
    kode_sku VARCHAR(40) NOT NULL UNIQUE,
    nama_sukucadang VARCHAR(160) NOT NULL,
    satuan VARCHAR(25) NOT NULL DEFAULT 'PCS',
    harga_beli NUMERIC(14,2) NOT NULL CHECK (harga_beli >= 0),
    harga_jual NUMERIC(14,2) NOT NULL CHECK (harga_jual >= 0),
    stok_saat_ini INTEGER NOT NULL DEFAULT 0 CHECK (stok_saat_ini >= 0),
    stok_minimum INTEGER NOT NULL DEFAULT 5 CHECK (stok_minimum >= 0),
    lokasi_rak VARCHAR(40),
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE detail_servis_sukucadang (
    id SERIAL PRIMARY KEY,
    transaksi_servis_id INTEGER NOT NULL REFERENCES transaksi_servis(id) ON DELETE CASCADE,
    suku_cadang_id INTEGER NOT NULL REFERENCES suku_cadang(id) ON DELETE RESTRICT,
    qty INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
    harga_satuan NUMERIC(14,2) NOT NULL CHECK (harga_satuan >= 0),
    subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0)
);

CREATE TABLE pembayaran (
    id SERIAL PRIMARY KEY,
    transaksi_servis_id INTEGER NOT NULL UNIQUE REFERENCES transaksi_servis(id) ON DELETE RESTRICT,
    kasir_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    no_pembayaran VARCHAR(40) NOT NULL UNIQUE,
    tanggal_bayar TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    metode_bayar "MetodeBayar" NOT NULL,
    total_tagihan NUMERIC(14,2) NOT NULL CHECK (total_tagihan >= 0),
    jumlah_bayar NUMERIC(14,2) NOT NULL CHECK (jumlah_bayar >= total_tagihan),
    kembalian NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (kembalian >= 0),
    no_referensi VARCHAR(100),
    catatan VARCHAR(255),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE mutasi_stok (
    id SERIAL PRIMARY KEY,
    suku_cadang_id INTEGER NOT NULL REFERENCES suku_cadang(id) ON DELETE RESTRICT,
    supplier_id INTEGER REFERENCES supplier(id) ON DELETE SET NULL,
    transaksi_servis_id INTEGER REFERENCES transaksi_servis(id) ON DELETE SET NULL,
    dicatat_oleh_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    tipe_mutasi "TipeMutasiStok" NOT NULL,
    qty INTEGER NOT NULL,
    stok_sebelum INTEGER NOT NULL CHECK (stok_sebelum >= 0),
    stok_sesudah INTEGER NOT NULL CHECK (stok_sesudah >= 0),
    harga_satuan NUMERIC(14,2) CHECK (harga_satuan >= 0),
    no_referensi VARCHAR(100),
    catatan TEXT,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. SAMPLE DATA (MATCHING prisma/seed.ts)

INSERT INTO roles (id, nama_role, deskripsi) VALUES
(1, 'ADMIN', 'Akses penuh seluruh modul, manajemen pengguna, master data, dan laporan.'),
(2, 'KASIR', 'Kelola pelanggan, kendaraan, transaksi servis, pembayaran, dan cetak invoice.'),
(3, 'MEKANIK', 'Lihat tugas servis, perbarui progres pengerjaan, dan catat temuan teknis.'),
(4, 'GUDANG', 'Kelola supplier, master suku cadang, restock, stock opname, dan kartu stok.');

INSERT INTO users (id, role_id, nama_lengkap, email, password_hash, no_hp, aktif) VALUES
(1, 1, 'Budi Santoso', 'admin@bengkel.id', '$2a$10$demoHashAdminBengkel123', '081110001001', TRUE),
(2, 2, 'Siti Rahmawati', 'kasir@bengkel.id', '$2a$10$demoHashKasirBengkel123', '081110001002', TRUE),
(3, 3, 'Andi Prasetyo', 'mekanik@bengkel.id', '$2a$10$demoHashMekanikBengkel123', '081110001003', TRUE),
(4, 4, 'Rudi Hartono', 'gudang@bengkel.id', '$2a$10$demoHashGudangBengkel123', '081110001004', TRUE);

INSERT INTO mekanik (id, user_id, kode_mekanik, nama_mekanik, spesialisasi, no_hp, status) VALUES
(1, 3, 'MEK-001', 'Andi Prasetyo', 'KEDUANYA', '081110001003', 'TERSEDIA'),
(2, NULL, 'MEK-002', 'Dedi Kurniawan', 'MOBIL', '081220002002', 'SIBUK'),
(3, NULL, 'MEK-003', 'Fajar Nugroho', 'MOTOR', '081220002003', 'TERSEDIA');

INSERT INTO merek_kendaraan (id, nama_merek, jenis) VALUES
(1, 'Toyota', 'MOBIL'),
(2, 'Daihatsu', 'MOBIL'),
(3, 'Mitsubishi', 'MOBIL'),
(4, 'Honda', 'KEDUANYA'),
(5, 'Suzuki', 'KEDUANYA'),
(6, 'Yamaha', 'MOTOR'),
(7, 'Kawasaki', 'MOTOR');

INSERT INTO pelanggan (id, kode_pelanggan, nama_pelanggan, no_hp, email, alamat, catatan) VALUES
(1, 'PLG-0001', 'Hendra Wijaya', '081280001111', 'hendra.wijaya@mail.com', 'Jl. Kemang Raya No. 12, Jakarta Selatan', 'Pelanggan rutin servis berkala tiap 5.000 km'),
(2, 'PLG-0002', 'Dewi Lestari', '081380002222', 'dewi.lestari@mail.com', 'Jl. Fatmawati No. 45, Jakarta Selatan', NULL),
(3, 'PLG-0003', 'Reza Mahendra', '081580003333', NULL, 'Jl. TB Simatupang Kav. 9, Jakarta Selatan', NULL),
(4, 'PLG-0004', 'Nadia Putri', '081780004444', 'nadia.putri@mail.com', 'Jl. Cilandak KKO No. 27, Jakarta Selatan', NULL);

INSERT INTO kendaraan (id, pelanggan_id, merek_id, plat_nomor, jenis_kendaraan, model_tipe, tahun, warna, no_rangka, no_mesin, kilometer_terakhir) VALUES
(1, 1, 1, 'B 1428 KJS', 'MOBIL', 'Avanza Veloz 1.5 AT', 2022, 'Putih Mutiara', 'MHKM5EA3JNK014288', '2NR-VE-882190', 42500),
(2, 2, 4, 'B 4821 SXT', 'MOTOR', 'Vario 160 ABS', 2023, 'Hitam Doff', NULL, NULL, 12400),
(3, 3, 4, 'B 2910 PQR', 'MOBIL', 'HR-V E CVT', 2021, 'Abu-abu Metalik', NULL, NULL, 58300),
(4, 4, 6, 'B 6192 UYW', 'MOTOR', 'NMAX 155 Connected', 2024, 'Biru Matte', NULL, NULL, 6200);

INSERT INTO kategori_jasa (id, nama_kategori, deskripsi) VALUES
(1, 'Servis Berkala', 'Perawatan rutin & tune up'),
(2, 'Ganti Oli & Fluida', 'Penggantian oli mesin, gardan, rem'),
(3, 'Rem & Kaki-Kaki', 'Kampas rem, spooring, suspensi'),
(4, 'Kelistrikan & AC', 'Aki, dinamo, servis AC'),
(5, 'Mesin & CVT', 'Servis CVT, kopling, dan overhaul ringan');

INSERT INTO jasa_servis (id, kategori_jasa_id, kode_jasa, nama_jasa, jenis_kendaraan, harga_jasa, estimasi_menit) VALUES
(1, 1, 'JSA-001', 'Tune Up & Servis Berkala Mobil', 'MOBIL', 350000, 90),
(2, 1, 'JSA-002', 'Servis Ringan & Injeksi Motor', 'MOTOR', 85000, 45),
(3, 2, 'JSA-003', 'Jasa Ganti Oli Mesin Mobil', 'MOBIL', 75000, 30),
(4, 2, 'JSA-004', 'Jasa Ganti Oli Mesin & Gardan Motor', 'MOTOR', 25000, 20),
(5, 3, 'JSA-005', 'Ganti Kampas Rem Depan/Belakang Mobil', 'MOBIL', 150000, 60),
(6, 3, 'JSA-006', 'Ganti Kampas Rem Motor', 'MOTOR', 35000, 25),
(7, 5, 'JSA-007', 'Servis & Pembersihan CVT Motor Matic', 'MOTOR', 75000, 45),
(8, 4, 'JSA-008', 'Servis AC Mobil & Isi Freon', 'MOBIL', 275000, 75);

INSERT INTO kategori_sukucadang (id, nama_kategori, deskripsi) VALUES
(1, 'Oli & Pelumas', 'Oli mesin, oli gardan, minyak rem'),
(2, 'Filter', 'Filter oli, filter udara, filter kabin'),
(3, 'Sistem Rem', 'Kampas rem cakram & tromol'),
(4, 'Pengapian & Kelistrikan', 'Busi, aki, bohlam'),
(5, 'CVT & Transmisi', 'V-Belt, roller, kampas ganda');

INSERT INTO supplier (id, kode_supplier, nama_supplier, kontak_person, no_hp, email, alamat) VALUES
(1, 'SUP-001', 'PT Nusantara Pelumas Abadi', 'Bambang Sudjatmiko', '021-5551234', 'sales@nusantarapelumas.co.id', 'Kawasan Industri Pulogadung Blok C4, Jakarta Timur'),
(2, 'SUP-002', 'CV Astra Part Mandiri', 'Rina Kusuma', '021-7778901', 'order@astrapartmandiri.id', 'Jl. Oto Iskandardinata No. 110, Tangerang'),
(3, 'SUP-003', 'UD Sumber Sparepart Motor', 'Haji Ahmad', '081299998877', NULL, 'Jl. Kebon Jeruk III No. 22, Jakarta Barat');

INSERT INTO suku_cadang (id, kategori_id, supplier_id, kode_sku, nama_sukucadang, satuan, harga_beli, harga_jual, stok_saat_ini, stok_minimum, lokasi_rak) VALUES
(1, 1, 1, 'OLI-MBL-5W30', 'Oli Mesin Mobil Full Synthetic 5W-30 (4L)', 'GALON', 320000, 425000, 18, 5, 'RAK-A1'),
(2, 1, 1, 'OLI-MTR-MPX2', 'Oli Motor Matic 10W-30 (0.8L)', 'BOTOL', 42000, 62000, 35, 10, 'RAK-A2'),
(3, 1, 1, 'OLI-GRD-120', 'Oli Gardan Matic 120ml', 'TUBE', 12000, 22000, 28, 10, 'RAK-A3'),
(4, 2, 2, 'FLT-OLI-TYT', 'Filter Oli Toyota Avanza / Rush Original', 'PCS', 35000, 55000, 14, 5, 'RAK-B1'),
(5, 2, 2, 'FLT-UDR-HND', 'Filter Udara Honda HR-V / BR-V', 'PCS', 95000, 145000, 3, 5, 'RAK-B2'),
(6, 3, 2, 'REM-MBL-DPN', 'Kampas Rem Depan Mobil (Set)', 'SET', 240000, 350000, 9, 4, 'RAK-C1'),
(7, 3, 3, 'REM-MTR-CAK', 'Kampas Rem Cakram Motor Matic', 'SET', 32000, 55000, 22, 8, 'RAK-C2'),
(8, 4, 2, 'BUS-IRD-MBL', 'Busi Iridium Mobil', 'PCS', 75000, 115000, 4, 8, 'RAK-D1'),
(9, 5, 3, 'CVT-VBL-VAR', 'V-Belt Set + Roller Vario 160 / NMAX', 'SET', 135000, 195000, 11, 4, 'RAK-E1');

INSERT INTO transaksi_servis (id, no_invoice, pelanggan_id, kendaraan_id, mekanik_id, dibuat_oleh_id, tanggal_masuk, tanggal_selesai, kilometer_saat_servis, keluhan, catatan_mekanik, status, stok_terpotong, subtotal_jasa, subtotal_sukucadang, diskon, pajak, total_biaya) VALUES
(1, 'INV-2026-0001', 1, 1, 2, 2, CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP - INTERVAL '2 days', 42500, 'Servis berkala 40rb km, ganti oli mesin dan filter oli.', 'Semua sistem normal, kampas rem masih tebal 70%.', 'DIBAYAR', TRUE, 425000, 480000, 25000, 0, 880000),
(2, 'INV-2026-0002', 2, 2, 1, 2, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP - INTERVAL '1 day', 12400, 'Tarikan motor gredeg di putaran bawah, minta servis CVT & ganti oli.', 'CVT kotor berdebu, sudah dibersihkan & ganti oli mesin + gardan.', 'SELESAI', TRUE, 185000, 84000, 0, 0, 269000),
(3, 'INV-2026-0003', 3, 3, 1, 2, CURRENT_TIMESTAMP, NULL, 58300, 'Rem depan berdecit saat direm pelan, dan AC kurang dingin.', 'Kampas rem depan sudah tipis, sedang proses penggantian.', 'DIKERJAKAN', FALSE, 425000, 350000, 0, 0, 775000),
(4, 'INV-2026-0004', 4, 4, 3, 1, CURRENT_TIMESTAMP, NULL, 6200, 'Ganti oli rutin & cek rem cakram depan.', NULL, 'ANTRIAN', FALSE, 60000, 117000, 0, 0, 177000);

INSERT INTO detail_servis_jasa (transaksi_servis_id, jasa_servis_id, qty, harga_satuan, subtotal) VALUES
(1, 1, 1, 350000, 350000),
(1, 3, 1, 75000, 75000),
(2, 2, 1, 85000, 85000),
(2, 7, 1, 75000, 75000),
(2, 4, 1, 25000, 25000),
(3, 5, 1, 150000, 150000),
(3, 8, 1, 275000, 275000),
(4, 4, 1, 25000, 25000),
(4, 6, 1, 35000, 35000);

INSERT INTO detail_servis_sukucadang (transaksi_servis_id, suku_cadang_id, qty, harga_satuan, subtotal) VALUES
(1, 1, 1, 425000, 425000),
(1, 4, 1, 55000, 55000),
(2, 2, 1, 62000, 62000),
(2, 3, 1, 22000, 22000),
(3, 6, 1, 350000, 350000),
(4, 2, 1, 62000, 62000),
(4, 7, 1, 55000, 55000);

INSERT INTO pembayaran (transaksi_servis_id, kasir_id, no_pembayaran, tanggal_bayar, metode_bayar, total_tagihan, jumlah_bayar, kembalian, no_referensi, catatan) VALUES
(1, 2, 'PAY-2026-0001', CURRENT_TIMESTAMP - INTERVAL '2 days', 'QRIS', 880000, 880000, 0, 'QRIS-99281726', 'Lunas via QRIS');

INSERT INTO mutasi_stok (suku_cadang_id, supplier_id, transaksi_servis_id, dicatat_oleh_id, tipe_mutasi, qty, stok_sebelum, stok_sesudah, harga_satuan, no_referensi, catatan) VALUES
(1, 1, NULL, 4, 'MASUK_RESTOCK', 20, 0, 20, 320000, 'PO-SUP-2026-01', 'Stok awal restock bulanan'),
(1, NULL, 1, 2, 'KELUAR_SERVIS', 1, 19, 18, 425000, 'INV-2026-0001', 'Pemakaian otomatis servis INV-2026-0001'),
(4, NULL, 1, 2, 'KELUAR_SERVIS', 1, 15, 14, 55000, 'INV-2026-0001', 'Pemakaian otomatis servis INV-2026-0001'),
(2, NULL, 2, 3, 'KELUAR_SERVIS', 1, 36, 35, 62000, 'INV-2026-0002', 'Pemakaian otomatis servis INV-2026-0002'),
(3, NULL, 2, 3, 'KELUAR_SERVIS', 1, 29, 28, 22000, 'INV-2026-0002', 'Pemakaian otomatis servis INV-2026-0002');

-- Sinkronkan sequence serial setelah insert ID manual
SELECT setval(pg_get_serial_sequence('roles', 'id'), (SELECT MAX(id) FROM roles));
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('mekanik', 'id'), (SELECT MAX(id) FROM mekanik));
SELECT setval(pg_get_serial_sequence('merek_kendaraan', 'id'), (SELECT MAX(id) FROM merek_kendaraan));
SELECT setval(pg_get_serial_sequence('pelanggan', 'id'), (SELECT MAX(id) FROM pelanggan));
SELECT setval(pg_get_serial_sequence('kendaraan', 'id'), (SELECT MAX(id) FROM kendaraan));
SELECT setval(pg_get_serial_sequence('kategori_jasa', 'id'), (SELECT MAX(id) FROM kategori_jasa));
SELECT setval(pg_get_serial_sequence('jasa_servis', 'id'), (SELECT MAX(id) FROM jasa_servis));
SELECT setval(pg_get_serial_sequence('kategori_sukucadang', 'id'), (SELECT MAX(id) FROM kategori_sukucadang));
SELECT setval(pg_get_serial_sequence('supplier', 'id'), (SELECT MAX(id) FROM supplier));
SELECT setval(pg_get_serial_sequence('suku_cadang', 'id'), (SELECT MAX(id) FROM suku_cadang));
SELECT setval(pg_get_serial_sequence('transaksi_servis', 'id'), (SELECT MAX(id) FROM transaksi_servis));

-- 4. VIEWS

-- View 1: Service Transaction Summary
CREATE OR REPLACE VIEW vw_ringkasan_servis AS
SELECT
    ts.no_invoice,
    p.nama_pelanggan,
    k.plat_nomor,
    mk.nama_merek,
    k.model_tipe,
    COALESCE(m.nama_mekanik, '-') AS nama_mekanik,
    ts.status,
    ts.total_biaya,
    pb.metode_bayar
FROM transaksi_servis ts
JOIN pelanggan p ON p.id = ts.pelanggan_id
JOIN kendaraan k ON k.id = ts.kendaraan_id
JOIN merek_kendaraan mk ON mk.id = k.merek_id
LEFT JOIN mekanik m ON m.id = ts.mekanik_id
LEFT JOIN pembayaran pb ON pb.transaksi_servis_id = ts.id;

-- View 2: Low Stock Spare Parts
CREATE OR REPLACE VIEW vw_stok_menipis AS
SELECT
    sc.kode_sku,
    sc.nama_sukucadang,
    ks.nama_kategori,
    sc.stok_saat_ini,
    sc.stok_minimum,
    sc.lokasi_rak,
    COALESCE(sp.nama_supplier, '-') AS nama_supplier
FROM suku_cadang sc
JOIN kategori_sukucadang ks ON ks.id = sc.kategori_id
LEFT JOIN supplier sp ON sp.id = sc.supplier_id
WHERE sc.aktif = TRUE
  AND sc.stok_saat_ini <= sc.stok_minimum;

-- View 3: Mechanic Service Performance
CREATE OR REPLACE VIEW vw_kinerja_mekanik AS
SELECT
    m.kode_mekanik,
    m.nama_mekanik,
    m.spesialisasi,
    COUNT(ts.id) AS jumlah_servis_selesai,
    COALESCE(SUM(ts.subtotal_jasa), 0) AS total_nilai_jasa,
    COALESCE(SUM(ts.total_biaya), 0) AS total_omzet
FROM mekanik m
LEFT JOIN transaksi_servis ts
    ON ts.mekanik_id = m.id
   AND ts.status IN ('SELESAI', 'DIBAYAR')
GROUP BY m.id, m.kode_mekanik, m.nama_mekanik, m.spesialisasi;

-- 5. STORED PROCEDURES

-- Stored Procedure 1: Record Customer Payment
CREATE OR REPLACE PROCEDURE sp_catat_pembayaran(
    IN p_transaksi_servis_id INTEGER,
    IN p_kasir_id INTEGER,
    IN p_no_pembayaran VARCHAR(40),
    IN p_metode_bayar "MetodeBayar",
    IN p_jumlah_bayar NUMERIC(14,2),
    IN p_catatan VARCHAR(255) DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_total NUMERIC(14,2);
    v_kembalian NUMERIC(14,2);
BEGIN
    SELECT total_biaya INTO v_total
    FROM transaksi_servis
    WHERE id = p_transaksi_servis_id;

    IF v_total IS NULL THEN
        RAISE EXCEPTION 'Service transaction not found';
    END IF;

    IF p_jumlah_bayar < v_total THEN
        RAISE EXCEPTION 'Payment amount is less than total bill';
    END IF;

    v_kembalian := p_jumlah_bayar - v_total;

    INSERT INTO pembayaran (
        transaksi_servis_id, kasir_id, no_pembayaran,
        metode_bayar, total_tagihan, jumlah_bayar, kembalian, catatan
    ) VALUES (
        p_transaksi_servis_id, p_kasir_id, p_no_pembayaran,
        p_metode_bayar, v_total, p_jumlah_bayar, v_kembalian, p_catatan
    );

    UPDATE transaksi_servis
    SET status = 'DIBAYAR',
        tanggal_selesai = COALESCE(tanggal_selesai, CURRENT_TIMESTAMP),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_transaksi_servis_id;
END;
$$;

-- Stored Procedure 2: Restock Spare Part and Log Stock Mutation
CREATE OR REPLACE PROCEDURE sp_restock_sukucadang(
    IN p_suku_cadang_id INTEGER,
    IN p_supplier_id INTEGER,
    IN p_dicatat_oleh_id INTEGER,
    IN p_qty INTEGER,
    IN p_harga_beli NUMERIC(14,2),
    IN p_no_referensi VARCHAR(100),
    IN p_catatan TEXT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_stok_sebelum INTEGER;
    v_stok_sesudah INTEGER;
BEGIN
    IF p_qty <= 0 THEN
        RAISE EXCEPTION 'Restock quantity must be greater than zero';
    END IF;

    SELECT stok_saat_ini INTO v_stok_sebelum
    FROM suku_cadang
    WHERE id = p_suku_cadang_id;

    IF v_stok_sebelum IS NULL THEN
        RAISE EXCEPTION 'Spare part not found';
    END IF;

    v_stok_sesudah := v_stok_sebelum + p_qty;

    UPDATE suku_cadang
    SET stok_saat_ini = v_stok_sesudah,
        harga_beli = p_harga_beli,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_suku_cadang_id;

    INSERT INTO mutasi_stok (
        suku_cadang_id, supplier_id, dicatat_oleh_id,
        tipe_mutasi, qty, stok_sebelum, stok_sesudah,
        harga_satuan, no_referensi, catatan
    ) VALUES (
        p_suku_cadang_id, p_supplier_id, p_dicatat_oleh_id,
        'MASUK_RESTOCK', p_qty, v_stok_sebelum, v_stok_sesudah,
        p_harga_beli, p_no_referensi, p_catatan
    );
END;
$$;

-- 6. SAMPLE QUERIES
SELECT * FROM vw_ringkasan_servis;
SELECT * FROM vw_stok_menipis;
SELECT * FROM vw_kinerja_mekanik;

-- CALL sp_catat_pembayaran(2, 2, 'PAY-2026-0002', 'TUNAI', 300000, 'Lunas tunai');
-- CALL sp_restock_sukucadang(5, 2, 4, 10, 95000, 'PO-SUP-2026-02', 'Restock filter udara');
