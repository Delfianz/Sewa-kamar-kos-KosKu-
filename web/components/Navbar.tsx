'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Building2, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ROLE_LABEL_MAP } from '@/lib/format';
import type { User } from '@/lib/types';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ data: User }>('/auth/me', {}, false)
      .then((res) => {
        if (active) setUser(res.data);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST' }, false);
    } catch {
      // Abaikan
    }
    setUser(null);
    setMenuOpen(false);
    router.push('/login');
    router.refresh();
  }

  const navLinks = [
    { href: '/rooms', label: 'Cari Kamar', show: true },
    { href: '/dashboard', label: 'Dashboard', show: Boolean(user) },
    { href: '/properties', label: 'Properti', show: user?.role === 'OWNER' || user?.role === 'ADMIN' },
    { href: '/owner/rooms', label: 'Kelola Kamar', show: user?.role === 'OWNER' },
    { href: '/rental-requests', label: 'Pengajuan', show: Boolean(user) },
    { href: '/invoices', label: 'Tagihan', show: Boolean(user) },
    { href: '/admin/users', label: 'Pengguna', show: user?.role === 'ADMIN' },
  ].filter((l) => l.show);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-teal-700">
          <Building2 className="h-6 w-6" />
          <span>KosKu</span>
        </Link>

        <nav className="hidden items-center gap-5 md:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition ${
                pathname === item.href || pathname.startsWith(item.href + '/')
                  ? 'text-teal-700'
                  : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>{user.name}</span>
                <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                  {ROLE_LABEL_MAP[user.role]}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-teal-800"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Profil ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-left text-sm font-medium text-rose-700"
                >
                  Keluar
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg border border-slate-300 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-lg bg-teal-700 py-2 text-center text-sm font-medium text-white"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
