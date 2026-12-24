# COMP6852004 - DATABASE TECHNOLOGY
**AOL PROJECT - COMPUTER SCIENCE STUDY PROGRAM - BINUS @MALANG**

## Team Members
| No | NIM | Name |
| --- | --- | --- |
| 1 | 2902572096 | Manuel Fides Waluyo |
| 2 | 2902635613 | Muhammad Fariel Mugeni |

## A. Database Planning
| Field | Description |
| --- | --- |
| Database Application Name | Bengkel Faye (Faye Auto Garage) |
| Objective | The objective of Bengkel Faye is to develop a database management system that helps automotive workshops manage staff accounts, customer information, vehicle data, service transactions, mechanic information, spare part inventory, stock mutations, and payments. The system aims to improve data management, reduce manual recording errors, and provide organized vehicle service history. |
| Scope | 1. Manage staff accounts, roles, and mechanic information. 2. Manage customer, vehicle brand, and vehicle information. 3. Manage service categories, service types, and service transactions. 4. Manage spare part inventory, categories, and suppliers. 5. Manage spare part stock mutations (restock, service usage, stock opname, and return). 6. Manage customer payments. 7. Manage vehicle service history and workshop reports. |
| Boundaries | 1. The system focuses on workshop operational management. 2. The system covers motorcycle and car services. 3. The system does not include online spare part sales. 4. The system focuses on internal workshop users (Admin, Kasir, Mekanik, Staff Gudang). 5. Customer online booking and installment payments are not included. |

## B. Requirement and Analysis

### List of Users
| User | Description |
| --- | --- |
| Admin | Manages all workshop data, staff accounts, mechanics, services, inventory, payments, and reports. |
| Kasir | Manages customer and vehicle data, creates service orders, processes customer payments, and views revenue reports. |
| Mekanik | Handles assigned service orders, updates service progress, checks vehicle service history, and checks spare part stock. |
| Staff Gudang | Manages spare part inventory, suppliers, spare part categories, and stock mutations (restock, opname, and return). |

### List of Functionalities
| Functionality | Description |
| --- | --- |
| User & Mechanic Management | Add, view, update, and manage staff accounts, roles, and mechanic profiles. |
| Customer Management | Add, view, update, and delete customer information. |
| Vehicle & Brand Management | Manage vehicle brands and customer vehicle information. |
| Service Catalog Management | Manage service categories, service types, prices, and estimated duration. |
| Service Order Management | Create service orders, assign mechanics, record services and spare parts used, and update order status. |
| Spare Part Management | Manage spare part categories, stock levels, buy and sell prices, and rack locations. |
| Supplier Management | Manage spare part supplier information. |
| Stock Mutation Management | Record spare part restocks, service usage deductions, stock opname adjustments, and returns. |
| Payment Management | Record customer payments, calculate change, and print service invoices. |
| Service History & Reporting | Display vehicle service history, revenue reports, mechanic performance, and stock mutation reports. |

### Required Data
| Data | Description |
| --- | --- |
| Role & User Data | Role name, staff name, email, password, phone number, and active status. |
| Mechanic Data | Mechanic code, name, specialization, phone number, and availability status. |
| Customer Data | Customer code, name, phone number, email, address, and notes. |
| Vehicle & Brand Data | Vehicle brand, license plate, vehicle type, model, year, color, frame/engine number, and last odometer. |
| Service Data | Service category, service code, name, vehicle coverage, price, and estimated duration. |
| Transaction Data | Invoice number, entry and completion dates, complaint, mechanic notes, status, service items, and spare parts used. |
| Payment Data | Payment number, payment date, payment method, total bill, amount paid, change, and cashier. |
| Inventory Data | Spare part category, SKU code, name, unit, purchase price, selling price, current stock, minimum stock, and rack location. |
| Supplier Data | Supplier code, supplier name, contact person, phone number, email, and address. |
| Stock Mutation Data | Mutation type, quantity, stock before, stock after, unit price, reference number, and notes. |

### Mapping of Functionality and User
| Functionality | Related Users |
| --- | --- |
| User & Mechanic Management | Admin |
| Customer Management | Admin, Kasir |
| Vehicle & Brand Management | Admin, Kasir, Mekanik (view) |
| Service Catalog Management | Admin, Kasir (view), Staff Gudang (spare part categories) |
| Service Order Management | Admin, Kasir, Mekanik |
| Spare Part Management | Admin, Staff Gudang (full); Kasir, Mekanik (view stock) |
| Supplier Management | Admin, Staff Gudang |
| Stock Mutation Management | Admin, Staff Gudang |
| Payment Management | Admin, Kasir |
| Service History & Reporting | Admin (all), Kasir (revenue), Staff Gudang (stock), Mekanik (vehicle history) |

