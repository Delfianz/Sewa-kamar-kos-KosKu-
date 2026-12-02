# Ketertelusuran dan Rencana Uji — Aplikasi Web KosKu

Dokumen ini disusun mengacu pada [SRS Aplikasi Web Sewa Kamar Kos (UTS Pemrograman Web)](../SRS%20Aplikasi%20Web%20Sewa%20Kamar%20Kos%20(UTS%20Pemrograman%20Web).md) untuk memastikan seluruh kebutuhan fungsional (FR-01 s.d. FR-08) tertelusur ke layar antarmuka, endpoint REST API (`/api/v1`), tabel basis data PostgreSQL, serta terverifikasi oleh kasus uji otomatis.

---

## 1. Matriks Ketertelusuran (FR → Layar Mockup → Endpoint → Tabel Basis Data)

| ID FR | Kebutuhan Fungsional | Layar Mockup / Halaman Web | Endpoint REST API (`/api/v1`) | Tabel Basis Data |
| --- | --- | --- | --- | --- |
| **FR-01** | Registrasi penyewa (unik, persetujuan UU PDP, sandi bcrypt ≥ 12) & login cookie httpOnly + rotasi refresh token | **M-01** Login & Registrasi (`/login`, `/register`, `/profile`) | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `DELETE /auth/me` | `users`, `refresh_tokens` |
| **FR-02** | Kelola properti dan kamar oleh pemilik (nomor unik per properti, validasi harga > 0, kepemilikan, unggah foto ≤ 2 MB JPG/PNG, cegah hapus kamar terisi) | **M-04** Formulir Tambah/Ubah Kamar (`/properties`, `/owner/rooms`, `/owner/rooms/new`, `/owner/rooms/[id]/edit`) | `GET /properties`, `POST /properties`, `PATCH /properties/:id`, `POST /rooms`, `PATCH /rooms/:id`, `DELETE /rooms/:id`, `POST /rooms/:id/photos` | `properties`, `rooms`, `facilities`, `room_facilities` |
| **FR-03** | Pencarian kamar publik, filter (kota, tipe, rentang harga, tersedia), sorting whitelist, pagination, dan detail kamar | **M-03** Daftar Kamar (`/rooms`) & **M-05** Detail Kamar (`/rooms/[id]`) | `GET /facilities`, `GET /rooms`, `GET /rooms/:id` | `properties`, `rooms`, `facilities`, `room_facilities` |
| **FR-04** | Pengajuan sewa oleh penyewa (tanggal mulai ≥ hari ini, durasi 1–12 bulan, cegah kamar tidak tersedia & duplikat PENDING, batalkan pengajuan sendiri) | **M-05** Detail Kamar (`/rooms/[id]`), Daftar Pengajuan (`/rental-requests`), **M-02** Dashboard (`/dashboard`) | `POST /rental-requests`, `GET /rental-requests`, `PATCH /rental-requests/:id/cancel` | `rental_requests`, `rooms`, `users` |
| **FR-05** | Persetujuan/penolakan pengajuan sewa oleh pemilik (transaksi atomik: ubah status kamar OCCUPIED, buat sewa aktif, tolak otomatis pengajuan PENDING lain, alasan wajib saat ditolak) | Daftar Pengajuan (`/rental-requests`), **M-02** Dashboard Pemilik (`/dashboard`) | `GET /rental-requests`, `PATCH /rental-requests/:id/decision` | `rental_requests`, `rentals`, `rooms`, `invoices` |
| **FR-06** | Pembuatan tagihan bulanan otomatis per sewa aktif (idempoten, constraint unik `(rental_id, period)`) & daftar/detail tagihan sesuai kepemilikan | **M-02** Dashboard (`/dashboard`), Daftar & Detail Tagihan (`/invoices`, `/invoices/[id]`) | `GET /invoices`, `GET /invoices/:id`, `GET /dashboard` (+ `jobs/billingJob.ts`) | `invoices`, `rentals`, `rental_requests`, `rooms`, `properties` |
| **FR-07** | Unggah bukti bayar oleh penyewa (JPG/PNG/PDF ≤ 5 MB, magic number), verifikasi lunas/tolak oleh pemilik, unduh aman berkas | Detail Tagihan (`/invoices/[id]`) | `POST /invoices/:id/payment-proofs`, `PATCH /payment-proofs/:id/verification`, `GET /payment-proofs/:id/file` | `payment_proofs`, `invoices`, `users` |
| **FR-08** | Manajemen pengguna oleh Admin (daftar terpaginasi, buat akun pemilik, aktifkan/nonaktifkan akun & cabut refresh token) | **M-02** Dashboard Admin (`/dashboard`), Manajemen Pengguna (`/admin/users`) | `GET /users`, `POST /users`, `PATCH /users/:id/status`, `GET /dashboard` | `users`, `refresh_tokens` |

---

## 2. Rencana Uji API (12 Kasus Uji Otomatis)

Pengujian dijalankan menggunakan **Vitest + Supertest** terhadap basis data **PostgreSQL** (`api/tests/api.integration.test.ts` dan `api/tests/unit.test.ts`) dengan migrasi Prisma penuh (termasuk `CHECK` constraint dan indeks unik parsial).

