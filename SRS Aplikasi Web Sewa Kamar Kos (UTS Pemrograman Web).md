# Software Requirements Specification (SRS)

**Aplikasi Web Full-Stack Sewa Kamar Kos – "KosKu****"**

UTS Pemrograman Web (TR-1530) 2026/2027 · Studi kasus nomor 8 · Mengacu ISO/IEC/IEEE 29148 (diringkas)

Nama: \[Erlangga Aditya Delfiana\] · NIM: \[241010008\] · Versi 1.0

## 1. Pendahuluan

### 1.1 Tujuan

Dokumen ini menetapkan kebutuhan perangkat lunak aplikasi KosKu, yaitu aplikasi web untuk mengelola daftar kamar kos, pengajuan sewa, tagihan bulanan, dan bukti pembayaran. Dokumen menjadi acuan bagi pengembang back-end, basis data, dan front-end.

### 1.2 Ruang Lingkup

**Termasuk:** manajemen properti dan kamar, pencarian kamar, pengajuan sewa, persetujuan sewa, pembuatan tagihan bulanan, unggah dan verifikasi bukti bayar, dashboard per peran, manajemen pengguna.

**Tidak termasuk:** pembayaran online otomatis (payment gateway), chat real-time, aplikasi mobile native, dan pembukuan akuntansi lengkap.

### 1.3 Definisi dan Singkatan

- **Properti**: satu bangunan kos milik seorang pemilik; satu properti memiliki banyak kamar.
- **Kamar**: unit sewa dengan harga bulanan dan status (tersedia, terisi, perawatan).
- **Pengajuan sewa**: permohonan penyewa atas sebuah kamar dengan tanggal mulai dan durasi.
- **Sewa aktif**: hubungan sewa yang sudah disetujui antara penyewa dan kamar.
- **Tagihan**: kewajiban bayar bulanan atas sewa aktif.
- **Bukti bayar**: berkas gambar/PDF yang diunggah penyewa sebagai bukti pembayaran tagihan.
- **MoSCoW**: Must, Should, Could, Won't.
- **UU PDP**: UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.

## 2. Deskripsi Produk

### 2.1 Konteks Sistem

KosKu adalah aplikasi web mandiri dengan arsitektur full-stack: front-end Next.js, API Express (Node.js), basis data PostgreSQL (Prisma), dan penyimpanan berkas untuk foto kamar serta bukti bayar. Pengguna mengakses melalui peramban. Pembayaran dilakukan di luar sistem (transfer bank/e-wallet), lalu dicatat melalui unggah bukti bayar.

### 2.2 Aktor dan Karakteristik

- **Admin**: mengelola seluruh pengguna dan memantau data platform; mahir menggunakan aplikasi web; tidak ikut transaksi sewa.
- **Pemilik**: pemilik satu atau lebih properti kos; mengelola kamar, menyetujui pengajuan, dan memverifikasi pembayaran; literasi digital menengah.
- **Penyewa**: mencari kamar, mengajukan sewa, dan membayar tagihan; sebagian besar mengakses lewat ponsel.

### 2.3 Asumsi

1. Satu kamar hanya dapat dihuni oleh satu penyewa utama dalam satu periode.
2. Tagihan dibuat setiap bulan pada tanggal jatuh tempo mengikuti tanggal mulai sewa.
3. Pembayaran dilakukan manual; verifikasi oleh pemilik dalam waktu wajar.
4. Satu pemilik dapat memiliki banyak properti; akun pemilik dibuat atau disetujui oleh admin.
5. Registrasi mandiri hanya untuk peran penyewa.
6. Mata uang Rupiah, zona waktu WIB, antarmuka berbahasa Indonesia.
7. Denda keterlambatan tidak dihitung otomatis pada versi 1.0.

### 2.4 Batasan

1. Teknologi wajib: Next.js, Node.js/Express berlapis, PostgreSQL, Prisma, Zod.
2. Autentikasi memakai JWT di cookie httpOnly.
3. Berkas unggahan dibatasi 2 MB (foto) dan 5 MB (bukti bayar), hanya JPG, PNG, atau PDF.
4. Seluruh endpoint berprefix `/api/v1`.

## 3. Kebutuhan Fungsional

Format: user story, kriteria penerimaan (KP) yang dapat diuji, dan prioritas MoSCoW.

### FR-01 Registrasi dan Login (Must)

*Sebagai calon penyewa, saya ingin mendaftar dan masuk ke akun agar dapat mengajukan sewa.*

- KP1: Registrasi dengan nama, email unik, nomor telepon, dan kata sandi minimal 8 karakter berhasil dan akun berperan penyewa.
- KP2: Email yang sudah terdaftar ditolak dengan status 409.
- KP3: Login dengan kredensial benar menghasilkan sesi; kredensial salah menghasilkan 401 tanpa membocorkan mana yang salah.

### FR-02 Kelola Properti dan Kamar (Must)

*Sebagai pemilik, saya ingin menambah, mengubah, dan menonaktifkan properti serta kamar agar informasi sewa selalu akurat.*

- KP1: Pemilik dapat membuat kamar dengan nomor kamar, tipe, harga bulanan (> 0), fasilitas, dan foto.
- KP2: Nomor kamar harus unik dalam satu properti; duplikat ditolak 409.
- KP3: Pemilik hanya dapat mengubah properti dan kamar miliknya; selain itu 403.
- KP4: Kamar yang sedang terisi tidak dapat dihapus.

### FR-03 Pencarian dan Detail Kamar (Must)

*Sebagai penyewa, saya ingin mencari kamar dengan filter dan melihat detailnya agar dapat memutuskan mengajukan sewa.*

- KP1: Daftar mendukung pencarian teks, filter kota, rentang harga, tipe, dan status tersedia.
- KP2: Hasil terpaginasi (default 10 per halaman) dengan metadata total dan jumlah halaman.
- KP3: Pengurutan hanya pada kolom yang diizinkan (harga, tanggal dibuat); kolom lain ditolak 400.
- KP4: Detail kamar menampilkan foto, harga, fasilitas, dan status ketersediaan; ID yang tidak ada menghasilkan 404.

### FR-04 Pengajuan Sewa (Must)

*Sebagai penyewa, saya ingin mengajukan sewa suatu kamar agar dapat menempatinya.*

- KP1: Pengajuan berisi kamar, tanggal mulai (tidak di masa lalu), dan durasi 1–12 bulan; status awal "menunggu".
- KP2: Kamar yang tidak tersedia ditolak 409.
- KP3: Penyewa tidak boleh memiliki dua pengajuan menunggu untuk kamar yang sama.
- KP4: Penyewa hanya dapat melihat dan membatalkan pengajuannya sendiri.

### FR-05 Persetujuan Pengajuan (Must)

*Sebagai pemilik, saya ingin menyetujui atau menolak pengajuan agar hanya penyewa yang sesuai yang menempati kamar.*

- KP1: Pemilik hanya melihat pengajuan untuk kamar miliknya.
- KP2: Persetujuan membuat sewa aktif dan mengubah status kamar menjadi terisi dalam satu transaksi.
- KP3: Pengajuan lain untuk kamar yang sama otomatis berstatus ditolak setelah satu disetujui.
- KP4: Penolakan wajib menyertakan alasan.

### FR-06 Pembuatan Tagihan Bulanan (Must)