### Mapping of Data and User
| Data | Related Users |
| --- | --- |
| Role & User Data | Admin |
| Mechanic Data | Admin, Kasir (view), Mekanik |
| Customer Data | Admin, Kasir |
| Vehicle & Brand Data | Admin, Kasir, Mekanik |
| Service & Transaction Data | Admin, Kasir, Mekanik |
| Spare Part Stock Data | Admin, Staff Gudang, Kasir, Mekanik |
| Supplier & Stock Mutation Data | Admin, Staff Gudang |
| Payment Data | Admin, Kasir |

## C. Database Model
### a. Conceptual Model

#### List of Entities
| Entity Name | Description |
| --- | --- |
| roles | Stores staff role definitions. |
| users | Stores workshop staff login accounts. |
| mekanik | Stores mechanic profiles, specialization, and status. |
| pelanggan | Stores customer information. |
| merek_kendaraan | Stores vehicle brand names. |
| kendaraan | Stores customer vehicle information. |
| kategori_jasa | Stores workshop service categories. |
| jasa_servis | Stores available workshop services and prices. |
| transaksi_servis | Stores vehicle service orders and service history. |
| detail_servis_jasa | Stores service items for each service order. |
| detail_servis_sukucadang | Stores spare parts used in each service order. |
| pembayaran | Stores customer payment records. |
| kategori_sukucadang | Stores spare part categories. |
| supplier | Stores supplier information. |
| suku_cadang | Stores spare part inventory and pricing. |
| mutasi_stok | Stores spare part stock movement history. |

#### Relationships
| Entity Name | Cardinality | Relationship Name | Participant | Entity Name |
| --- | --- | --- | --- | --- |
| roles | 1:M | Assigned to | M:1 | users |
| users | 1:1 | Has mechanic profile | 0..1:1 | mekanik |
| users | 1:M | Creates | M:1 | transaksi_servis |
| users | 1:M | Processes | M:1 | pembayaran |
| users | 1:M | Records | M:1 | mutasi_stok |
| pelanggan | 1:M | Owns | M:1 | kendaraan |
| merek_kendaraan | 1:M | Classifies | M:1 | kendaraan |
| pelanggan | 1:M | Makes | M:1 | transaksi_servis |
| kendaraan | 1:M | Receives | M:1 | transaksi_servis |
| mekanik | 0..1:M | Handles | M:0..1 | transaksi_servis |
| kategori_jasa | 1:M | Groups | M:1 | jasa_servis |
| transaksi_servis | 1:M | Contains | M:1 | detail_servis_jasa |
| jasa_servis | 1:M | Included in | M:1 | detail_servis_jasa |
| transaksi_servis | 1:M | Uses | M:1 | detail_servis_sukucadang |
| suku_cadang | 1:M | Used in | M:1 | detail_servis_sukucadang |
| transaksi_servis | 1:1 | Paid by | 0..1:1 | pembayaran |
| kategori_sukucadang | 1:M | Groups | M:1 | suku_cadang |
| supplier | 0..1:M | Supplies | M:0..1 | suku_cadang |
| suku_cadang | 1:M | Recorded in | M:1 | mutasi_stok |
| supplier | 0..1:M | Referenced in | M:0..1 | mutasi_stok |
| transaksi_servis | 0..1:M | Triggers | M:0..1 | mutasi_stok |

#### List of Attributes

**Entity Name: roles**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Role identifier | INT | - | N | N |
| nama_role | Role name (ADMIN, KASIR, MEKANIK, GUDANG) | ENUM | - | N | N |
| deskripsi | Role description | VARCHAR | 255 | N | Y |
| created_at | Creation date | TIMESTAMP | - | N | N |

