import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Mulai seeding database 16 tabel Bengkel Prima AutoCare...");

  // 1. ROLES (4 role)
  const rolesData = [
    {
      namaRole: "ADMIN" as const,
      deskripsi: "Akses penuh seluruh modul, manajemen pengguna, master data, dan laporan.",
    },
    {
      namaRole: "KASIR" as const,
      deskripsi: "Kelola pelanggan, kendaraan, transaksi servis, pembayaran, dan cetak invoice.",
    },
    {
      namaRole: "MEKANIK" as const,
      deskripsi: "Lihat tugas servis, perbarui progres pengerjaan, dan catat temuan teknis.",
    },
    {
      namaRole: "GUDANG" as const,
      deskripsi: "Kelola supplier, master suku cadang, restock, stock opname, dan kartu stok.",
    },
  ];

  const roles: Record<string, number> = {};
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { namaRole: r.namaRole },
      update: { deskripsi: r.deskripsi },
      create: r,
    });
    roles[r.namaRole] = role.id;
  }

  // 2. USERS (4 akun demo)
  const passwordHash = await bcrypt.hash("bengkel123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@bengkel.id" },
    update: {},
    create: {
      roleId: roles.ADMIN,
      namaLengkap: "Budi Santoso",
      email: "admin@bengkel.id",
      passwordHash,
      noHp: "081110001001",
      aktif: true,
    },
  });

  const kasirUser = await prisma.user.upsert({
    where: { email: "kasir@bengkel.id" },
    update: {},
    create: {
      roleId: roles.KASIR,
      namaLengkap: "Siti Rahmawati",
      email: "kasir@bengkel.id",
      passwordHash,
      noHp: "081110001002",
      aktif: true,
    },
  });

  const mekanikUser = await prisma.user.upsert({
    where: { email: "mekanik@bengkel.id" },
    update: {},
    create: {
      roleId: roles.MEKANIK,
      namaLengkap: "Andi Prasetyo",
      email: "mekanik@bengkel.id",
      passwordHash,
      noHp: "081110001003",
      aktif: true,
    },
  });

  const gudangUser = await prisma.user.upsert({
    where: { email: "gudang@bengkel.id" },
    update: {},
    create: {
      roleId: roles.GUDANG,
      namaLengkap: "Rudi Hartono",
      email: "gudang@bengkel.id",
      passwordHash,
      noHp: "081110001004",
      aktif: true,
    },
  });

  // 3. MEKANIK
  const mek1 = await prisma.mekanik.upsert({
    where: { kodeMekanik: "MEK-001" },
    update: {},
    create: {
      userId: mekanikUser.id,
      kodeMekanik: "MEK-001",
      namaMekanik: "Andi Prasetyo",
      spesialisasi: "KEDUANYA",
      noHp: "081110001003",
      status: "TERSEDIA",
    },
  });

  const mek2 = await prisma.mekanik.upsert({
    where: { kodeMekanik: "MEK-002" },
    update: {},
    create: {
      kodeMekanik: "MEK-002",
      namaMekanik: "Dedi Kurniawan",
      spesialisasi: "MOBIL",
      noHp: "081220002002",
      status: "SIBUK",
    },
  });

  const mek3 = await prisma.mekanik.upsert({
    where: { kodeMekanik: "MEK-003" },
    update: {},
    create: {
      kodeMekanik: "MEK-003",
      namaMekanik: "Fajar Nugroho",
      spesialisasi: "MOTOR",
      noHp: "081220002003",
      status: "TERSEDIA",
    },
  });

  // 4. MEREK KENDARAAN
  const merekList = [
    { namaMerek: "Toyota", jenis: "MOBIL" as const },
    { namaMerek: "Daihatsu", jenis: "MOBIL" as const },
    { namaMerek: "Mitsubishi", jenis: "MOBIL" as const },
    { namaMerek: "Honda", jenis: "KEDUANYA" as const },
    { namaMerek: "Suzuki", jenis: "KEDUANYA" as const },
    { namaMerek: "Yamaha", jenis: "MOTOR" as const },
    { namaMerek: "Kawasaki", jenis: "MOTOR" as const },
  ];

  const mereks: Record<string, number> = {};
  for (const m of merekList) {
    const rec = await prisma.merekKendaraan.upsert({
      where: { namaMerek: m.namaMerek },
      update: {},
      create: m,
    });
    mereks[m.namaMerek] = rec.id;
  }

  // 5. PELANGGAN
  const pel1 = await prisma.pelanggan.upsert({
    where: { kodePelanggan: "PLG-0001" },
    update: {},
    create: {
      kodePelanggan: "PLG-0001",
      namaPelanggan: "Hendra Wijaya",
      noHp: "081280001111",
      email: "hendra.wijaya@mail.com",
      alamat: "Jl. Kemang Raya No. 12, Jakarta Selatan",
      catatan: "Pelanggan rutin servis berkala tiap 5.000 km",
    },
  });

  const pel2 = await prisma.pelanggan.upsert({
    where: { kodePelanggan: "PLG-0002" },
    update: {},
    create: {
      kodePelanggan: "PLG-0002",
      namaPelanggan: "Dewi Lestari",
      noHp: "081380002222",
      email: "dewi.lestari@mail.com",
      alamat: "Jl. Fatmawati No. 45, Jakarta Selatan",
    },
  });

  const pel3 = await prisma.pelanggan.upsert({
    where: { kodePelanggan: "PLG-0003" },
    update: {},
    create: {
      kodePelanggan: "PLG-0003",
      namaPelanggan: "Reza Mahendra",
      noHp: "081580003333",
      alamat: "Jl. TB Simatupang Kav. 9, Jakarta Selatan",
    },
  });

  const pel4 = await prisma.pelanggan.upsert({
    where: { kodePelanggan: "PLG-0004" },
    update: {},
    create: {
      kodePelanggan: "PLG-0004",
      namaPelanggan: "Nadia Putri",
      noHp: "081780004444",
      email: "nadia.putri@mail.com",
      alamat: "Jl. Cilandak KKO No. 27, Jakarta Selatan",
    },
  });

  // 6. KENDARAAN
  const kend1 = await prisma.kendaraan.upsert({
    where: { platNomor: "B 1428 KJS" },
    update: {},
    create: {
      pelangganId: pel1.id,
      merekId: mereks["Toyota"],
      platNomor: "B 1428 KJS",
      jenisKendaraan: "MOBIL",
      modelTipe: "Avanza Veloz 1.5 AT",
      tahun: 2022,
      warna: "Putih Mutiara",
      noRangka: "MHKM5EA3JNK014288",
      noMesin: "2NR-VE-882190",
      kilometerTerakhir: 42500,
    },
  });

  const kend2 = await prisma.kendaraan.upsert({
    where: { platNomor: "B 4821 SXT" },
    update: {},
    create: {
      pelangganId: pel2.id,
      merekId: mereks["Honda"],
      platNomor: "B 4821 SXT",
      jenisKendaraan: "MOTOR",
      modelTipe: "Vario 160 ABS",
      tahun: 2023,
      warna: "Hitam Doff",
      kilometerTerakhir: 12400,
    },
  });

  const kend3 = await prisma.kendaraan.upsert({
    where: { platNomor: "B 2910 PQR" },
    update: {},
    create: {
      pelangganId: pel3.id,
      merekId: mereks["Honda"],
      platNomor: "B 2910 PQR",
      jenisKendaraan: "MOBIL",
      modelTipe: "HR-V E CVT",
      tahun: 2021,
      warna: "Abu-abu Metalik",
      kilometerTerakhir: 58300,
    },
  });

  const kend4 = await prisma.kendaraan.upsert({
    where: { platNomor: "B 6192 UYW" },
    update: {},
    create: {
      pelangganId: pel4.id,
      merekId: mereks["Yamaha"],
      platNomor: "B 6192 UYW",
      jenisKendaraan: "MOTOR",
      modelTipe: "NMAX 155 Connected",
      tahun: 2024,
      warna: "Biru Matte",
      kilometerTerakhir: 6200,
    },
  });

  // 7. KATEGORI JASA
  const katJasaList = [
    { namaKategori: "Servis Berkala", deskripsi: "Perawatan rutin & tune up" },
    { namaKategori: "Ganti Oli & Fluida", deskripsi: "Penggantian oli mesin, gardan, rem" },
    { namaKategori: "Rem & Kaki-Kaki", deskripsi: "Kampas rem, spooring, suspensi" },
    { namaKategori: "Kelistrikan & AC", deskripsi: "Aki, dinamo, servis AC" },
    { namaKategori: "Mesin & CVT", deskripsi: "Servis CVT, kopling, dan overhaul ringan" },
  ];

  const katJasa: Record<string, number> = {};
  for (const k of katJasaList) {
    const rec = await prisma.kategoriJasa.upsert({
      where: { namaKategori: k.namaKategori },
      update: {},
      create: k,
    });
    katJasa[k.namaKategori] = rec.id;
  }

  // 8. JASA SERVIS
  const jasaList = [
    {
      kodeJasa: "JSA-001",
      kategoriJasaId: katJasa["Servis Berkala"],
      namaJasa: "Tune Up & Servis Berkala Mobil",
      jenisKendaraan: "MOBIL" as const,
      hargaJasa: 350000,
      estimasiMenit: 90,
    },
    {
      kodeJasa: "JSA-002",
      kategoriJasaId: katJasa["Servis Berkala"],
      namaJasa: "Servis Ringan & Injeksi Motor",
      jenisKendaraan: "MOTOR" as const,
      hargaJasa: 85000,
      estimasiMenit: 45,
    },
    {
      kodeJasa: "JSA-003",
      kategoriJasaId: katJasa["Ganti Oli & Fluida"],
      namaJasa: "Jasa Ganti Oli Mesin Mobil",
      jenisKendaraan: "MOBIL" as const,
      hargaJasa: 75000,
      estimasiMenit: 30,
    },
    {
      kodeJasa: "JSA-004",
      kategoriJasaId: katJasa["Ganti Oli & Fluida"],
      namaJasa: "Jasa Ganti Oli Mesin & Gardan Motor",
      jenisKendaraan: "MOTOR" as const,
      hargaJasa: 25000,
      estimasiMenit: 20,
    },
    {
      kodeJasa: "JSA-005",
      kategoriJasaId: katJasa["Rem & Kaki-Kaki"],
      namaJasa: "Ganti Kampas Rem Depan/Belakang Mobil",
      jenisKendaraan: "MOBIL" as const,
      hargaJasa: 150000,
      estimasiMenit: 60,
    },
    {
      kodeJasa: "JSA-006",
      kategoriJasaId: katJasa["Rem & Kaki-Kaki"],
      namaJasa: "Ganti Kampas Rem Motor",
      jenisKendaraan: "MOTOR" as const,
      hargaJasa: 35000,
      estimasiMenit: 25,
    },
    {
      kodeJasa: "JSA-007",
      kategoriJasaId: katJasa["Mesin & CVT"],
      namaJasa: "Servis & Pembersihan CVT Motor Matic",
      jenisKendaraan: "MOTOR" as const,
      hargaJasa: 75000,
      estimasiMenit: 45,
    },
    {
      kodeJasa: "JSA-008",
      kategoriJasaId: katJasa["Kelistrikan & AC"],
      namaJasa: "Servis AC Mobil & Isi Freon",
      jenisKendaraan: "MOBIL" as const,
      hargaJasa: 275000,
      estimasiMenit: 75,
    },
  ];

  const jasas: Record<string, { id: number; hargaJasa: number }> = {};
  for (const j of jasaList) {
    const rec = await prisma.jasaServis.upsert({
      where: { kodeJasa: j.kodeJasa },
      update: {},
      create: j,
    });
    jasas[j.kodeJasa] = { id: rec.id, hargaJasa: Number(rec.hargaJasa) };
  }

  // 9. KATEGORI SUKU CADANG
  const katPartList = [
    { namaKategori: "Oli & Pelumas", deskripsi: "Oli mesin, oli gardan, minyak rem" },
    { namaKategori: "Filter", deskripsi: "Filter oli, filter udara, filter kabin" },
    { namaKategori: "Sistem Rem", deskripsi: "Kampas rem cakram & tromol" },
    { namaKategori: "Pengapian & Kelistrikan", deskripsi: "Busi, aki, bohlam" },
    { namaKategori: "CVT & Transmisi", deskripsi: "V-Belt, roller, kampas ganda" },
  ];

  const katPart: Record<string, number> = {};
  for (const k of katPartList) {
    const rec = await prisma.kategoriSukuCadang.upsert({
      where: { namaKategori: k.namaKategori },
      update: {},
      create: k,
    });
    katPart[k.namaKategori] = rec.id;
  }

  // 10. SUPPLIER
  const sup1 = await prisma.supplier.upsert({
    where: { kodeSupplier: "SUP-001" },
    update: {},
    create: {
      kodeSupplier: "SUP-001",
      namaSupplier: "PT Nusantara Pelumas Abadi",
      kontakPerson: "Bambang Sudjatmiko",
      noHp: "021-5551234",
      email: "sales@nusantarapelumas.co.id",
      alamat: "Kawasan Industri Pulogadung Blok C4, Jakarta Timur",
    },
  });

  const sup2 = await prisma.supplier.upsert({
    where: { kodeSupplier: "SUP-002" },
    update: {},
    create: {
      kodeSupplier: "SUP-002",
      namaSupplier: "CV Astra Part Mandiri",
      kontakPerson: "Rina Kusuma",
      noHp: "021-7778901",
      email: "order@astrapartmandiri.id",
      alamat: "Jl. Oto Iskandardinata No. 110, Tangerang",
    },
  });

  const sup3 = await prisma.supplier.upsert({
    where: { kodeSupplier: "SUP-003" },
    update: {},
    create: {
      kodeSupplier: "SUP-003",
      namaSupplier: "UD Sumber Sparepart Motor",
      kontakPerson: "Haji Ahmad",
      noHp: "081299998877",
      alamat: "Jl. Kebon Jeruk III No. 22, Jakarta Barat",
    },
  });

  // 11. SUKU CADANG (termasuk 2 item dengan stok <= stokMinimum untuk alert)
  const partsList = [
    {
      kodeSku: "OLI-MBL-5W30",
      kategoriId: katPart["Oli & Pelumas"],
      supplierId: sup1.id,
      namaSukuCadang: "Oli Mesin Mobil Full Synthetic 5W-30 (4L)",
      satuan: "GALON",
      hargaBeli: 320000,
      hargaJual: 425000,
      stokSaatIni: 18,
      stokMinimum: 5,
      lokasiRak: "RAK-A1",
    },
    {
      kodeSku: "OLI-MTR-MPX2",
      kategoriId: katPart["Oli & Pelumas"],
      supplierId: sup1.id,
      namaSukuCadang: "Oli Motor Matic 10W-30 (0.8L)",
      satuan: "BOTOL",
      hargaBeli: 42000,
      hargaJual: 62000,
      stokSaatIni: 35,
      stokMinimum: 10,
      lokasiRak: "RAK-A2",
    },
    {
      kodeSku: "OLI-GRD-120",
      kategoriId: katPart["Oli & Pelumas"],
      supplierId: sup1.id,
      namaSukuCadang: "Oli Gardan Matic 120ml",
      satuan: "TUBE",
      hargaBeli: 12000,
      hargaJual: 22000,
      stokSaatIni: 28,
      stokMinimum: 10,
      lokasiRak: "RAK-A3",
    },
    {
      kodeSku: "FLT-OLI-TYT",
      kategoriId: katPart["Filter"],
      supplierId: sup2.id,
      namaSukuCadang: "Filter Oli Toyota Avanza / Rush Original",
      satuan: "PCS",
      hargaBeli: 35000,
      hargaJual: 55000,
      stokSaatIni: 14,
      stokMinimum: 5,
      lokasiRak: "RAK-B1",
    },
    {
      kodeSku: "FLT-UDR-HND",
      kategoriId: katPart["Filter"],
      supplierId: sup2.id,
      namaSukuCadang: "Filter Udara Honda HR-V / BR-V",
      satuan: "PCS",
      hargaBeli: 95000,
      hargaJual: 145000,
      stokSaatIni: 3, // Alert stok menipis!
      stokMinimum: 5,
      lokasiRak: "RAK-B2",
    },
    {
      kodeSku: "REM-MBL-DPN",
      kategoriId: katPart["Sistem Rem"],
      supplierId: sup2.id,
      namaSukuCadang: "Kampas Rem Depan Mobil (Set)",
      satuan: "SET",
      hargaBeli: 240000,
      hargaJual: 350000,
      stokSaatIni: 9,
      stokMinimum: 4,
      lokasiRak: "RAK-C1",
    },
    {
      kodeSku: "REM-MTR-CAK",
      kategoriId: katPart["Sistem Rem"],
      supplierId: sup3.id,
      namaSukuCadang: "Kampas Rem Cakram Motor Matic",
      satuan: "SET",
      hargaBeli: 32000,
      hargaJual: 55000,
      stokSaatIni: 22,
      stokMinimum: 8,
      lokasiRak: "RAK-C2",
    },
    {
      kodeSku: "BUS-IRD-MBL",
      kategoriId: katPart["Pengapian & Kelistrikan"],
      supplierId: sup2.id,
      namaSukuCadang: "Busi Iridium Mobil",
      satuan: "PCS",
      hargaBeli: 75000,
      hargaJual: 115000,
      stokSaatIni: 4, // Alert stok menipis!
      stokMinimum: 8,
      lokasiRak: "RAK-D1",
    },
    {
      kodeSku: "CVT-VBL-VAR",
      kategoriId: katPart["CVT & Transmisi"],
      supplierId: sup3.id,
      namaSukuCadang: "V-Belt Set + Roller Vario 160 / NMAX",
      satuan: "SET",
      hargaBeli: 135000,
      hargaJual: 195000,
      stokSaatIni: 11,
      stokMinimum: 4,
      lokasiRak: "RAK-E1",
    },
  ];

  const parts: Record<string, { id: number; hargaJual: number; stok: number }> = {};
  for (const p of partsList) {
    const rec = await prisma.sukuCadang.upsert({
      where: { kodeSku: p.kodeSku },
      update: {},
      create: p,
    });
    parts[p.kodeSku] = {
      id: rec.id,
      hargaJual: Number(rec.hargaJual),
      stok: rec.stokSaatIni,
    };
  }

  // 12-16. TRANSAKSI SERVIS, DETAIL JASA, DETAIL SUKU CADANG, PEMBAYARAN & MUTASI STOK
  const existingTx = await prisma.transaksiServis.count();
  if (existingTx === 0) {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    // Transaksi 1: DIBAYAR (Lunas, stok sudah terpotong)
    const tx1 = await prisma.transaksiServis.create({
      data: {
        noInvoice: "INV-2026-0001",
        pelangganId: pel1.id,
        kendaraanId: kend1.id,
        mekanikId: mek2.id,
        dibuatOlehId: kasirUser.id,
        tanggalMasuk: twoDaysAgo,
        tanggalSelesai: twoDaysAgo,
        kilometerSaatServis: 42500,
        keluhan: "Servis berkala 40rb km, ganti oli mesin dan filter oli.",
        catatanMekanik: "Semua sistem normal, kampas rem masih tebal 70%.",
        status: "DIBAYAR",
        stokTerpotong: true,
        subtotalJasa: 425000,
        subtotalSukuCadang: 480000,
        diskon: 25000,
        pajak: 0,
        totalBiaya: 880000,
        detailJasa: {
          create: [
            {
              jasaServisId: jasas["JSA-001"].id,
              qty: 1,
              hargaSatuan: 350000,
              subtotal: 350000,
            },
            {
              jasaServisId: jasas["JSA-003"].id,
              qty: 1,
              hargaSatuan: 75000,
              subtotal: 75000,
            },
          ],
        },
        detailSukuCadang: {
          create: [
            {
              sukuCadangId: parts["OLI-MBL-5W30"].id,
              qty: 1,
              hargaSatuan: 425000,
              subtotal: 425000,
            },
            {
              sukuCadangId: parts["FLT-OLI-TYT"].id,
              qty: 1,
              hargaSatuan: 55000,
              subtotal: 55000,
            },
          ],
        },
      },
    });

    await prisma.pembayaran.create({
      data: {
        transaksiServisId: tx1.id,
        kasirId: kasirUser.id,
        noPembayaran: "PAY-2026-0001",
        tanggalBayar: twoDaysAgo,
        metodeBayar: "QRIS",
        totalTagihan: 880000,
        jumlahBayar: 880000,
        kembalian: 0,
        noReferensi: "QRIS-99281726",
        catatan: "Lunas via QRIS",
      },
    });

    // Transaksi 2: SELESAI (Menunggu pembayaran di kasir, stok sudah terpotong)
    const tx2 = await prisma.transaksiServis.create({
      data: {
        noInvoice: "INV-2026-0002",
        pelangganId: pel2.id,
        kendaraanId: kend2.id,
        mekanikId: mek1.id,
        dibuatOlehId: kasirUser.id,
        tanggalMasuk: yesterday,
        tanggalSelesai: yesterday,
        kilometerSaatServis: 12400,
        keluhan: "Tarikan motor gredeg di putaran bawah, minta servis CVT & ganti oli.",
        catatanMekanik: "CVT kotor berdebu, sudah dibersihkan & ganti oli mesin + gardan.",
        status: "SELESAI",
        stokTerpotong: true,
        subtotalJasa: 185000,
        subtotalSukuCadang: 84000,
        diskon: 0,
        pajak: 0,
        totalBiaya: 269000,
        detailJasa: {
          create: [
            {
              jasaServisId: jasas["JSA-002"].id,
              qty: 1,
              hargaSatuan: 85000,
              subtotal: 85000,
            },
            {
              jasaServisId: jasas["JSA-007"].id,
              qty: 1,
              hargaSatuan: 75000,
              subtotal: 75000,
            },
            {
              jasaServisId: jasas["JSA-004"].id,
              qty: 1,
              hargaSatuan: 25000,
              subtotal: 25000,
            },
          ],
        },
        detailSukuCadang: {
          create: [
            {
              sukuCadangId: parts["OLI-MTR-MPX2"].id,
              qty: 1,
              hargaSatuan: 62000,
              subtotal: 62000,
            },
            {
              sukuCadangId: parts["OLI-GRD-120"].id,
              qty: 1,
              hargaSatuan: 22000,
              subtotal: 22000,
            },
          ],
        },
      },
    });

    // Transaksi 3: DIKERJAKAN (Stok belum terpotong — baru dipotong saat SELESAI)
    await prisma.transaksiServis.create({
      data: {
        noInvoice: "INV-2026-0003",
        pelangganId: pel3.id,
        kendaraanId: kend3.id,
        mekanikId: mek1.id,
        dibuatOlehId: kasirUser.id,
        tanggalMasuk: now,
        kilometerSaatServis: 58300,
        keluhan: "Rem depan berdecit saat direm pelan, dan AC kurang dingin.",
        catatanMekanik: "Kampas rem depan sudah tipis, sedang proses penggantian.",
        status: "DIKERJAKAN",
        stokTerpotong: false,
        subtotalJasa: 425000,
        subtotalSukuCadang: 350000,
        diskon: 0,
        pajak: 0,
        totalBiaya: 775000,
        detailJasa: {
          create: [
            {
              jasaServisId: jasas["JSA-005"].id,
              qty: 1,
              hargaSatuan: 150000,
              subtotal: 150000,
            },
            {
              jasaServisId: jasas["JSA-008"].id,
              qty: 1,
              hargaSatuan: 275000,
              subtotal: 275000,
            },
          ],
        },
        detailSukuCadang: {
          create: [
            {
              sukuCadangId: parts["REM-MBL-DPN"].id,
              qty: 1,
              hargaSatuan: 350000,
              subtotal: 350000,
            },
          ],
        },
      },
    });

    // Transaksi 4: ANTRIAN
    await prisma.transaksiServis.create({
      data: {
        noInvoice: "INV-2026-0004",
        pelangganId: pel4.id,
        kendaraanId: kend4.id,
        mekanikId: mek3.id,
        dibuatOlehId: adminUser.id,
        tanggalMasuk: now,
        kilometerSaatServis: 6200,
        keluhan: "Ganti oli rutin & cek rem cakram depan.",
        status: "ANTRIAN",
        stokTerpotong: false,
        subtotalJasa: 60000,
        subtotalSukuCadang: 117000,
        diskon: 0,
        pajak: 0,
        totalBiaya: 177000,
        detailJasa: {
          create: [
            {
              jasaServisId: jasas["JSA-004"].id,
              qty: 1,
              hargaSatuan: 25000,
              subtotal: 25000,
            },
            {
              jasaServisId: jasas["JSA-006"].id,
              qty: 1,
              hargaSatuan: 35000,
              subtotal: 35000,
            },
          ],
        },
        detailSukuCadang: {
          create: [
            {
              sukuCadangId: parts["OLI-MTR-MPX2"].id,
              qty: 1,
              hargaSatuan: 62000,
              subtotal: 62000,
            },
            {
              sukuCadangId: parts["REM-MTR-CAK"].id,
              qty: 1,
              hargaSatuan: 55000,
              subtotal: 55000,
            },
          ],
        },
      },
    });

    // Mutasi Stok Awal (Restock + Keluar Servis untuk tx1 & tx2)
    await prisma.mutasiStok.createMany({
      data: [
        {
          sukuCadangId: parts["OLI-MBL-5W30"].id,
          supplierId: sup1.id,
          dicatatOlehId: gudangUser.id,
          tipeMutasi: "MASUK_RESTOCK",
          qty: 20,
          stokSebelum: 0,
          stokSesudah: 20,
          hargaSatuan: 320000,
          noReferensi: "PO-SUP-2026-01",
          catatan: "Stok awal restock bulanan",
        },
        {
          sukuCadangId: parts["OLI-MBL-5W30"].id,
          transaksiServisId: tx1.id,
          dicatatOlehId: kasirUser.id,
          tipeMutasi: "KELUAR_SERVIS",
          qty: 1,
          stokSebelum: 19,
          stokSesudah: 18,
          hargaSatuan: 425000,
          noReferensi: "INV-2026-0001",
          catatan: "Pemakaian otomatis servis INV-2026-0001",
        },
        {
          sukuCadangId: parts["FLT-OLI-TYT"].id,
          transaksiServisId: tx1.id,
          dicatatOlehId: kasirUser.id,
          tipeMutasi: "KELUAR_SERVIS",
          qty: 1,
          stokSebelum: 15,
          stokSesudah: 14,
          hargaSatuan: 55000,
          noReferensi: "INV-2026-0001",
          catatan: "Pemakaian otomatis servis INV-2026-0001",
        },
        {
          sukuCadangId: parts["OLI-MTR-MPX2"].id,
          transaksiServisId: tx2.id,
          dicatatOlehId: mekanikUser.id,
          tipeMutasi: "KELUAR_SERVIS",
          qty: 1,
          stokSebelum: 36,
          stokSesudah: 35,
          hargaSatuan: 62000,
          noReferensi: "INV-2026-0002",
          catatan: "Pemakaian otomatis servis INV-2026-0002",
        },
        {
          sukuCadangId: parts["OLI-GRD-120"].id,
          transaksiServisId: tx2.id,
          dicatatOlehId: mekanikUser.id,
          tipeMutasi: "KELUAR_SERVIS",
          qty: 1,
          stokSebelum: 29,
          stokSesudah: 28,
          hargaSatuan: 22000,
          noReferensi: "INV-2026-0002",
          catatan: "Pemakaian otomatis servis INV-2026-0002",
        },
      ],
    });
  }

  console.log("Seeding 16 tabel selesai!");
  console.log("Akun Demo (password semua akun: bengkel123):");
  console.log("  - Admin   : admin@bengkel.id");
  console.log("  - Kasir   : kasir@bengkel.id");
  console.log("  - Mekanik : mekanik@bengkel.id");
  console.log("  - Gudang  : gudang@bengkel.id");
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
