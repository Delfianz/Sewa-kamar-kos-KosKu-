import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'KosKu — Sewa Kamar Kos Nyaman & Terpercaya',
  description: 'Platform manajemen sewa kamar kos, pengajuan sewa, tagihan bulanan, dan verifikasi pembayaran.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          KosKu © {new Date().getFullYear()} · Aplikasi Sewa Kamar Kos (WIB · Rupiah)
        </footer>
      </body>
    </html>
  );
}