*Sebagai penyewa, saya ingin menerima tagihan bulanan yang jelas agar tahu jumlah dan jatuh tempo.*

- KP1: Sistem membuat satu tagihan per bulan per sewa aktif dengan nominal sesuai harga kamar dan tanggal jatuh tempo.
- KP2: Tagihan periode yang sama tidak boleh ganda (dijamin constraint unik).
- KP3: Penyewa hanya dapat melihat tagihan miliknya; pemilik hanya tagihan kamar miliknya.

### FR-07 Unggah dan Verifikasi Bukti Bayar (Must)

*Sebagai penyewa, saya ingin mengunggah bukti pembayaran, dan sebagai pemilik saya ingin memverifikasinya, agar status tagihan akurat.*

- KP1: Unggahan menerima JPG, PNG, atau PDF hingga 5 MB; jenis atau ukuran lain ditolak 400.
- KP2: Setelah unggah, status tagihan menjadi "menunggu verifikasi".
- KP3: Tagihan yang sudah lunas tidak dapat menerima bukti baru.
- KP4: Pemilik dapat menyetujui (status lunas) atau menolak dengan alasan, hanya untuk tagihan kamar miliknya; selain itu 403.

### FR-08 Manajemen Pengguna (Should)

*Sebagai admin, saya ingin mengelola akun pengguna agar platform aman dan tertib.*

- KP1: Admin dapat membuat akun pemilik, menonaktifkan akun, dan melihat daftar pengguna terpaginasi.
- KP2: Akun nonaktif tidak dapat login (403).
- KP3: Peran selain admin tidak dapat mengakses fitur ini (403).

## 4. Kebutuhan Non-Fungsional

- **NFR-01 Keamanan (Must):** kata sandi di-hash bcrypt (cost ≥ 12); token di cookie httpOnly, Secure, SameSite; seluruh endpoint kecuali login, registrasi, dan daftar kamar publik wajib terautentikasi; rate limit login maksimal 5 percobaan/menit per IP; tidak ada temuan kritis pada pengecekan OWASP Top 10:2021 yang dipetakan.
- **NFR-02 Performa (Must):** waktu respons API p95 ≤ 500 ms untuk 100 pengguna bersamaan pada endpoint daftar dan detail; Largest Contentful Paint halaman daftar kamar ≤ 2,5 detik pada jaringan 4G.
- **NFR-03 Ketersediaan (Should):** uptime ≥ 99% per bulan; pencadangan basis data harian dengan retensi 7 hari; RTO ≤ 4 jam.
- **NFR-04 Kompatibilitas (Must):** berfungsi pada dua versi terbaru Chrome, Firefox, Edge, dan Safari; tata letak responsif untuk lebar layar 360 px hingga desktop.
- **NFR-05 Kemudahan Pemeliharaan (Should):** arsitektur berlapis route–controller–service; cakupan uji otomatis service ≥ 70%; lint dan format otomatis lolos di CI; seluruh endpoint terdokumentasi OpenAPI.
- **NFR-06 Pelindungan Data Pribadi (Must):** data pribadi (nama, email, telepon, bukti bayar) hanya dikumpulkan seperlunya; persetujuan penggunaan data ditampilkan saat registrasi; pengguna dapat meminta penghapusan atau anonimisasi akun; bukti bayar hanya dapat diunduh oleh penyewa terkait, pemilik terkait, dan admin; data pribadi tidak muncul di log aplikasi.
- **NFR-07 Kegunaan (Could):** penyewa baru dapat menyelesaikan pengajuan sewa tanpa bantuan dalam ≤ 5 menit pada uji dengan 5 pengguna.

## 5. Use Case dan Matriks Akses

### 5.1 Diagram Use Case

&#91;embedded content: use case KosKu · 3 aktor, 9 use case\]

Penyewa dan pemilik sama-sama melihat tagihan (UC-04); hanya admin yang mengelola pengguna (UC-09). Tagihan bulanan dibuat otomatis oleh sistem, bukan oleh aktor.

### 5.2 Matriks Akses (Peran × Resource × Aksi)

Keterangan: ✓ = diizinkan penuh, ✓\* = hanya data miliknya (aturan di 5.3), – = ditolak (403), Publik = tanpa login.

| Resource | Aksi | Admin | Pemilik | Penyewa |
| --- | --- | --- | --- | --- |
| Akun | Registrasi (penyewa) | – | – | Publik |
| Akun | Login, refresh token, logout | ✓ | ✓ | ✓ |
| Akun | Lihat dan ubah profil | ✓\* | ✓\* | ✓\* |
| Pengguna | Lihat daftar | ✓ | – | – |
| Pengguna | Buat akun pemilik, nonaktifkan akun | ✓ | – | – |
| Properti | Create, update, nonaktifkan | – | ✓\* | – |
| Properti | Read | ✓ | ✓\* | Publik |
| Kamar | Create, update | – | ✓\* | – |
| Kamar | Delete (hanya jika tidak terisi) | – | ✓\* | – |
| Kamar | Read daftar dan detail | ✓ | ✓\* | Publik |
| Pengajuan sewa | Create | – | – | ✓ |
| Pengajuan sewa | Read | ✓ | ✓\* | ✓\* |
| Pengajuan sewa | Batalkan (status menunggu) | – | – | ✓\* |
| Pengajuan sewa | Setujui atau tolak | – | ✓\* | – |
| Tagihan | Read | ✓ | ✓\* | ✓\* |
| Tagihan | Create (otomatis) | Sistem | Sistem | Sistem |
| Bukti bayar | Create (unggah) | – | – | ✓\* |
| Bukti bayar | Read (unduh) | ✓ | ✓\* | ✓\* |
| Bukti bayar | Verifikasi (lunas atau tolak) | – | ✓\* | – |

### 5.3 Aturan Kepemilikan Data

1. **Pemilik** hanya mengakses properti yang `owner_id`-nya sama dengan ID-nya, serta kamar, pengajuan, tagihan, dan bukti bayar yang berada di bawah properti tersebut.
2. **Penyewa** hanya mengakses pengajuan, tagihan, dan bukti bayar yang `tenant_id`-nya sama dengan ID-nya.
3. **Admin** bersifat baca-saja pada data transaksi (pengajuan, tagihan, bukti bayar) dan tidak dapat menyetujui atau memverifikasi.
4. Pelanggaran kepemilikan menghasilkan **403**; jika keberadaan data tidak boleh diketahui peminta, API mengembalikan **404**.
5. Pemeriksaan kepemilikan dilakukan di lapisan service, bukan hanya di front-end.

## 6. Mockup dan User Flow

Wireframe layar kunci (M-01 sampai M-05) dan satu user flow end-to-end.

### 6.1 M-01 Login dan Registrasi

&#91;embedded content: M-01 login dan registrasi\]

Registrasi mandiri hanya untuk penyewa; akun pemilik dibuat oleh admin (FR-01, FR-08).

### 6.2 M-02 Dashboard per Peran

&#91;embedded content: M-02 dashboard penyewa, pemilik, admin\]

Setiap peran hanya melihat ringkasan datanya sendiri sesuai aturan kepemilikan pada 5.3.

### 6.3 M-03 Daftar Kamar

&#91;embedded content: M-03 daftar kamar\]

Pencarian, filter, pengurutan, dan pagination mengikuti konvensi daftar data pada rancangan API (FR-03).

### 6.4 M-04 Formulir Tambah/Ubah Kamar

