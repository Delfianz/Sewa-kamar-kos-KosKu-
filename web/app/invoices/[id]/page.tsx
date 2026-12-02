'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiClientError, PUBLIC_API_URL, apiFetch } from '@/lib/api';
import {
  INVOICE_STATUS_MAP,
  PROOF_STATUS_MAP,
  formatDateTimeWib,
  formatDateWib,
  formatRupiah,
} from '@/lib/format';
import type { InvoiceStatus, ProofStatus, User } from '@/lib/types';

interface PaymentProofItem {
  id: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  status: ProofStatus;
  rejectReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

interface InvoiceDetail {
  id: string;
  period: string;
  dueDate: string;
  amount: string;
  status: InvoiceStatus;
  paidAt: string | null;
  rental: {
    startDate: string;
    endDate: string;
    request: {
      tenant: { id: string; name: string; email: string; phone: string };
      room: {
        roomNumber: string;
        type: string;
        property: { name: string; address: string; city: string };
      };
    };
  };
  paymentProofs: PaymentProofItem[];
}

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [meRes, invRes] = await Promise.all([
        apiFetch<{ data: User }>('/auth/me'),
        apiFetch<{ data: InvoiceDetail }>(`/invoices/${params.id}`),
      ]);
      setUser(meRes.data);
      setInvoice(invRes.data);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memuat detail tagihan');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleProofUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !invoice) return;

    setUploading(true);
    setUploadMsg(null);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      await apiFetch(`/invoices/${invoice.id}/payment-proofs`, {
        method: 'POST',
        body: formData,
      });
      setUploadMsg('Bukti pembayaran berhasil diunggah dan menunggu verifikasi pemilik.');
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal mengunggah bukti bayar');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleVerify(proofId: string, decision: 'APPROVE' | 'REJECT') {
    setErrorMsg(null);
    const reason = rejectReasons[proofId]?.trim();
    if (decision === 'REJECT' && !reason) {
      setErrorMsg('Alasan penolakan wajib diisi.');
      return;
    }

    try {
      await apiFetch(`/payment-proofs/${proofId}/verification`, {
        method: 'PATCH',
        body: JSON.stringify(decision === 'REJECT' ? { decision, reason } : { decision }),
      });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memverifikasi bukti bayar');
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Memuat detail tagihan...</p>;
  }

  if (!invoice) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {errorMsg || 'Tagihan tidak ditemukan'}
        </div>
        <Link href="/invoices" className="text-sm font-medium text-teal-700 hover:underline">
          ← Kembali ke Daftar Tagihan
        </Link>
      </div>
    );
  }

  const invBadge = INVOICE_STATUS_MAP[invoice.status];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/invoices" className="text-sm font-medium text-slate-600 hover:text-teal-700">
        ← Kembali ke Daftar Tagihan
      </Link>

      {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}
      {uploadMsg && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{uploadMsg}</div>}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-teal-700">
              {invoice.rental.request.room.property.name} · Kamar{' '}
              {invoice.rental.request.room.roomNumber}
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              Tagihan Periode {formatDateWib(invoice.period)}
            </h1>
          </div>
          <StatusBadge label={invBadge.label} cls={invBadge.cls} />
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-slate-500">Nominal Tagihan</span>
            <p className="text-lg font-bold text-slate-900">{formatRupiah(invoice.amount)}</p>
          </div>
          <div>
            <span className="text-slate-500">Jatuh Tempo</span>
            <p className="font-medium text-slate-900">{formatDateWib(invoice.dueDate)}</p>
          </div>
          <div>
            <span className="text-slate-500">Penyewa</span>
            <p className="font-medium text-slate-900">
              {invoice.rental.request.tenant.name} ({invoice.rental.request.tenant.phone})
            </p>
          </div>
          {invoice.paidAt && (
            <div>
              <span className="text-slate-500">Dilunasi pada</span>
              <p className="font-medium text-emerald-700">{formatDateTimeWib(invoice.paidAt)}</p>
            </div>
          )}
        </div>

        {user?.role === 'TENANT' && invoice.status !== 'PAID' && (
          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Unggah Bukti Pembayaran (JPG, PNG, atau PDF · Maks. 5 MB)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Lakukan transfer manual ke rekening pemilik lalu unggah struk bukti bayar di sini.
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              disabled={uploading}
              onChange={handleProofUpload}
              className="mt-3 text-sm text-slate-600"
            />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Riwayat Bukti Pembayaran</h2>
        {invoice.paymentProofs.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada bukti pembayaran yang diunggah.</p>
        ) : (
          <div className="space-y-3">
            {invoice.paymentProofs.map((proof) => {
              const pBadge = PROOF_STATUS_MAP[proof.status];
              return (
                <div
                  key={proof.id}
                  className="rounded-lg border border-slate-200 p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        Diunggah {formatDateTimeWib(proof.createdAt)} · {(proof.sizeBytes / 1024).toFixed(1)} KB ({proof.mimeType})
                      </p>
                      <a
                        href={`${PUBLIC_API_URL}/payment-proofs/${proof.id}/file`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-teal-700 hover:underline"
                      >
                        Unduh Berkas Bukti Bayar
                      </a>
                    </div>
                    <StatusBadge label={pBadge.label} cls={pBadge.cls} />
                  </div>

                  {proof.rejectReason && (
                    <p className="rounded bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                      Alasan ditolak: {proof.rejectReason}
                    </p>
                  )}

                  {user?.role === 'OWNER' && proof.status === 'PENDING' && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => handleVerify(proof.id, 'APPROVE')}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Setujui (Lunas)
                      </button>
                      <input
                        type="text"
                        placeholder="Alasan penolakan..."
                        value={rejectReasons[proof.id] || ''}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({ ...prev, [proof.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleVerify(proof.id, 'REJECT')}
                        className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