**Entity Name: users**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | User identifier | INT | - | N | N |
| role_id | Role reference | INT | - | N | N |
| nama_lengkap | Staff full name | VARCHAR | 120 | N | N |
| email | Staff login email | VARCHAR | 150 | N | N |
| password_hash | Encrypted password | VARCHAR | 255 | N | N |
| no_hp | Staff phone number | VARCHAR | 25 | N | Y |
| aktif | Active account status | BOOLEAN | - | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: mekanik**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Mechanic identifier | INT | - | N | N |
| user_id | Optional user account reference | INT | - | N | Y |
| kode_mekanik | Unique mechanic code | VARCHAR | 30 | N | N |
| nama_mekanik | Mechanic name | VARCHAR | 120 | N | N |
| spesialisasi | Vehicle specialization | ENUM | - | N | N |
| no_hp | Mechanic phone number | VARCHAR | 25 | N | Y |
| status | Mechanic availability status | ENUM | - | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: pelanggan**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Customer identifier | INT | - | N | N |
| kode_pelanggan | Unique customer code | VARCHAR | 30 | N | N |
| nama_pelanggan | Customer name | VARCHAR | 120 | N | N |
| no_hp | Customer phone number | VARCHAR | 25 | N | N |
| email | Customer email | VARCHAR | 150 | N | Y |
| alamat | Customer address | TEXT | - | N | Y |
| catatan | Customer notes | TEXT | - | N | Y |
| created_at | Registration date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: merek_kendaraan**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Brand identifier | INT | - | N | N |
| nama_merek | Vehicle brand name | VARCHAR | 80 | N | N |
| jenis | Vehicle type coverage | ENUM | - | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |

**Entity Name: kendaraan**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Vehicle identifier | INT | - | N | N |
| pelanggan_id | Customer reference | INT | - | N | N |
| merek_id | Vehicle brand reference | INT | - | N | N |
| plat_nomor | Vehicle license plate | VARCHAR | 20 | N | N |
| jenis_kendaraan | Vehicle type (MOBIL or MOTOR) | ENUM | - | N | N |
| model_tipe | Vehicle model and type | VARCHAR | 100 | N | N |
| tahun | Production year | INT | - | N | Y |
| warna | Vehicle color | VARCHAR | 40 | N | Y |
| no_rangka | Chassis number | VARCHAR | 60 | N | Y |
| no_mesin | Engine number | VARCHAR | 60 | N | Y |
| kilometer_terakhir | Last recorded odometer (km) | INT | - | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: kategori_jasa**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Service category identifier | INT | - | N | N |
| nama_kategori | Service category name | VARCHAR | 80 | N | N |
| deskripsi | Category description | VARCHAR | 255 | N | Y |
| created_at | Creation date | TIMESTAMP | - | N | N |

**Entity Name: jasa_servis**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Service identifier | INT | - | N | N |
| kategori_jasa_id | Service category reference | INT | - | N | N |
| kode_jasa | Unique service code | VARCHAR | 30 | N | N |
| nama_jasa | Service name | VARCHAR | 150 | N | N |
| jenis_kendaraan | Applicable vehicle type | ENUM | - | N | N |
| harga_jasa | Service price | NUMERIC | 14,2 | N | N |
| estimasi_menit | Estimated duration in minutes | INT | - | N | N |
| aktif | Service active status | BOOLEAN | - | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: transaksi_servis**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Service transaction identifier | INT | - | N | N |
| no_invoice | Unique invoice number | VARCHAR | 40 | N | N |
| pelanggan_id | Customer reference | INT | - | N | N |
| kendaraan_id | Vehicle reference | INT | - | N | N |
| mekanik_id | Assigned mechanic reference | INT | - | N | Y |
| dibuat_oleh_id | Staff who created the order | INT | - | N | N |
| tanggal_masuk | Vehicle check-in date | TIMESTAMP | - | N | N |
| tanggal_selesai | Service completion date | TIMESTAMP | - | N | Y |
| kilometer_saat_servis | Vehicle odometer at service | INT | - | N | N |
| keluhan | Customer complaint | TEXT | - | N | N |
| catatan_mekanik | Mechanic notes | TEXT | - | N | Y |
| status | Current service order status | ENUM | - | N | N |
| stok_terpotong | Flag indicating stock has been deducted | BOOLEAN | - | N | N |
| subtotal_jasa | Total service cost | NUMERIC | 14,2 | N | N |
| subtotal_sukucadang | Total spare part cost | NUMERIC | 14,2 | N | N |
| diskon | Discount amount | NUMERIC | 14,2 | N | N |
| pajak | Tax amount | NUMERIC | 14,2 | N | N |
| total_biaya | Final total cost | NUMERIC | 14,2 | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: detail_servis_jasa**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Service detail identifier | INT | - | N | N |
| transaksi_servis_id | Service transaction reference | INT | - | N | N |
| jasa_servis_id | Service item reference | INT | - | N | N |
| qty | Service quantity | INT | - | N | N |
| harga_satuan | Unit service price | NUMERIC | 14,2 | N | N |
| subtotal | Item subtotal | NUMERIC | 14,2 | N | N |
| catatan | Additional item note | VARCHAR | 255 | N | Y |