&#91;embedded content: M-04 formulir tambah kamar dengan galat\]

Pesan galat berasal dari respons validasi API (400 atau 409) dan ditampilkan di bawah kolom terkait (FR-02).

### 6.5 M-05 Detail Kamar

&#91;embedded content: M-05 detail kamar dan formulir ajukan sewa\]

Formulir pengajuan sewa ada di halaman detail (FR-03, FR-04).

### 6.6 User Flow End-to-End: Proses Inti Sewa Kamar

&#91;embedded content: user flow proses inti · 3 pelaku, 2 keputusan\]

Alur ini mencakup UC-02 sampai UC-08 (FR-03 sampai FR-07). Pengajuan yang ditolak mengembalikan penyewa ke pencarian; bukti bayar yang tidak valid mengembalikan penyewa ke langkah unggah ulang.

## 7. Rancangan Arsitektur

### 7.1 Diagram Komponen

&#91;embedded content: diagram komponen KosKu\]

Next.js menyajikan halaman; Express API menjadi satu-satunya pintu ke PostgreSQL dan penyimpanan berkas. Browser memanggil API langsung (CSR), sedangkan Next.js memanggilnya dari server (SSR) dengan meneruskan cookie httpOnly.

### 7.2 Alur Request-Response: Ajukan Sewa (FR-04)

&#91;embedded content: sequence diagram: ajukan sewa (FR-04)\]

Path lengkap endpoint: `POST /api/v1/rental-requests`. Pengecekan kamar tersedia dan INSERT pengajuan dijalankan dalam satu transaksi di service agar dua penyewa tidak mengambil slot yang sama.

### 7.3 Strategi Rendering per Halaman

| Halaman | Strategi | Alasan |
| --- | --- | --- |
| Beranda (publik) | SSG | Konten statis, dimuat cepat, ramah SEO |
| Daftar kamar (publik) | SSR | Data berubah-ubah, perlu SEO, filter berada di query string |
| Detail kamar (publik) | SSR | Data per kamar harus terbaru; formulir ajukan sewa berupa client component |
| Login dan registrasi | CSR | Formulir interaktif, tidak perlu SEO |
| Dashboard (semua peran) | SSR (tanpa cache) | Halaman terproteksi; cookie diteruskan ke API sehingga data tampil tanpa berkedip |
| Daftar pengajuan, tagihan, pengguna | CSR | Data pribadi, sering berubah, filter dan pagination tanpa muat ulang halaman |
| Formulir kamar dan unggah bukti bayar | CSR | Interaktif; galat validasi dan unggah multipart berasal dari API |

### 7.4 Struktur Monorepo

```
kosku/
├── api/                    # Express + Prisma
│   ├── prisma/             # schema.prisma, migrations, seed.ts
│   ├── src/
│   │   ├── routes/         # path + rantai middleware
│   │   ├── controllers/    # baca request, panggil service, kirim response
│   │   ├── services/       # logika bisnis, kepemilikan data, transaksi
│   │   ├── middlewares/    # auth, role, validate, upload, rateLimit, errorHandler
│   │   ├── schemas/        # skema Zod
│   │   ├── utils/          # AppError, hash, token
│   │   ├── jobs/           # pembuatan tagihan bulanan
│   │   ├── app.ts          # Express app, Helmet, CORS
│   │   └── server.ts
│   └── tests/
├── web/                    # Next.js (App Router)
│   ├── app/                # halaman dan layout per peran
│   ├── components/
│   └── lib/                # klien API (fetch + credentials)
├── package.json            # npm workspaces
└── README.md
```

Berkas unggahan disimpan di folder `uploads/` di luar repositori Git.

### 7.5 Lapisan Aplikasi dan Error Handling Terpusat

| Lapisan | Tanggung jawab | Tidak boleh |
| --- | --- | --- |
| Route | Memetakan path ke rantai middleware (rate limit, auth, peran, validasi) lalu controller | Berisi logika bisnis |
| Controller | Mengambil data tervalidasi dari request, memanggil service, menentukan status code dan format `data` + `meta` | Mengakses Prisma langsung |
| Service | Aturan bisnis, pemeriksaan kepemilikan, transaksi Prisma, melempar `AppError` | Mengetahui `req` atau `res` |
| Error handler | Satu middleware di akhir yang mengubah semua galat menjadi respons seragam | Membocorkan detail internal ke klien |

Pemetaan galat: `ZodError` menjadi 400, token tidak ada atau tidak valid 401, peran atau kepemilikan salah 403, data tidak ada 404 (termasuk Prisma P2025), duplikat atau konflik status 409 (termasuk Prisma P2002), dan galat tak terduga 500 tanpa detail internal. Format galat seragam:

```json
{ "error": { "code": "ROOM_NOT_AVAILABLE", "message": "Kamar tidak tersedia", "details": [] } }
```

## 8. Rancangan Basis Data

### 8.1 ERD

&#91;embedded content: ERD KosKu · 10 tabel\]

Relasi one-to-many: `users` ke `properties`, `properties` ke `rooms`, `rooms` ke `rental_requests`, `rentals` ke `invoices`, dan lainnya. Relasi many-to-many: `rooms` dan `facilities` melalui tabel penghubung eksplisit `room_facilities` dengan primary key komposit. Satu `rental_requests` menghasilkan paling banyak satu `rentals` (1:1). Penyewa dan kamar pada sewa aktif diperoleh melalui `rental_requests`, sehingga `rentals` tidak menyimpan salinannya.

### 8.2 Kamus Data

Tipe enum: `Role` (ADMIN, OWNER, TENANT), `RoomStatus` (AVAILABLE, OCCUPIED, MAINTENANCE), `RequestStatus` (PENDING, APPROVED, REJECTED, CANCELLED), `RentalStatus` (ACTIVE, ENDED), `InvoiceStatus` (UNPAID, AWAITING\_VERIFICATION, PAID), `ProofStatus` (PENDING, APPROVED, REJECTED). Semua PK bertipe UUID dengan default `gen_random_uuid()`.

#### users

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK | Identitas pengguna |
| name | VARCHAR(100) | NOT NULL | Nama lengkap |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Untuk login |
| phone | VARCHAR(20) | NOT NULL | Nomor telepon (data pribadi) |
| password\_hash | VARCHAR(100) | NOT NULL | Hash bcrypt |
| role | ENUM Role | NOT NULL, DEFAULT TENANT | Peran pengguna |
| is\_active | BOOLEAN | NOT NULL, DEFAULT true | Akun nonaktif tidak dapat login |
| created\_at, updated\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Jejak waktu |

#### refresh\_tokens

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| user\_id | UUID | FK users, NOT NULL, ON DELETE CASCADE | Pemilik token |
| token\_hash | VARCHAR(64) | UNIQUE, NOT NULL | Hash SHA-256 token, bukan token asli |
| expires\_at | TIMESTAMPTZ | NOT NULL | Masa berlaku |
| revoked\_at | TIMESTAMPTZ | NULL | Terisi saat dirotasi atau logout |
| created\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |

#### properties

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| owner\_id | UUID | FK users, NOT NULL | Pemilik properti |
| name | VARCHAR(120) | NOT NULL | Nama kos |
| address | TEXT | NOT NULL | Alamat lengkap |
| city | VARCHAR(80) | NOT NULL | Untuk filter kota |
| rules | TEXT | NULL | Aturan kos |
| is\_active | BOOLEAN | NOT NULL, DEFAULT true | Nonaktif = tidak tampil di daftar publik |
| created\_at, updated\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |

