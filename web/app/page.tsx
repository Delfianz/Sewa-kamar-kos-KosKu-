import Link from 'next/link';
import { CheckCircle2, FileCheck2, Home, Search } from 'lucide-react';

export const dynamic = 'force-static';

export default function HomePage() {
  return (
    <div className="space-y-12 py-4">
      <section className="rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 px-6 py-12 text-white shadow-md sm:px-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-block rounded-full bg-teal-600/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
            Platform Sewa Kamar Kos
          </span>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Temukan Kamar Kos Nyaman dan Kelola Sewa Secara Tertib
          </h1>
          <p className="text-sm text-teal-100 sm:text-base">
            Cari kamar berdasarkan kota, rentang harga, dan fasilitas. Ajukan sewa, pantau tagihan bulanan,
            dan unggah bukti pembayaran langsung dalam satu aplikasi.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/rooms"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"
            >
              <Search className="h-4 w-4" />
              Cari Kamar Sekarang
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg border border-teal-300/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800/60"
            >
              Daftar sebagai Penyewa
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <Home className="h-7 w-7 text-teal-700" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">Informasi Kamar Akurat</h2>
          <p className="mt-1 text-sm text-slate-600">
            Status ketersediaan, tarif bulanan transparan dalam Rupiah, fasilitas lengkap, dan foto asli kamar.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <CheckCircle2 className="h-7 w-7 text-teal-700" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">Persetujuan & Sewa Jelas</h2>
          <p className="mt-1 text-sm text-slate-600">
            Pengajuan sewa langsung terhubung dengan pemilik kos. Kamar terisi otomatis terkunci agar tidak ganda.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <FileCheck2 className="h-7 w-7 text-teal-700" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">Tagihan & Bukti Bayar Aman</h2>
          <p className="mt-1 text-sm text-slate-600">
            Tagihan bulanan otomatis sesuai tanggal mulai, dilengkapi unggah dan verifikasi bukti transfer.
          </p>
        </div>
      </section>
    </div>
  );
}