**Entity Name: detail_servis_sukucadang**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Spare part detail identifier | INT | - | N | N |
| transaksi_servis_id | Service transaction reference | INT | - | N | N |
| suku_cadang_id | Spare part reference | INT | - | N | N |
| qty | Spare part quantity used | INT | - | N | N |
| harga_satuan | Unit selling price | NUMERIC | 14,2 | N | N |
| subtotal | Item subtotal | NUMERIC | 14,2 | N | N |

**Entity Name: pembayaran**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Payment identifier | INT | - | N | N |
| transaksi_servis_id | Service transaction reference (unique) | INT | - | N | N |
| kasir_id | Cashier user reference | INT | - | N | N |
| no_pembayaran | Unique payment number | VARCHAR | 40 | N | N |
| tanggal_bayar | Payment date | TIMESTAMP | - | N | N |
| metode_bayar | Payment method | ENUM | - | N | N |
| total_tagihan | Total bill amount | NUMERIC | 14,2 | N | N |
| jumlah_bayar | Amount paid by customer | NUMERIC | 14,2 | N | N |
| kembalian | Change amount | NUMERIC | 14,2 | N | N |
| no_referensi | Transfer or QRIS reference number | VARCHAR | 100 | N | Y |
| catatan | Payment notes | VARCHAR | 255 | N | Y |
| created_at | Creation date | TIMESTAMP | - | N | N |

**Entity Name: kategori_sukucadang**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Spare part category identifier | INT | - | N | N |
| nama_kategori | Spare part category name | VARCHAR | 80 | N | N |
| deskripsi | Category description | VARCHAR | 255 | N | Y |
| created_at | Creation date | TIMESTAMP | - | N | N |

**Entity Name: supplier**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Supplier identifier | INT | - | N | N |
| kode_supplier | Unique supplier code | VARCHAR | 30 | N | N |
| nama_supplier | Supplier company name | VARCHAR | 150 | N | N |
| kontak_person | Contact person name | VARCHAR | 100 | N | Y |
| no_hp | Supplier phone number | VARCHAR | 25 | N | N |
| email | Supplier email | VARCHAR | 150 | N | Y |
| alamat | Supplier address | TEXT | - | N | Y |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: suku_cadang**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Spare part identifier | INT | - | N | N |
| kategori_id | Spare part category reference | INT | - | N | N |
| supplier_id | Default supplier reference | INT | - | N | Y |
| kode_sku | Unique SKU code | VARCHAR | 40 | N | N |
| nama_sukucadang | Spare part name | VARCHAR | 160 | N | N |
| satuan | Unit of measure (PCS, BOTOL, SET) | VARCHAR | 25 | N | N |
| harga_beli | Purchase price | NUMERIC | 14,2 | N | N |
| harga_jual | Selling price | NUMERIC | 14,2 | N | N |
| stok_saat_ini | Current stock quantity | INT | - | N | N |
| stok_minimum | Minimum stock threshold | INT | - | N | N |
| lokasi_rak | Warehouse rack location | VARCHAR | 40 | N | Y |
| aktif | Item active status | BOOLEAN | - | N | N |
| created_at | Creation date | TIMESTAMP | - | N | N |
| updated_at | Last updated date | TIMESTAMP | - | N | N |

**Entity Name: mutasi_stok**

| Attribute | Description | Type | Length | Multi Value [Y, N] | Null [Y, N] |
| --- | --- | --- | --- | --- | --- |
| id | Stock mutation identifier | INT | - | N | N |
| suku_cadang_id | Spare part reference | INT | - | N | N |
| supplier_id | Optional supplier reference | INT | - | N | Y |
| transaksi_servis_id | Optional service transaction reference | INT | - | N | Y |
| dicatat_oleh_id | Staff who recorded the mutation | INT | - | N | N |
| tipe_mutasi | Stock mutation type | ENUM | - | N | N |
| qty | Quantity changed | INT | - | N | N |
| stok_sebelum | Stock before mutation | INT | - | N | N |
| stok_sesudah | Stock after mutation | INT | - | N | N |
| harga_satuan | Unit price reference | NUMERIC | 14,2 | N | Y |
| no_referensi | PO or invoice reference number | VARCHAR | 100 | N | Y |
| catatan | Mutation remarks | TEXT | - | N | Y |
| created_at | Mutation date | TIMESTAMP | - | N | N |