#### rooms

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| property\_id | UUID | FK properties, NOT NULL | Properti induk |
| room\_number | VARCHAR(20) | NOT NULL | Unik per properti |
| type | VARCHAR(40) | NOT NULL | Tipe kamar |
| monthly\_price | NUMERIC(12,2) | NOT NULL, CHECK (monthly\_price > 0) | Harga per bulan (Rp) |
| status | ENUM RoomStatus | NOT NULL, DEFAULT AVAILABLE | Ketersediaan |
| photo\_paths | TEXT\[\] | NOT NULL, DEFAULT '{}' | Path foto di penyimpanan berkas |
| created\_at, updated\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |
| (property\_id, room\_number) |  | UNIQUE | Mencegah nomor kamar ganda |

#### facilities

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| name | VARCHAR(60) | UNIQUE, NOT NULL | Misalnya AC, Wi-Fi |

#### room\_facilities (tabel penghubung)

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| room\_id | UUID | FK rooms, ON DELETE CASCADE |  |
| facility\_id | UUID | FK facilities, ON DELETE RESTRICT |  |
| (room\_id, facility\_id) |  | PK komposit | Satu fasilitas tidak ganda pada satu kamar |

#### rental\_requests

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| room\_id | UUID | FK rooms, NOT NULL | Kamar yang diajukan |
| tenant\_id | UUID | FK users, NOT NULL | Penyewa pengaju |
| start\_date | DATE | NOT NULL | Tanggal mulai sewa |
| months | SMALLINT | NOT NULL, CHECK (months BETWEEN 1 AND 12) | Durasi |
| status | ENUM RequestStatus | NOT NULL, DEFAULT PENDING |  |
| rejection\_reason | TEXT | NULL, CHECK (status <> 'REJECTED' OR rejection\_reason IS NOT NULL) | Wajib saat ditolak |
| decided\_at | TIMESTAMPTZ | NULL | Waktu keputusan pemilik |
| created\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |

#### rentals

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| request\_id | UUID | FK rental\_requests, UNIQUE, NOT NULL | Pengajuan yang disetujui |
| start\_date | DATE | NOT NULL |  |
| end\_date | DATE | NOT NULL, CHECK (end\_date > start\_date) |  |
| status | ENUM RentalStatus | NOT NULL, DEFAULT ACTIVE |  |
| created\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |

#### invoices

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| rental\_id | UUID | FK rentals, NOT NULL |  |
| period | DATE | NOT NULL | Tanggal awal periode tagihan |
| due\_date | DATE | NOT NULL | Jatuh tempo |
| amount | NUMERIC(12,2) | NOT NULL, CHECK (amount > 0) | Nominal tagihan |
| status | ENUM InvoiceStatus | NOT NULL, DEFAULT UNPAID |  |
| paid\_at | TIMESTAMPTZ | NULL | Terisi saat lunas |
| created\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |
| (rental\_id, period) |  | UNIQUE | Satu tagihan per periode |

#### payment\_proofs

| Kolom | Tipe | Constraint | Keterangan |
| --- | --- | --- | --- |
| id | UUID | PK |  |
| invoice\_id | UUID | FK invoices, NOT NULL |  |
| file\_path | VARCHAR(255) | NOT NULL | Nama berkas acak di penyimpanan |
| mime\_type | VARCHAR(50) | NOT NULL | image/jpeg, image/png, application/pdf |
| size\_bytes | INTEGER | NOT NULL, CHECK (size\_bytes <= 5242880) | Maksimal 5 MB |
| status | ENUM ProofStatus | NOT NULL, DEFAULT PENDING |  |
| reject\_reason | TEXT | NULL | Alasan penolakan |
| verified\_by | UUID | FK users, NULL | Pemilik pemverifikasi |
| verified\_at | TIMESTAMPTZ | NULL |  |
| created\_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |  |

### 8.3 Index yang Diusulkan

| Index | Alasan |
| --- | --- |
| `users(email)` UNIQUE | Pencarian saat login dan pencegahan email ganda |
| `refresh_tokens(token_hash)` UNIQUE, `(user_id)` | Validasi refresh token dan pencabutan semua token pengguna |
| `properties(owner_id)` | Daftar properti pemilik dan pemeriksaan kepemilikan |
| `rooms(property_id, room_number)` UNIQUE | Mencegah nomor kamar ganda; prefix `property_id` melayani join |
| `rooms(status, monthly_price)` | Filter daftar publik (tersedia dan rentang harga) serta pengurutan harga |
| `properties(city)` dan GIN trigram `pg_trgm` pada `name, address` | Filter kota dan pencarian teks `ILIKE` |
| `room_facilities(facility_id)` | Filter kamar menurut fasilitas (PK sudah melayani `room_id`) |
| `rental_requests(tenant_id, created_at DESC)` | Riwayat pengajuan penyewa |
| `rental_requests(room_id, status)` | Pengajuan menunggu per kamar untuk pemilik |
| UNIQUE parsial `rental_requests(room_id, tenant_id) WHERE status = 'PENDING'` | Satu pengajuan menunggu per penyewa per kamar (migrasi SQL mentah) |
| `invoices(rental_id, period)` UNIQUE | Tagihan tidak ganda dan idempoten saat job berjalan ulang |
| `invoices(status, due_date)` | Antrean verifikasi dan tagihan jatuh tempo |
| `payment_proofs(invoice_id)` | Mengambil bukti bayar suatu tagihan |

### 8.4 Operasi yang Wajib Memakai Transaksi

| Operasi | Isi transaksi | Alasan |
| --- | --- | --- |
| Buat pengajuan sewa | Cek kamar AVAILABLE, cek duplikat PENDING, INSERT pengajuan | Mencegah balapan dua pengaju pada kamar yang sama |
| Setujui pengajuan | UPDATE pengajuan menjadi APPROVED, INSERT rental, UPDATE kamar menjadi OCCUPIED, tolak pengajuan PENDING lain pada kamar itu | Semua berhasil atau tidak sama sekali; update kamar bersyarat `status = AVAILABLE` dan dicek jumlah baris |
| Terbitkan tagihan bulanan | INSERT tagihan per sewa aktif dengan `skipDuplicates` | Idempoten dan tidak ada tagihan setengah jadi |
| Verifikasi bukti bayar | UPDATE bukti menjadi APPROVED dan invoice menjadi PAID beserta `paid_at` | Status bukti dan tagihan harus selalu konsisten |
| Rotasi refresh token | Cabut token lama (`revoked_at`) dan INSERT token baru | Mencegah token ganda aktif |

### 8.5 Potongan schema.prisma

