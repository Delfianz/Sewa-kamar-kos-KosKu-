import type {
  InvoiceStatus,
  ProofStatus,
  RequestStatus,
  Role,
  RoomStatus,
} from './types';

export function formatRupiah(value: string | number): string {
  const num = typeof value === 'string' ? Number(value) : value;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isNaN(num) ? 0 : num);
}

export function formatDateWib(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatDateTimeWib(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export const ROOM_STATUS_MAP: Record<RoomStatus, { label: string; cls: string }> = {
  AVAILABLE: { label: 'Tersedia', cls: 'bg-emerald-100 text-emerald-800' },
  OCCUPIED: { label: 'Terisi', cls: 'bg-rose-100 text-rose-800' },
  MAINTENANCE: { label: 'Perawatan', cls: 'bg-amber-100 text-amber-800' },
};

export const REQUEST_STATUS_MAP: Record<RequestStatus, { label: string; cls: string }> = {
  PENDING: { label: 'Menunggu', cls: 'bg-amber-100 text-amber-800' },
  APPROVED: { label: 'Disetujui', cls: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-800' },
  CANCELLED: { label: 'Dibatalkan', cls: 'bg-slate-200 text-slate-700' },
};

export const INVOICE_STATUS_MAP: Record<InvoiceStatus, { label: string; cls: string }> = {
  UNPAID: { label: 'Belum Dibayar', cls: 'bg-rose-100 text-rose-800' },
  AWAITING_VERIFICATION: { label: 'Menunggu Verifikasi', cls: 'bg-amber-100 text-amber-800' },
  PAID: { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-800' },
};

export const PROOF_STATUS_MAP: Record<ProofStatus, { label: string; cls: string }> = {
  PENDING: { label: 'Menunggu Verifikasi', cls: 'bg-amber-100 text-amber-800' },
  APPROVED: { label: 'Disetujui', cls: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-800' },
};

export const ROLE_LABEL_MAP: Record<Role, string> = {
  ADMIN: 'Admin',
  OWNER: 'Pemilik',
  TENANT: 'Penyewa',
};