#### Domain Values
| Attribute | Domain Values |
| --- | --- |
| nama_role (RoleName) | ADMIN, KASIR, MEKANIK, GUDANG |
| jenis_kendaraan (JenisKendaraan) | MOBIL, MOTOR |
| spesialisasi / jenis (CakupanKendaraan) | MOBIL, MOTOR, KEDUANYA |
| status (StatusMekanik) | TERSEDIA, SIBUK, NONAKTIF |
| status (StatusServis) | ANTRIAN, DIPERIKSA, DIKERJAKAN, SELESAI, DIBAYAR, BATAL |
| metode_bayar (MetodeBayar) | TUNAI, TRANSFER, QRIS, KARTU |
| tipe_mutasi (TipeMutasiStok) | MASUK_RESTOCK, KELUAR_SERVIS, PENYESUAIAN_OPNAME, RETUR |
| stok_saat_ini, stok_minimum | Integer greater than or equal to 0 |
| kilometer_terakhir, kilometer_saat_servis | Integer greater than or equal to 0 |
| qty (service and spare part details) | Integer greater than 0 |
| harga_jasa, harga_beli, harga_jual, total_biaya | Numeric greater than or equal to 0 |
| jumlah_bayar | Numeric greater than or equal to total_tagihan |

#### List of Transactions
**Functionality: Service & Payment Transaction**
| Transaction | Description |
| --- | --- |
| Create Service Order | Create a new service order for a registered customer vehicle. |
| Add Service & Spare Part Items | Add one or more services and spare parts to the service order. |
| Assign Mechanic & Update Status | Assign a mechanic and update status from ANTRIAN to SELESAI. |
| Deduct Spare Part Stock | Automatically deduct spare part stock and log KELUAR_SERVIS when service is completed. |
| Record Payment | Record customer payment and update the service order status to DIBAYAR. |

**Functionality: Spare Part Inventory & Reporting**
| Transaction | Description |
| --- | --- |
| Restock Spare Part | Add spare part stock from a supplier and record MASUK_RESTOCK in mutasi_stok. |
| Stock Opname Adjustment | Update spare part stock based on physical check and log PENYESUAIAN_OPNAME. |
| Return to Supplier | Reduce stock when returning items to a supplier and record RETUR. |
| View Reports | Display revenue, mechanic performance, low stock alerts, and stock mutation reports. |

#### Enterprise Constraints
1. Each staff account must belong to one role and have a unique email address.
2. Each vehicle must belong to one registered customer and one vehicle brand, with a unique license plate.
3. Each service order must refer to a valid customer, a vehicle owned by that customer, and the staff member who created it.
4. A service order may start without a mechanic while in ANTRIAN status until a mechanic is assigned.
5. Spare part stock and all price fields cannot be negative.
6. Service and spare part quantities in transaction details must be greater than zero.
7. Spare part stock is deducted only once when a service order reaches SELESAI or DIBAYAR status, and only if enough stock is available.
8. Each service order can have at most one payment record, and the payment amount must be greater than or equal to the total bill.
9. Service orders that are already paid (DIBAYAR) or cancelled (BATAL) cannot be modified or deleted.
10. Every stock change must be recorded in mutasi_stok with its previous and updated stock quantities.

