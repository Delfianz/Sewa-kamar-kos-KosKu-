'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { ApiClientError, apiFetch } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import type { RoomStatus } from '@/lib/types';

export function RentalRequestForm({
  roomId,
  monthlyPrice,
  status,
}: {
  roomId: string;
  monthlyPrice: string;
  status: RoomStatus;
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(todayStr);
  const [months, setMonths] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successId, setSuccessId] = useState<string | null>(null);

  const estimatedTotal = Number(monthlyPrice) * months;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setFieldErrors({});
    setSuccessId(null);

    try {
      const res = await apiFetch<{ data: { id: string } }>('/rental-requests', {
        method: 'POST',
        body: JSON.stringify({ roomId, startDate, months }),
      });
      setSuccessId(res.data.id);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          setErrorMsg('Silakan masuk sebagai penyewa terlebih dahulu untuk mengajukan sewa.');
        } else {
          setErrorMsg(err.message);
          const nextMap: Record<string, string> = {};
          for (const d of err.details) {
            nextMap[d.path] = d.message;
          }
          setFieldErrors(nextMap);
        }
      } else {
        setErrorMsg('Gagal mengirim pengajuan sewa');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Ajukan Sewa Kamar</h2>
      <p className="mt-1 text-sm text-slate-600">
        Tarif bulanan: <strong className="text-teal-700">{formatRupiah(monthlyPrice)}</strong>
      </p>

      {status !== 'AVAILABLE' ? (
        <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Kamar ini sedang tidak tersedia untuk pengajuan sewa baru.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Tanggal Mulai Sewa</label>
            <input
              type="date"
              required
              min={todayStr}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            {fieldErrors.startDate && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.startDate}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Durasi (Bulan)</label>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={m}>
                  {m} bulan
                </option>
              ))}
            </select>
            {fieldErrors.months && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.months}</p>
            )}
          </div>

          <div className="rounded-lg bg-slate-50 p-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Estimasi Total ({months} bulan)</span>
              <span className="font-semibold text-slate-900">{formatRupiah(estimatedTotal)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Tagihan ditagihkan setiap bulan setelah pengajuan disetujui pemilik.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              {errorMsg}{' '}
              {errorMsg.includes('masuk') && (
                <Link href="/login" className="font-semibold underline">
                  Masuk sekarang
                </Link>
              )}
            </div>
          )}

          {successId && (
            <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
              Pengajuan sewa berhasil dikirim dengan status <strong>Menunggu</strong>.{' '}
              <Link href="/rental-requests" className="font-semibold underline">
                Lihat daftar pengajuan
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {submitting ? 'Mengirim Pengajuan...' : 'Ajukan Sewa'}
          </button>
        </form>
      )}
    </div>
  );
}
