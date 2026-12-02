import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiClientError, serverApiFetch } from '@/lib/api';
import { INVOICE_STATUS_MAP, ROLE_LABEL_MAP, formatDateWib, formatRupiah } from '@/lib/format';
import type { InvoiceStatus, User } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface DashboardPayload {
  role: 'ADMIN' | 'OWNER' | 'TENANT';
  stats: Record<string, number | string>;
  recentInvoices?: Array<{
    id: string;
    period: string;
    dueDate: string;
    amount: string;
    status: InvoiceStatus;
    roomNumber: string;
    propertyName: string;
  }>;
}

export default async function DashboardPage() {
  const cookieStore = cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');

  if (!cookieHeader.includes('access_token=')) {
    redirect('/login');
  }

  let user: User;
  let summary: DashboardPayload;

  try {
    const [meRes, dashRes] = await Promise.all([
      serverApiFetch<{ data: User }>('/auth/me', cookieHeader),
      serverApiFetch<{ data: DashboardPayload }>('/dashboard', cookieHeader),
    ]);
    user = meRes.data;
    summary = dashRes.data;
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 401) {
      redirect('/login');
    }
    throw err;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard {ROLE_LABEL_MAP[user.role]}</h1>
          <p className="text-sm text-slate-600">Selamat datang kembali, {user.name}.</p>
        </div>
        <Link
          href="/profile"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Pengaturan Akun
        </Link>
      </div>

      {summary.role === 'TENANT' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Pengajuan Menunggu" value={String(summary.stats.pendingRequests ?? 0)} />
            <StatCard label="Sewa Aktif" value={String(summary.stats.activeRentals ?? 0)} />
            <StatCard label="Tagihan Belum Dibayar" value={String(summary.stats.unpaidInvoices ?? 0)} />
            <StatCard label="Menunggu Verifikasi" value={String(summary.stats.awaitingInvoices ?? 0)} />
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/rooms"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Cari Kamar Baru
            </Link>
            <Link
              href="/rental-requests"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Lihat Pengajuan Sewa
            </Link>
            <Link
              href="/invoices"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Lihat Semua Tagihan
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Tagihan Terbaru</h2>
            {summary.recentInvoices && summary.recentInvoices.length > 0 ? (
              <div className="mt-3 divide-y divide-slate-100">
                {summary.recentInvoices.map((inv) => {
                  const badge = INVOICE_STATUS_MAP[inv.status];
                  return (
                    <Link
                      key={inv.id}
                      href={`/invoices/${inv.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {inv.propertyName} · Kamar {inv.roomNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          Jatuh tempo: {formatDateWib(inv.dueDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-slate-900">
                          {formatRupiah(inv.amount)}
                        </span>
                        <StatusBadge label={badge.label} cls={badge.cls} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Belum ada tagihan.</p>
            )}
          </div>
        </>
      )}

      {summary.role === 'OWNER' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label="Total Properti" value={String(summary.stats.totalProperties ?? 0)} />
            <StatCard label="Kamar Tersedia" value={String(summary.stats.availableRooms ?? 0)} />
            <StatCard label="Kamar Terisi" value={String(summary.stats.occupiedRooms ?? 0)} />
            <StatCard label="Pengajuan Menunggu" value={String(summary.stats.pendingRequests ?? 0)} />
            <StatCard
              label="Bukti Bayar Menunggu Verifikasi"
              value={String(summary.stats.awaitingVerifications ?? 0)}
            />
            <StatCard
              label="Total Pendapatan Lunas"
              value={formatRupiah(String(summary.stats.totalPaidRevenue ?? 0))}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/properties"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Kelola Properti
            </Link>
            <Link
              href="/owner/rooms"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Kelola Kamar
            </Link>
            <Link
              href="/rental-requests"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Tinjau Pengajuan Sewa
            </Link>
            <Link
              href="/invoices"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Verifikasi Pembayaran
            </Link>
          </div>
        </>
      )}

      {summary.role === 'ADMIN' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Pengguna" value={String(summary.stats.totalUsers ?? 0)} />
            <StatCard label="Pemilik Terdaftar" value={String(summary.stats.totalOwners ?? 0)} />
            <StatCard label="Penyewa Terdaftar" value={String(summary.stats.totalTenants ?? 0)} />
            <StatCard label="Total Properti" value={String(summary.stats.totalProperties ?? 0)} />
            <StatCard label="Total Kamar" value={String(summary.stats.totalRooms ?? 0)} />
            <StatCard label="Pengajuan Menunggu" value={String(summary.stats.totalPendingRequests ?? 0)} />
            <StatCard label="Total Tagihan" value={String(summary.stats.totalInvoices ?? 0)} />
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/users"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Manajemen Pengguna
            </Link>
            <Link
              href="/properties"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Pantau Properti
            </Link>
            <Link
              href="/rental-requests"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Pantau Pengajuan (Baca-Saja)
            </Link>
            <Link
              href="/invoices"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Pantau Tagihan (Baca-Saja)
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