### b. Logical Model
#### Functional Dependency
- id → nama_role, deskripsi, created_at (roles)
- id → role_id, nama_lengkap, email, password_hash, no_hp, aktif, created_at, updated_at (users)
- id → user_id, kode_mekanik, nama_mekanik, spesialisasi, no_hp, status, created_at, updated_at (mekanik)
- id → kode_pelanggan, nama_pelanggan, no_hp, email, alamat, catatan, created_at, updated_at (pelanggan)
- id → nama_merek, jenis, created_at (merek_kendaraan)
- id → pelanggan_id, merek_id, plat_nomor, jenis_kendaraan, model_tipe, tahun, warna, no_rangka, no_mesin, kilometer_terakhir, created_at, updated_at (kendaraan)
- id → nama_kategori, deskripsi, created_at (kategori_jasa)
- id → kategori_jasa_id, kode_jasa, nama_jasa, jenis_kendaraan, harga_jasa, estimasi_menit, aktif, created_at, updated_at (jasa_servis)
- id → no_invoice, pelanggan_id, kendaraan_id, mekanik_id, dibuat_oleh_id, tanggal_masuk, tanggal_selesai, kilometer_saat_servis, keluhan, catatan_mekanik, status, stok_terpotong, subtotal_jasa, subtotal_sukucadang, diskon, pajak, total_biaya, created_at, updated_at (transaksi_servis)
- id → transaksi_servis_id, jasa_servis_id, qty, harga_satuan, subtotal, catatan (detail_servis_jasa)
- id → transaksi_servis_id, suku_cadang_id, qty, harga_satuan, subtotal (detail_servis_sukucadang)
- id → transaksi_servis_id, kasir_id, no_pembayaran, tanggal_bayar, metode_bayar, total_tagihan, jumlah_bayar, kembalian, no_referensi, catatan, created_at (pembayaran)
- id → nama_kategori, deskripsi, created_at (kategori_sukucadang)
- id → kode_supplier, nama_supplier, kontak_person, no_hp, email, alamat, created_at, updated_at (supplier)
- id → kategori_id, supplier_id, kode_sku, nama_sukucadang, satuan, harga_beli, harga_jual, stok_saat_ini, stok_minimum, lokasi_rak, aktif, created_at, updated_at (suku_cadang)
- id → suku_cadang_id, supplier_id, transaksi_servis_id, dicatat_oleh_id, tipe_mutasi, qty, stok_sebelum, stok_sesudah, harga_satuan, no_referensi, catatan, created_at (mutasi_stok)

#### UNF
WorkshopForm(no_invoice, tanggal_masuk, tanggal_selesai, status, dibuat_oleh, role, kode_pelanggan, nama_pelanggan, no_hp, plat_nomor, nama_merek, jenis_kendaraan, model_tipe, kode_mekanik, nama_mekanik, keluhan, {kode_jasa, kategori_jasa, nama_jasa, qty_jasa, harga_jasa, subtotal_jasa}, {kode_sku, kategori_part, supplier, nama_sukucadang, qty_part, harga_jual, subtotal_part}, {tipe_mutasi, qty_mutasi, stok_sebelum, stok_sesudah}, diskon, pajak, total_biaya, no_pembayaran, tanggal_bayar, metode_bayar, jumlah_bayar, kembalian)

#### 1NF
Repeating groups are removed so all attributes hold single atomic values:
- ServiceOrder_1NF(transaksi_servis_id, no_invoice, pelanggan_id, nama_pelanggan, kendaraan_id, plat_nomor, merek_id, nama_merek, mekanik_id, nama_mekanik, dibuat_oleh_id, role_id, nama_role, tanggal_masuk, tanggal_selesai, status, total_biaya, no_pembayaran, metode_bayar, kasir_id)
- ServiceDetail_1NF(transaksi_servis_id, jasa_servis_id, kategori_jasa_id, nama_kategori, nama_jasa, qty, harga_satuan, subtotal)
- PartDetail_1NF(transaksi_servis_id, suku_cadang_id, kategori_id, nama_kategori, supplier_id, nama_supplier, nama_sukucadang, qty, harga_satuan, subtotal)
- StockMutation_1NF(mutasi_id, suku_cadang_id, supplier_id, transaksi_servis_id, dicatat_oleh_id, tipe_mutasi, qty, stok_sebelum, stok_sesudah)

#### 2NF
Partial dependencies on composite keys are removed by separating service and spare part master data from detail tables:
- ServiceOrder_2NF, detail_servis_jasa, JasaServis_2NF, detail_servis_sukucadang, SukuCadang_2NF, mutasi_stok

#### 3NF
Transitive dependencies between non-key attributes are removed, producing 16 normalized tables:
roles, users, mekanik, pelanggan, merek_kendaraan, kendaraan, kategori_jasa, jasa_servis, transaksi_servis, detail_servis_jasa, detail_servis_sukucadang, pembayaran, kategori_sukucadang, supplier, suku_cadang, mutasi_stok.

#### BCNF
All 16 tables satisfy BCNF because every determinant in each table is a candidate key (surrogate primary key id or unique key such as email, plat_nomor, no_invoice, kode_sku, and no_pembayaran).

### c. Physical Model
#### View

**1. vw_ringkasan_servis**
Displays a summary of service transactions along with customer, vehicle, mechanic, and payment method.
```sql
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
```