| ID Uji | Kategori Jalur | FR Terkait | Endpoint & Skenario Masukan | Hasil yang Diharapkan |
| --- | --- | --- | --- | --- |
| **TC-01** | **Sukses (Happy Path)** | FR-01 | `POST /api/v1/auth/register` dengan data penyewa valid + `consent: true`, lalu `POST /api/v1/auth/login` | Registrasi `201` berperan `TENANT` tanpa `passwordHash`; login `200` menyetel cookie `access_token` dan `refresh_token` berflag `HttpOnly`. |
| **TC-02** | **Gagal — Data Duplikat** | FR-01 | `POST /api/v1/auth/register` memakai email yang sudah terdaftar (`uji.penyewa@kosku.id`) | Status `409 Conflict` dengan `error.code = "EMAIL_EXISTS"`. |
| **TC-03** | **Gagal — Tanpa Token** | NFR-01 | `GET /api/v1/dashboard` tanpa menyertakan cookie `access_token` | Status `401 Unauthorized` dengan `error.code = "UNAUTHORIZED"`. |
| **TC-04** | **Gagal — Validasi** | FR-03 | `GET /api/v1/rooms?sort=roomNumber` (kolom di luar whitelist) dan `?inject=1` (parameter asing `.strict()`) | Status `400 Bad Request` dengan `error.code = "VALIDATION_ERROR"` dan daftar `details`. |
| **TC-05** | **Gagal — Peran Salah** | FR-08, FR-02 | Akun `TENANT` mengakses `GET /api/v1/users` (khusus `ADMIN`) dan `POST /api/v1/properties` (khusus `OWNER`) | Status `403 Forbidden` pada kedua permintaan. |
| **TC-06** | **Sukses + Data Duplikat** | FR-02 | `OWNER` membuat properti & kamar `UJI-01`, lalu mengirim `POST /api/v1/rooms` lagi dengan nomor kamar `UJI-01` di properti sama | Kamar pertama `201 Created`; kamar kedua ditolak `409 Conflict` (`DUPLICATE_ROOM_NUMBER`). |
| **TC-07** | **Gagal — Data Milik Orang Lain (IDOR)** | FR-02 | `OWNER` kedua mencoba `PATCH /api/v1/properties/:id` dan `PATCH /api/v1/rooms/:id` milik `OWNER` pertama | Status `403 Forbidden` karena pemeriksaan kepemilikan di service (`ownerId`). |
| **TC-08** | **Sukses + Validasi + Duplikat** | FR-04 | `TENANT` mengirim tanggal masa lalu (`2020-01-01`), lalu mengirim pengajuan valid, lalu mengirim pengajuan `PENDING` kedua ke kamar sama | Tanggal lampau `400`; pengajuan valid `201` (`PENDING`); pengajuan ganda ditolak `409` (`DUPLICATE_RENTAL_REQUEST`). |
| **TC-09** | **Sukses + Konflik + IDOR + Idempoten** | FR-05, FR-06 | `OWNER` menyetujui pengajuan Penyewa 1 saat Penyewa 2 juga punya pengajuan `PENDING`; coba hapus kamar terisi; jalankan job tagihan ulang; Penyewa 2 akses tagihan Penyewa 1 | Persetujuan `200`, kamar menjadi `OCCUPIED`, pengajuan Penyewa 2 otomatis `REJECTED`; `DELETE /rooms/:id` ditolak `409`; job tagihan menghasilkan `0` duplikat; IDOR tagihan oleh Penyewa 2 ditolak `403`. |
| **TC-10** | **Sukses + Validasi Berkas + Konflik Lunas + IDOR** | FR-07 | Penyewa 1 unggah berkas `.pdf` palsu (teks biasa), lalu PDF valid (`%PDF-1.4`), Penyewa 2 coba unduh, Pemilik verifikasi `APPROVE`, lalu Penyewa 1 unggah ulang ke tagihan `PAID` | Berkas palsu ditolak `400` (magic number); PDF valid `201`; unduhan Penyewa 2 ditolak `403`; verifikasi `200` (`PAID`); unggah ulang ke tagihan lunas ditolak `409`. |
| **TC-11** | **Sukses Admin + Akun Nonaktif** | FR-08 | `ADMIN` membuat akun `OWNER` baru (`201`), menonaktifkannya (`PATCH /users/:id/status` -> `isActive: false`), lalu akun nonaktif mencoba login | Login akun nonaktif ditolak `403 Forbidden` (`ACCOUNT_INACTIVE`). |
| **TC-12** | **Keamanan Rotasi & Reuse Refresh Token** | NFR-01 | Pengguna melakukan `POST /auth/refresh`, lalu mengirim ulang `refresh_token` lama yang sudah dicabut | Refresh pertama `200`; pemakaian ulang token lama ditolak `401` (`TOKEN_REUSED`) dan seluruh refresh token pengguna dicabut otomatis. |

---

## 3. Hasil Eksekusi Pengujian & Build Aktual

Seluruh pengujian dijalankan menggunakan PostgreSQL 16.6 (`embedded-postgres`) dengan migrasi Prisma (`20261202000000_init`) dan data seed (`api/prisma/seed.ts`):

- **Typecheck (`npm run lint`)**: Lulus (`0` galat pada `@kosku/api` dan `@kosku/web`).
- **Uji Otomatis API (`npm run test:api`)**: **17/17 Lulus** (`api/tests/unit.test.ts`: 5/5 lulus; `api/tests/api.integration.test.ts`: 12/12 lulus — TC-01 s.d. TC-12).
- **Build Produksi (`npm run build`)**: Lulus (`tsc` untuk API dan `next build` untuk seluruh 15 rute App Router).