```prisma
enum Role {
  ADMIN
  OWNER
  TENANT
}

enum RoomStatus {
  AVAILABLE
  OCCUPIED
  MAINTENANCE
}

model User {
  id           String     @id @default(uuid()) @db.Uuid
  name         String     @db.VarChar(100)
  email        String     @unique @db.VarChar(255)
  phone        String     @db.VarChar(20)
  passwordHash String     @map("password_hash") @db.VarChar(100)
  role         Role       @default(TENANT)
  isActive     Boolean    @default(true) @map("is_active")
  createdAt    DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime   @updatedAt @map("updated_at") @db.Timestamptz(6)
  properties   Property[]

  @@map("users")
}

model Property {
  id        String   @id @default(uuid()) @db.Uuid
  ownerId   String   @map("owner_id") @db.Uuid
  name      String   @db.VarChar(120)
  address   String
  city      String   @db.VarChar(80)
  rules     String?
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)
  owner     User     @relation(fields: [ownerId], references: [id])
  rooms     Room[]

  @@index([ownerId])
  @@index([city])
  @@map("properties")
}

model Room {
  id           String     @id @default(uuid()) @db.Uuid
  propertyId   String     @map("property_id") @db.Uuid
  roomNumber   String     @map("room_number") @db.VarChar(20)
  type         String     @db.VarChar(40)
  monthlyPrice Decimal    @map("monthly_price") @db.Decimal(12, 2)
  status       RoomStatus @default(AVAILABLE)
  photoPaths   String[]   @default([]) @map("photo_paths")
  createdAt    DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime   @updatedAt @map("updated_at") @db.Timestamptz(6)
  property     Property   @relation(fields: [propertyId], references: [id])

  @@unique([propertyId, roomNumber])
  @@index([status, monthlyPrice])
  @@map("rooms")
}
```

Catatan: constraint CHECK (harga lebih dari 0, durasi 1 sampai 12, ukuran berkas) dan index parsial tidak didukung langsung oleh Prisma, sehingga ditambahkan lewat berkas migrasi SQL.

## 9. Rancangan REST API

### 9.1 Daftar Endpoint

Semua path berawalan `/api/v1`. Keterangan peran: **\*** = hanya data miliknya (aturan 5.3); "Semua (login)" = admin, pemilik, dan penyewa. Semua galat memakai format seragam pada 7.5.

| # | Endpoint | Deskripsi | Peran | Parameter / body | Sukses | Galat |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `POST /auth/register` | Registrasi penyewa | Publik | body: name, email, phone, password, consent | 201 profil | 400, 409 (email ganda) |
| 2 | `POST /auth/login` | Login, set cookie access dan refresh | Publik | body: email, password | 200 profil + cookie | 400, 401, 403 (akun nonaktif) |
| 3 | `POST /auth/refresh` | Rotasi token | Cookie refresh | tanpa body | 200 + cookie baru | 401 |
| 4 | `POST /auth/logout` | Cabut refresh token dan hapus cookie | Semua (login) | tanpa body | 204 | 401 |
| 5 | `GET /auth/me` | Profil sendiri | Semua (login) | tanpa | 200 profil | 401 |
| 6 | `GET /users` | Daftar pengguna | Admin | query: page, limit, role, q, sort | 200 data + meta | 400, 401, 403 |
| 7 | `POST /users` | Buat akun pemilik | Admin | body: name, email, phone, password, role=OWNER | 201 pengguna | 400, 401, 403, 409 |
| 8 | `PATCH /users/:id/status` | Aktifkan atau nonaktifkan akun | Admin | body: isActive | 200 pengguna | 400, 401, 403, 404 |
| 9 | `GET /properties` | Daftar properti | Pemilik\*, Admin | query: page, limit, city | 200 data + meta | 400, 401, 403 |
| 10 | `POST /properties` | Tambah properti | Pemilik | body: name, address, city, rules? | 201 properti | 400, 401, 403 |
| 11 | `PATCH /properties/:id` | Ubah atau nonaktifkan properti | Pemilik\* | body parsial | 200 properti | 400, 401, 403, 404 |
| 12 | `GET /facilities` | Daftar fasilitas | Publik | tanpa | 200 daftar | tidak ada |
| 13 | `GET /rooms` | Daftar kamar | Publik | query: page, limit, q, city, type, minPrice, maxPrice, available, sort | 200 data + meta | 400 |
| 14 | `GET /rooms/:id` | Detail kamar | Publik | path: id | 200 kamar | 404 |
| 15 | `POST /rooms` | Tambah kamar | Pemilik\* | body: propertyId, roomNumber, type, monthlyPrice, facilityIds\[\] | 201 kamar | 400, 401, 403, 404, 409 (nomor ganda) |
| 16 | `PATCH /rooms/:id` | Ubah kamar | Pemilik\* | body parsial | 200 kamar | 400, 401, 403, 404, 409 |
| 17 | `DELETE /rooms/:id` | Hapus kamar yang tidak terisi | Pemilik\* | path: id | 204 | 401, 403, 404, 409 (sedang terisi) |
| 18 | `POST /rooms/:id/photos` | Unggah foto kamar | Pemilik\* | multipart: file | 201 path foto | 400, 401, 403, 404 |
| 19 | `POST /rental-requests` | Ajukan sewa | Penyewa | body: roomId, startDate, months | 201 pengajuan | 400, 401, 403, 404, 409 (kamar tidak tersedia atau duplikat) |
| 20 | `GET /rental-requests` | Daftar pengajuan | Penyewa\*, Pemilik\*, Admin | query: page, limit, status, sort | 200 data + meta | 400, 401 |
| 21 | `PATCH /rental-requests/:id/cancel` | Batalkan pengajuan menunggu | Penyewa\* | tanpa body | 200 pengajuan | 401, 403, 404, 409 (bukan PENDING) |
| 22 | `PATCH /rental-requests/:id/decision` | Setujui atau tolak | Pemilik\* | body: decision (APPROVE atau REJECT), reason (wajib saat REJECT) | 200 pengajuan | 400, 401, 403, 404, 409 |
| 23 | `GET /invoices` | Daftar tagihan | Penyewa\*, Pemilik\*, Admin | query: page, limit, status, sort | 200 data + meta | 400, 401 |
| 24 | `GET /invoices/:id` | Detail tagihan | Penyewa\*, Pemilik\*, Admin | path: id | 200 tagihan | 401, 403, 404 |
| 25 | `POST /invoices/:id/payment-proofs` | Unggah bukti bayar | Penyewa\* | multipart: file | 201 bukti | 400, 401, 403, 404, 409 (sudah lunas) |
| 26 | `PATCH /payment-proofs/:id/verification` | Setujui atau tolak bukti | Pemilik\* | body: decision, reason (wajib saat REJECT) | 200 bukti + status tagihan | 400, 401, 403, 404, 409 |
| 27 | `GET /payment-proofs/:id/file` | Unduh bukti bayar | Penyewa\*, Pemilik\*, Admin | path: id | 200 berkas | 401, 403, 404 |
| 28 | `GET /dashboard` | Ringkasan sesuai peran | Semua (login) | tanpa | 200 ringkasan | 401 |

### 9.2 Konvensi Daftar Data

- **Pagination: offset** (`page` mulai 1, `limit` default 10, maksimum 100). Alasan: jumlah data per daftar kecil sampai menengah, antarmuka (M-03) memerlukan nomor halaman dan lompat ke halaman tertentu, dan `total` dibutuhkan untuk menampilkan jumlah halaman. Cursor lebih cocok untuk umpan tanpa akhir atau data jutaan baris, yang tidak berlaku di sini.
- **Filter:** parameter query per endpoint (contoh kamar: `q`, `city`, `type`, `minPrice`, `maxPrice`, `available`). Parameter tidak dikenal ditolak 400.
- **Sorting dengan whitelist:** `sort=<kolom>` untuk menaik dan `sort=-<kolom>` untuk menurun. Kamar hanya boleh `monthlyPrice` dan `createdAt` (default `-createdAt`); kolom di luar whitelist ditolak 400 agar tidak ada pengurutan pada kolom tanpa index.
- **Format respons:** daftar selalu berbentuk `data` + `meta`, detail hanya `data`.