**2. vw_stok_menipis**
Displays active spare parts whose current stock is less than or equal to the minimum stock threshold.
```sql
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
```

**3. vw_kinerja_mekanik**
Displays the number of completed services, total labor value, and total revenue handled by each mechanic.
```sql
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
```

#### Stored Procedure

**1. sp_catat_pembayaran**
Records a customer payment into the pembayaran table, calculates change, and updates the service order status to DIBAYAR.
```sql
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
```

**2. sp_restock_sukucadang**
Adds spare part stock from a supplier, updates the purchase price, and inserts a MASUK_RESTOCK record into mutasi_stok.
```sql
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
```

### d. Appendix
#### The example of data based on ERD model
![ERD Bengkel Faye](./erd_bengkel_faye.png)

**Table: roles & users**
| User ID | Role | Nama Lengkap | Email | No HP | Aktif |
| --- | --- | --- | --- | --- | --- |
| 1 | ADMIN | Budi Santoso | admin@bengkel.id | 081110001001 | true |
| 2 | KASIR | Siti Rahmawati | kasir@bengkel.id | 081110001002 | true |
| 3 | MEKANIK | Andi Prasetyo | mekanik@bengkel.id | 081110001003 | true |
| 4 | GUDANG | Rudi Hartono | gudang@bengkel.id | 081110001004 | true |

**Table: mekanik**
| ID | User ID | Kode | Nama Mekanik | Spesialisasi | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | 3 | MEK-001 | Andi Prasetyo | KEDUANYA | TERSEDIA |
| 2 | NULL | MEK-002 | Dedi Kurniawan | MOBIL | SIBUK |
| 3 | NULL | MEK-003 | Fajar Nugroho | MOTOR | TERSEDIA |

**Table: pelanggan & kendaraan**
| Kode | Nama Pelanggan | Plat Nomor | Merek | Jenis | Model / Tipe | Tahun | KM |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PLG-0001 | Hendra Wijaya | B 1428 KJS | Toyota | MOBIL | Avanza Veloz 1.5 AT | 2022 | 42500 |
| PLG-0002 | Dewi Lestari | B 4821 SXT | Honda | MOTOR | Vario 160 ABS | 2023 | 12400 |
| PLG-0003 | Reza Mahendra | B 2910 PQR | Honda | MOBIL | HR-V E CVT | 2021 | 58300 |
| PLG-0004 | Nadia Putri | B 6192 UYW | Yamaha | MOTOR | NMAX 155 Connected | 2024 | 6200 |

**Table: suku_cadang**
| Kode SKU | Nama Suku Cadang | Kategori | Harga Beli | Harga Jual | Stok | Min | Rak |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OLI-MBL-5W30 | Oli Mesin Mobil Full Synthetic 5W-30 (4L) | Oli & Pelumas | 320000 | 425000 | 18 | 5 | RAK-A1 |
| OLI-MTR-MPX2 | Oli Motor Matic 10W-30 (0.8L) | Oli & Pelumas | 42000 | 62000 | 35 | 10 | RAK-A2 |
| FLT-OLI-TYT | Filter Oli Toyota Avanza / Rush Original | Filter | 35000 | 55000 | 14 | 5 | RAK-B1 |
| FLT-UDR-HND | Filter Udara Honda HR-V / BR-V | Filter | 95000 | 145000 | 3 | 5 | RAK-B2 |
| BUS-IRD-MBL | Busi Iridium Mobil | Pengapian & Kelistrikan | 75000 | 115000 | 4 | 8 | RAK-D1 |

**Table: transaksi_servis & pembayaran**
| No Invoice | Pelanggan | Plat Nomor | Mekanik | Status | Total Biaya | Pembayaran |
| --- | --- | --- | --- | --- | --- | --- |
| INV-2026-0001 | Hendra Wijaya | B 1428 KJS | Dedi Kurniawan | DIBAYAR | 880000 | PAY-2026-0001 (QRIS) |
| INV-2026-0002 | Dewi Lestari | B 4821 SXT | Andi Prasetyo | SELESAI | 269000 | - |
| INV-2026-0003 | Reza Mahendra | B 2910 PQR | Andi Prasetyo | DIKERJAKAN | 775000 | - |
| INV-2026-0004 | Nadia Putri | B 6192 UYW | Fajar Nugroho | ANTRIAN | 177000 | - |

