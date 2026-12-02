'use client';

import { useCallback, useEffect, useState } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiClientError, apiFetch } from '@/lib/api';
import { REQUEST_STATUS_MAP, formatDateWib, formatRupiah } from '@/lib/format';
import type { PaginationMeta, RequestStatus, User } from '@/lib/types';

interface RentalRequestItem {
  id: string;
  startDate: string;
  months: number;
  status: RequestStatus;
  rejectionReason: string | null;
  createdAt: string;
  tenant: { id: string; name: string; email: string; phone: string };
  room: {
    id: string;
    roomNumber: string;
    type: string;
    monthlyPrice: string;
    property: { id: string; name: string; city: string };
  };
}

export default function RentalRequestsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [items, setItems] = useState<RentalRequestItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '10', sort: '-createdAt' });
      if (statusFilter) qs.set('status', statusFilter);

      const [meRes, reqRes] = await Promise.all([
        apiFetch<{ data: User }>('/auth/me'),
        apiFetch<{ data: RentalRequestItem[]; meta: PaginationMeta }>(
          `/rental-requests?${qs.toString()}`,
        ),
      ]);
      setUser(meRes.data);
      setItems(reqRes.data);
      setMeta(reqRes.meta);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memuat pengajuan sewa');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCancel(id: string) {
    setErrorMsg(null);
    try {
      await apiFetch(`/rental-requests/${id}/cancel`, { method: 'PATCH' });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal membatalkan pengajuan');
    }
  }

  async function handleDecision(id: string, decision: 'APPROVE' | 'REJECT') {
    setErrorMsg(null);
    const reason = rejectReasons[id]?.trim();
    if (decision === 'REJECT' && !reason) {
      setErrorMsg('Alasan penolakan wajib diisi sebelum menolak pengajuan.');
      return;
    }

    try {
      await apiFetch(`/rental-requests/${id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify(decision === 'REJECT' ? { decision, reason } : { decision }),
      });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memproses keputusan');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pengajuan Sewa</h1>
          <p className="text-sm text-slate-600">Pantau status dan tindak lanjut pengajuan sewa kamar.</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Semua Status</option>
          <option value="PENDING">Menunggu</option>
          <option value="APPROVED">Disetujui</option>
          <option value="REJECTED">Ditolak</option>
          <option value="CANCELLED">Dibatalkan</option>
        </select>
      </div>

      {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}

      {loading ? (
        <p className="text-sm text-slate-500">Memuat data pengajuan...</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Belum ada data pengajuan sewa.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const badge = REQUEST_STATUS_MAP[item.status];
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-teal-700">
                      {item.room.property.name} ({item.room.property.city})
                    </p>
                    <h2 className="text-base font-semibold text-slate-900">
                      Kamar {item.room.roomNumber} · {item.room.type}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Penyewa: {item.tenant.name} ({item.tenant.phone}) · Mulai{' '}
                      {formatDateWib(item.startDate)} · Durasi {item.months} bulan
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-900">
                      {formatRupiah(item.room.monthlyPrice)}/bln
                    </span>
                    <StatusBadge label={badge.label} cls={badge.cls} />
                  </div>
                </div>

                {item.rejectionReason && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    Alasan penolakan: {item.rejectionReason}
                  </p>
                )}

                {item.status === 'PENDING' && user?.role === 'TENANT' && (
                  <button
                    type="button"
                    onClick={() => handleCancel(item.id)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Batalkan Pengajuan
                  </button>
                )}

                {item.status === 'PENDING' && user?.role === 'OWNER' && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, 'APPROVE')}
                      className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Setujui Sewa
                    </button>
                    <input
                      type="text"
                      placeholder="Alasan jika ditolak..."
                      value={rejectReasons[item.id] || ''}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, 'REJECT')}
                      className="rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-sm">
              <span>
                Halaman {meta.page} dari {meta.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1 disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1 disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