```json
{
  "data": [ { "id": "...", "roomNumber": "A-01", "monthlyPrice": "1500000.00" } ],
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

### 9.3 Skema Validasi Zod

Body untuk `POST /rental-requests`:

```ts
import { z } from 'zod';

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

export const createRentalRequestBody = z.object({
  roomId: z.string().uuid('roomId harus berupa UUID'),
  startDate: z.coerce.date().refine((d) => d >= startOfToday(), {
    message: 'Tanggal mulai tidak boleh di masa lalu',
  }),
  months: z.number().int().min(1, 'Durasi minimal 1 bulan').max(12, 'Durasi maksimal 12 bulan'),
}).strict();
```

Query string untuk `GET /rooms`:

```ts
export const listRoomsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  type: z.string().trim().max(40).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  available: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sort: z.enum(['monthlyPrice', '-monthlyPrice', 'createdAt', '-createdAt']).default('-createdAt'),
}).strict().refine(
  (v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice,
  { message: 'minPrice tidak boleh lebih besar dari maxPrice', path: ['minPrice'] },
);
```

`.strict()` membuat properti atau parameter tak dikenal ditolak dengan 400. Galat `ZodError` diubah oleh error handler menjadi daftar `details` berisi `path` dan `message`.

### 9.4 Potongan OpenAPI 3.1 (YAML)

```yaml
openapi: 3.1.0
info:
  title: KosKu API
  version: 1.0.0
servers:
  - url: /api/v1
paths:
  /rooms:
    get:
      tags: [Rooms]
      summary: Daftar kamar dengan pencarian, filter, sorting, dan pagination
      operationId: listRooms
      parameters:
        - { name: page, in: query, schema: { type: integer, minimum: 1, default: 1 } }
        - { name: limit, in: query, schema: { type: integer, minimum: 1, maximum: 100, default: 10 } }
        - { name: q, in: query, schema: { type: string, maxLength: 100 } }
        - { name: city, in: query, schema: { type: string, maxLength: 80 } }
        - { name: minPrice, in: query, schema: { type: number, minimum: 0 } }
        - { name: maxPrice, in: query, schema: { type: number, minimum: 0 } }
        - { name: available, in: query, schema: { type: boolean } }
        - name: sort
          in: query
          schema:
            type: string
            enum: [monthlyPrice, '-monthlyPrice', createdAt, '-createdAt']
            default: '-createdAt'
      responses:
        '200':
          description: Daftar kamar
          content:
            application/json:
              schema: { $ref: '#/components/schemas/RoomList' }
        '400': { $ref: '#/components/responses/ValidationError' }
  /rental-requests:
    post:
      tags: [RentalRequests]
      summary: Penyewa mengajukan sewa kamar
      operationId: createRentalRequest
      security:
        - cookieAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/CreateRentalRequest' }
      responses:
        '201':
          description: Pengajuan dibuat dengan status PENDING
          content:
            application/json:
              schema:
                type: object
                properties:
                  data: { $ref: '#/components/schemas/RentalRequest' }
        '400': { $ref: '#/components/responses/ValidationError' }
        '401': { $ref: '#/components/responses/Unauthorized' }
        '403': { $ref: '#/components/responses/Forbidden' }
        '404': { $ref: '#/components/responses/NotFound' }
        '409': { $ref: '#/components/responses/Conflict' }
components:
  securitySchemes:
    cookieAuth: { type: apiKey, in: cookie, name: access_token }
  responses:
    ValidationError: { description: Input tidak valid, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
    Unauthorized: { description: Belum login atau token tidak valid, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
    Forbidden: { description: Peran atau kepemilikan tidak sesuai, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
    NotFound: { description: Data tidak ditemukan, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
    Conflict: { description: Konflik status atau data ganda, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
  schemas:
    CreateRentalRequest:
      type: object
      required: [roomId, startDate, months]
      additionalProperties: false
      properties:
        roomId: { type: string, format: uuid }
        startDate: { type: string, format: date }
        months: { type: integer, minimum: 1, maximum: 12 }
    RentalRequest:
      type: object
      properties:
        id: { type: string, format: uuid }
        roomId: { type: string, format: uuid }
        tenantId: { type: string, format: uuid }
        startDate: { type: string, format: date }
        months: { type: integer }
        status: { type: string, enum: [PENDING, APPROVED, REJECTED, CANCELLED] }
        createdAt: { type: string, format: date-time }
    Room:
      type: object
      properties:
        id: { type: string, format: uuid }
        roomNumber: { type: string }
        type: { type: string }
        monthlyPrice: { type: string, description: Nilai desimal dalam Rupiah }
        status: { type: string, enum: [AVAILABLE, OCCUPIED, MAINTENANCE] }
        photoPaths: { type: array, items: { type: string } }
    RoomList:
      type: object
      properties:
        data: { type: array, items: { $ref: '#/components/schemas/Room' } }
        meta: { $ref: '#/components/schemas/Meta' }
    Meta:
      type: object
      properties:
        page: { type: integer }
        limit: { type: integer }
        total: { type: integer }
        totalPages: { type: integer }
    Error:
      type: object
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code: { type: string }
            message: { type: string }
            details: { type: array, items: { type: object } }
```

### 9.5 Unggah Berkas

| Aspek | Foto kamar | Bukti bayar |
| --- | --- | --- |
| Endpoint | `POST /rooms/:id/photos` | `POST /invoices/:id/payment-proofs` |
| Batas ukuran | 2 MB per berkas, maksimal 5 foto per kamar | 5 MB per berkas |
| Whitelist jenis | JPG dan PNG | JPG, PNG, dan PDF |
| Validasi | MIME dan magic number berkas, bukan hanya ekstensi | Sama |
| Penamaan | UUID acak + ekstensi dari jenis hasil deteksi; nama asli pengguna tidak dipakai | Sama |
| Lokasi simpan | `uploads/rooms/` di luar repositori dan di luar folder web | `uploads/proofs/` |
| Akses unduhan | Publik, disajikan statis dengan header `X-Content-Type-Options: nosniff` | Hanya lewat `GET /payment-proofs/:id/file` setelah cek peran dan kepemilikan, dengan `Content-Disposition: attachment` |

Berkas yang melanggar batas atau whitelist ditolak dengan 400 (`VALIDATION_ERROR`) dan tidak disimpan. Jika INSERT ke basis data gagal setelah berkas tersimpan, berkas dihapus kembali agar tidak ada berkas yatim.

## 10. Rancangan Keamanan

### 10.1 Sequence Diagram

#### Registrasi

&#91;embedded content: sequence diagram registrasi\]

#### Login

&#91;embedded content: sequence diagram login\]

#### Refresh Token

&#91;embedded content: sequence diagram refresh token\]

### 10.2 Penyimpanan Kata Sandi

- Kata sandi di-hash dengan **bcrypt, cost factor 12**. Satu hash memakan beberapa ratus milidetik, cukup memperlambat serangan brute force namun masih nyaman untuk login. Nilai cost dapat dinaikkan seiring peningkatan perangkat keras.
- Salt dibuat otomatis dan tersimpan di dalam string hash.
- Panjang sandi 8 sampai 72 karakter (bcrypt hanya memakai 72 byte pertama); dicek oleh Zod.
- Kata sandi tidak pernah dicatat di log dan tidak pernah dikembalikan di respons.

### 10.3 Desain JWT dan Token

| Aspek | Access token | Refresh token |
| --- | --- | --- |
| Bentuk | JWT HS256, secret minimal 32 byte dari variabel lingkungan | String acak 256-bit (bukan JWT); hanya hash SHA-256 yang disimpan di `refresh_tokens` |
| Payload | `sub` (ID pengguna), `role`, `iat`, `exp`; tanpa data pribadi | Tidak ada payload; `user_id`, `expires_at`, `revoked_at` ada di tabel |
| Masa berlaku | 15 menit | 7 hari |
| Rotasi | Diterbitkan ulang setiap refresh | Dirotasi setiap dipakai: token lama dicabut dan token baru dibuat dalam satu transaksi |
| Pencabutan | Kedaluwarsa pendek | Logout mencabut token; pemakaian ulang token yang sudah dicabut mencabut semua token pengguna; penonaktifan akun mencabut semua token |

Akun yang dinonaktifkan ditolak saat login dan refresh, sehingga akses yang tersisa paling lama 15 menit (masa berlaku access token).

### 10.4 Cookie

| Cookie | Atribut |
| --- | --- |
| `access_token` | `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=900` |
| `refresh_token` | `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth; Max-Age=604800` |

- **HttpOnly** mencegah JavaScript (termasuk saat terjadi XSS) membaca token.
- **Secure** membuat cookie hanya dikirim lewat HTTPS; hanya dimatikan di lingkungan pengembangan `localhost`.
- **SameSite=Lax** tetap mengirim cookie pada navigasi biasa tetapi tidak pada POST, PATCH, dan DELETE lintas situs (mitigasi CSRF). **Strict** dipakai untuk refresh token karena hanya dipakai oleh aplikasi sendiri, dan `Path` sempit agar token tidak ikut ke endpoint lain.
- Asumsi: web dan API berada pada satu situs terdaftar (misalnya `kosku.example` dan `api.kosku.example`). Lapisan tambahan: permintaan tidak aman (POST, PATCH, DELETE) dengan header `Origin` di luar whitelist ditolak.

### 10.5 Otorisasi Berlapis

1. **Autentikasi:** middleware `authenticate` memverifikasi JWT dan mengisi `req.user` (ID dan peran); gagal menghasilkan 401.
2. **Peran:** middleware `requireRole(...)` per route; peran tidak diizinkan menghasilkan 403. Prinsip *default deny*: route tanpa deklarasi peran ditolak.
3. **Kepemilikan:** diterapkan di service dengan membatasi setiap query menurut pengguna (penyewa melalui `tenant_id` pada pengajuan, pemilik melalui `owner_id` pada properti). Tidak ada akses hanya berdasarkan ID di URL. Sesuai 5.3, data yang bukan milik peminta menghasilkan 403, atau 404 jika keberadaan data tidak boleh diketahui.
4. **Basis data:** FK, UNIQUE, dan CHECK menjadi jaring terakhir jika lapisan di atasnya terlewat.

### 10.6 Helmet, CORS, dan Rate Limiting

| Kontrol | Konfigurasi |
| --- | --- |
| Helmet | `helmet()` aktif (HSTS, nosniff, frameguard, referrer-policy); CSP `default-src 'none'` untuk API JSON; header `x-powered-by` dimatikan |
| CORS | Whitelist dari variabel `CORS_ORIGINS` (hanya origin web KosKu); `credentials: true`; metode GET, POST, PATCH, DELETE; tanpa wildcard `*` |
| Rate limit umum | 100 permintaan per menit per IP (`express-rate-limit`), respons 429 |
| Rate limit autentikasi | Login dan refresh: 5 per menit per IP + email; registrasi: 10 per jam per IP |
| Rate limit unggah | 20 unggahan per jam per pengguna |
| Ukuran body | JSON maksimal 10 KB; multipart mengikuti batas pada 9.5 |
| Trust proxy | Diaktifkan agar IP klien benar di belakang reverse proxy |

### 10.7 Pemetaan Risiko ke OWASP Top 10:2021

| Kategori | Skenario di KosKu | Mitigasi |
| --- | --- | --- |
| A01 Broken Access Control | Penyewa mengganti ID tagihan di URL untuk melihat tagihan orang lain (IDOR) | Pemeriksaan kepemilikan di service, default deny, kasus uji "data milik orang lain" |
| A02 Cryptographic Failures | Sandi atau token bocor dari basis data atau lalu lintas | bcrypt cost 12, refresh token disimpan sebagai hash, HTTPS + HSTS + cookie Secure, secret di variabel lingkungan |
| A03 Injection | Input pencarian disisipi SQL atau skrip | Prisma berparameter tanpa raw SQL berinterpolasi, validasi Zod `.strict()`, React meng-escape keluaran |
| A04 Insecure Design | Dua penyewa mengambil kamar yang sama, bukti bayar ganda | Transaksi + UNIQUE, alur status dicek di service, rate limit |
| A05 Security Misconfiguration | CORS terbuka, stack trace bocor ke klien | Whitelist CORS, Helmet, error handler tanpa stack trace, konfigurasi terpisah per lingkungan |
| A06 Vulnerable and Outdated Components | Dependensi npm memiliki celah | `npm audit` di CI, lockfile, pembaruan berkala |
| A07 Identification and Authentication Failures | Brute force login, pencurian refresh token | Rate limit login, pesan galat generik, rotasi refresh token dengan deteksi pemakaian ulang, masa berlaku access token pendek |
| A09 Security Logging and Monitoring Failures | Serangan tidak terdeteksi | Log terstruktur untuk login gagal, 403, dan verifikasi pembayaran, tanpa sandi dan data pribadi |

## 11. Ketertelusuran dan Rencana Uji

Bagian ini mendokumentasikan matriks ketertelusuran dari kebutuhan fungsional (FR-01 s.d. FR-08) ke layar antarmuka, endpoint REST API, dan tabel basis data, serta rencana uji API beserta hasil eksekusinya.

### 11.1 Tabel Ketertelusuran (FR → Layar Mockup → Endpoint → Tabel Basis Data)

| ID FR | Layar Mockup / Rute Web | Endpoint REST API (`/api/v1`) | Tabel Basis Data |
| --- | --- | --- | --- |
| **FR-01** Registrasi dan Login | **M-01** Login & Registrasi (`/login`, `/register`, `/profile`) | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `DELETE /auth/me` | `users`, `refresh_tokens` |
| **FR-02** Kelola Properti dan Kamar | **M-04** Formulir Tambah/Ubah Kamar (`/properties`, `/owner/rooms`, `/owner/rooms/new`, `/owner/rooms/[id]/edit`) | `GET /properties`, `POST /properties`, `PATCH /properties/:id`, `POST /rooms`, `PATCH /rooms/:id`, `DELETE /rooms/:id`, `POST /rooms/:id/photos` | `properties`, `rooms`, `facilities`, `room_facilities` |
| **FR-03** Pencarian dan Detail Kamar | **M-03** Daftar Kamar (`/rooms`), **M-05** Detail Kamar (`/rooms/[id]`) | `GET /facilities`, `GET /rooms`, `GET /rooms/:id` | `properties`, `rooms`, `facilities`, `room_facilities` |
| **FR-04** Pengajuan Sewa | **M-05** Detail Kamar (`/rooms/[id]`), Pengajuan (`/rental-requests`), **M-02** Dashboard (`/dashboard`) | `POST /rental-requests`, `GET /rental-requests`, `PATCH /rental-requests/:id/cancel` | `rental_requests`, `rooms`, `users` |
| **FR-05** Persetujuan Pengajuan | Daftar Pengajuan (`/rental-requests`), **M-02** Dashboard Pemilik (`/dashboard`) | `GET /rental-requests`, `PATCH /rental-requests/:id/decision` | `rental_requests`, `rentals`, `rooms`, `invoices` |
| **FR-06** Pembuatan Tagihan Bulanan | **M-02** Dashboard (`/dashboard`), Tagihan (`/invoices`, `/invoices/[id]`) | `GET /invoices`, `GET /invoices/:id`, `GET /dashboard` (+ `jobs/billingJob.ts`) | `invoices`, `rentals`, `rental_requests`, `rooms`, `properties` |
| **FR-07** Unggah dan Verifikasi Bukti Bayar | Detail Tagihan (`/invoices/[id]`) | `POST /invoices/:id/payment-proofs`, `PATCH /payment-proofs/:id/verification`, `GET /payment-proofs/:id/file` | `payment_proofs`, `invoices`, `users` |
| **FR-08** Manajemen Pengguna | **M-02** Dashboard Admin (`/dashboard`), Manajemen Pengguna (`/admin/users`) | `GET /users`, `POST /users`, `PATCH /users/:id/status`, `GET /dashboard` | `users`, `refresh_tokens` |

### 11.2 Rencana Uji API dan Hasil Eksekusi

Seluruh kasus uji API diotomatisasi pada `api/tests/api.integration.test.ts` (menggunakan Vitest, Supertest, dan PostgreSQL 16.6 dengan migrasi Prisma penuh) dan `api/tests/unit.test.ts`.

| ID Uji | Jalur Uji | FR | Skenario Masukan & Endpoint | Hasil yang Diharapkan | Status Uji |
| --- | --- | --- | --- | --- | --- |
| **TC-01** | Sukses | FR-01 | `POST /auth/register` data penyewa valid + `consent: true`, lalu `POST /auth/login` | `201` berperan `TENANT` tanpa `passwordHash`; `200` set cookie `access_token` & `refresh_token` `HttpOnly` | **Lulus** |
| **TC-02** | Gagal (Duplikat) | FR-01 | `POST /auth/register` dengan email yang sudah terdaftar | `409 Conflict` (`EMAIL_EXISTS`) | **Lulus** |
| **TC-03** | Gagal (Tanpa Token) | NFR-01 | `GET /dashboard` tanpa cookie `access_token` | `401 Unauthorized` (`UNAUTHORIZED`) | **Lulus** |
| **TC-04** | Gagal (Validasi) | FR-03 | `GET /rooms?sort=roomNumber` (di luar whitelist) dan `?inject=1` (parameter asing) | `400 Bad Request` (`VALIDATION_ERROR`) | **Lulus** |
| **TC-05** | Gagal (Peran Salah) | FR-08, FR-02 | Akun `TENANT` memanggil `GET /users` dan `POST /properties` | `403 Forbidden` | **Lulus** |
| **TC-06** | Sukses + Duplikat | FR-02 | `OWNER` membuat properti & kamar `UJI-01`, lalu mengirim `POST /rooms` nomor sama `UJI-01` | Pertama `201 Created`; duplikat ditolak `409 Conflict` (`DUPLICATE_ROOM_NUMBER`) | **Lulus** |
| **TC-07** | Gagal (Milik Orang Lain) | FR-02 | `OWNER` lain memanggil `PATCH /properties/:id` dan `PATCH /rooms/:id` milik `OWNER` pertama | `403 Forbidden` (pencegahan IDOR di service) | **Lulus** |
| **TC-08** | Sukses + Validasi + Duplikat | FR-04 | `TENANT` mengirim tanggal masa lalu (`2020-01-01`), lalu pengajuan valid, lalu pengajuan `PENDING` kedua ke kamar sama | Tanggal lampau `400`; valid `201` (`PENDING`); duplikat `409` (`DUPLICATE_RENTAL_REQUEST`) | **Lulus** |
| **TC-09** | Sukses + Konflik + IDOR | FR-05, FR-06 | `OWNER` menyetujui pengajuan saat ada pengajuan lain `PENDING`, coba `DELETE /rooms/:id` terisi, jalankan job tagihan ulang, Penyewa 2 akses tagihan Penyewa 1 | Setujui `200`, kamar `OCCUPIED`, pengajuan lain otomatis `REJECTED`; hapus kamar terisi `409`; job idempoten (`0` duplikat); IDOR tagihan `403` | **Lulus** |
| **TC-10** | Sukses + Validasi Berkas + Lunas + IDOR | FR-07 | Unggah berkas `.pdf` palsu, lalu PDF valid, Penyewa 2 unduh berkas, `OWNER` verifikasi `APPROVE`, lalu unggah ulang ke tagihan lunas | Berkas palsu `400` (magic number); PDF valid `201`; unduh IDOR `403`; verifikasi `200` (`PAID`); unggah ulang tagihan lunas `409` | **Lulus** |
| **TC-11** | Sukses Admin + Akun Nonaktif | FR-08 | `ADMIN` buat akun `OWNER` (`201`), nonaktifkan via `PATCH /users/:id/status`, lalu akun nonaktif mencoba login | Login akun nonaktif ditolak `403 Forbidden` (`ACCOUNT_INACTIVE`) | **Lulus** |
| **TC-12** | Keamanan Refresh Token | NFR-01 | Lakukan `POST /auth/refresh`, lalu pakai ulang `refresh_token` lama yang sudah dicabut | Refresh pertama `200`; reuse token lama ditolak `401` (`TOKEN_REUSED`) dan mencabut seluruh token aktif pengguna | **Lulus** |

Ringkasan eksekusi verifikasi: `npm run lint` lulus tanpa galat tipe, `npm run test:api` lulus **17/17** (5 unit test + 12 integration test API terhadap PostgreSQL), dan `npm run build` lulus kompilasi produksi untuk API dan Next.js.

### 11.3 Catatan Eksekusi Terakhir

Verifikasi ulang dilakukan pada **2 Desember 2026**. Suite integrasi menggunakan PostgreSQL 16.6 sementara yang dijalankan oleh `embedded-postgres`; semua data dan berkas uji dibersihkan setelah suite selesai. Ringkasan hasil aktual:

| Perintah | Hasil |
| --- | --- |
| `npm run lint` | **Lulus** — typecheck API dan web tanpa galat. |
| `npm run test:api` | **Lulus, 17/17** — 12 kasus integrasi TC-01 s.d. TC-12 dan 5 unit test. Jalur mencakup sukses, validasi, tanpa token, peran salah, akses data milik pengguna lain, dan data duplikat. |
| `npm run build` | **Lulus** — build API TypeScript dan Next.js produksi (15 rute). |

Pengujian integrasi memerlukan izin membuka socket `localhost` untuk PostgreSQL lokal. Percobaan di sandbox tidak dapat bind ke socket; suite kemudian dijalankan dengan izin tersebut dan seluruh kasus lulus.