**Table: mutasi_stok**
| Kode SKU | Tipe Mutasi | Qty | Stok Sblm | Stok Ssdh | No Referensi | Dicatat Oleh |
| --- | --- | --- | --- | --- | --- | --- |
| OLI-MBL-5W30 | MASUK_RESTOCK | 20 | 0 | 20 | PO-SUP-2026-01 | Rudi Hartono |
| OLI-MBL-5W30 | KELUAR_SERVIS | 1 | 19 | 18 | INV-2026-0001 | Siti Rahmawati |
| FLT-OLI-TYT | KELUAR_SERVIS | 1 | 15 | 14 | INV-2026-0001 | Siti Rahmawati |
| OLI-MTR-MPX2 | KELUAR_SERVIS | 1 | 36 | 35 | INV-2026-0002 | Andi Prasetyo |
| OLI-GRD-120 | KELUAR_SERVIS | 1 | 29 | 28 | INV-2026-0002 | Andi Prasetyo |

#### The example of data based on views

**`1. SELECT * FROM vw_ringkasan_servis;`**
| no_invoice | nama_pelanggan | plat_nomor | nama_merek | model_tipe | status | total_biaya | metode_bayar |
| --- | --- | --- | --- | --- | --- | --- | --- |
| INV-2026-0001 | Hendra Wijaya | B 1428 KJS | Toyota | Avanza Veloz 1.5 AT | DIBAYAR | 880000.00 | QRIS |
| INV-2026-0002 | Dewi Lestari | B 4821 SXT | Honda | Vario 160 ABS | SELESAI | 269000.00 | NULL |
| INV-2026-0003 | Reza Mahendra | B 2910 PQR | Honda | HR-V E CVT | DIKERJAKAN | 775000.00 | NULL |
| INV-2026-0004 | Nadia Putri | B 6192 UYW | Yamaha | NMAX 155 Connected | ANTRIAN | 177000.00 | NULL |

**`2. SELECT * FROM vw_stok_menipis;`**
| kode_sku | nama_sukucadang | nama_kategori | stok_saat_ini | stok_minimum | lokasi_rak | nama_supplier |
| --- | --- | --- | --- | --- | --- | --- |
| FLT-UDR-HND | Filter Udara Honda HR-V / BR-V | Filter | 3 | 5 | RAK-B2 | CV Astra Part Mandiri |
| BUS-IRD-MBL | Busi Iridium Mobil | Pengapian & Kelistrikan | 4 | 8 | RAK-D1 | CV Astra Part Mandiri |

**`3. SELECT * FROM vw_kinerja_mekanik;`**
| kode_mekanik | nama_mekanik | spesialisasi | jumlah_servis_selesai | total_nilai_jasa | total_omzet |
| --- | --- | --- | --- | --- | --- |
| MEK-001 | Andi Prasetyo | KEDUANYA | 1 | 185000.00 | 269000.00 |
| MEK-002 | Dedi Kurniawan | MOBIL | 1 | 425000.00 | 880000.00 |
| MEK-003 | Fajar Nugroho | MOTOR | 0 | 0.00 | 0.00 |

#### The example of data based on stored procedures

**`1. CALL sp_catat_pembayaran(2, 2, 'PAY-2026-0002', 'TUNAI', 300000, 'Lunas tunai');`**
Result after execution (recording payment for INV-2026-0002 with total bill Rp 269.000):
| Table | Field | Before | After |
| --- | --- | --- | --- |
| pembayaran | PAY-2026-0002 | (not recorded) | metode=TUNAI, total=269000, bayar=300000, kembalian=31000 |
| transaksi_servis | INV-2026-0002 (status) | SELESAI | DIBAYAR |

**`2. CALL sp_restock_sukucadang(5, 2, 4, 10, 95000, 'PO-SUP-2026-02', 'Restock filter udara');`**
Result after execution (adding 10 units of FLT-UDR-HND from CV Astra Part Mandiri):
| Table | Field | Before | After |
| --- | --- | --- | --- |
| suku_cadang | FLT-UDR-HND (stok_saat_ini) | 3 | 13 |
| mutasi_stok | New record (MASUK_RESTOCK) | (not recorded) | qty=10, stok_sebelum=3, stok_sesudah=13, ref=PO-SUP-2026-02 |

### e. Lampiran
- Repository website: https://github.com/Farielllll/db-bengkel
- Database query: docs/database_query.sql

### f. Pembagian tugas
- Query database: [Isi nama anggota]
- Website: [Isi nama anggota]
- Laporan: [Isi nama anggota]
