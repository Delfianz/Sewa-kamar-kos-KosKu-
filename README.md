# KosKu — Aplikasi Web Full-Stack Sewa Kamar Kos

Aplikasi web full-stack untuk mengelola daftar kamar kos, pengajuan sewa, tagihan bulanan, dan verifikasi bukti pembayaran, dibangun sesuai dokumen [SRS Aplikasi Web Sewa Kamar Kos (UTS Pemrograman Web).md](./SRS%20Aplikasi%20Web%20Sewa%20Kamar%20Kos%20(UTS%20Pemrograman%20Web).md).

## Arsitektur Monorepo

- `api/`: Express + TypeScript + Prisma + PostgreSQL + Zod + JWT httpOnly Cookie + OpenAPI 3.1
- `web/`: Next.js (App Router) + TypeScript + Tailwind CSS (SSG, SSR, CSR sesuai rancangan SRS)
- `docs/`: Matriks Ketertelusuran (`FR -> Mockup -> Endpoint -> Tabel DB`) dan Rencana Uji API
- `uploads/`: Lokasi penyimpanan berkas unggahan (di luar repositori Git)

## Prasyarat

- Node.js >= 20
- PostgreSQL 15/16 (atau jalankan `docker compose up -d` untuk database lokal)

## Menjalankan Secara Lokal

1. Instal seluruh dependensi:
   ```bash
   npm install
   ```
2. Salin konfigurasi lingkungan:
   ```bash
   cp api/.env.example api/.env
   cp web/.env.example web/.env.local
   ```
3. Jalankan PostgreSQL, migrasi Prisma, dan seed data awal:
   ```bash
   docker compose up -d
   npm run db:migrate
   npm run db:seed
   ```
4. Jalankan API dan Web secara paralel di dua terminal:
   ```bash
   npm run dev:api
   npm run dev:web
   ```
5. Jalankan uji otomatis API:
   ```bash
   npm run test:api
   ```

## Dokumentasi API & Pengujian

- Spesifikasi OpenAPI 3.1: `api/src/docs/openapi.yaml` (tersedia pula di `GET /api/v1/openapi.yaml`)
- Ketertelusuran & Rencana Uji: `docs/ketertelusuran-dan-rencana-uji.md`
