'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiClientError, apiFetch } from '@/lib/api';
import { INVOICE_STATUS_MAP, formatDateWib, formatRupiah } from '@/lib/format';
import type { InvoiceStatus, PaginationMeta } from '@/lib/types';

interface InvoiceItem {
  id: string;
  period: string;
  dueDate: string;
  amount: string;
  status: InvoiceStatus;
  rental: {
    request: {
      tenant: { id: string; name: string };
      room: {
        roomNumber: string;
        property: { name: string; city: string };
      };
    };
  };
}

export default function InvoicesPage() {
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '10', sort: '-dueDate' });
      if (statusFilter) qs.set('status', statusFilter);

      const res = await apiFetch<{ data: InvoiceItem[]; meta: PaginationMeta }>(
        `/invoices?${qs.toString()}`,
      );
      setItems(res.data);
      setMeta(res.meta);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memuat daftar tagihan');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tagihan Bulanan</h1>
          <p className="text-sm text-slate-600">Kelola pembayaran dan verifikasi bukti transfer sewa kos.</p>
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
          <option value="UNPAID">Belum Dibayar</option>
          <option value="AWAITING_VERIFICATION">Menunggu Verifikasi</option>
          <option value="PAID">Lunas</option>
        </select>
      </div>

      {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}

      {loading ? (
        <p className="text-sm text-slate-500">Memuat tagihan...</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Belum ada tagihan.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((inv) => {
            const badge = INVOICE_STATUS_MAP[inv.status];
            return (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-600"
              >
                <div>
                  <p className="text-xs font-medium text-teal-700">
                    {inv.rental.request.room.property.name} · Kamar {inv.rental.request.room.roomNumber}
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    Periode {formatDateWib(inv.period)} · Penyewa: {inv.rental.request.tenant.name}
                  </p>
                  <p className="text-xs text-slate-500">Jatuh tempo: {formatDateWib(inv.dueDate)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-slate-900">{formatRupiah(inv.amount)}</span>
                  <StatusBadge label={badge.label} cls={badge.cls} />
                </div>
              </Link>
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
