import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MapPin } from 'lucide-react';
import { RentalRequestForm } from '@/components/RentalRequestForm';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiClientError, PUBLIC_API_ORIGIN, serverApiFetch } from '@/lib/api';
import { ROOM_STATUS_MAP, formatRupiah } from '@/lib/format';
import type { Room } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function RoomDetailPage({ params }: { params: { id: string } }) {
  let room: Room | null = null;

  try {
    const res = await serverApiFetch<{ data: Room }>(`/rooms/${params.id}`);
    room = res.data;
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 404 || err.status === 400)) {
      notFound();
    }
    throw err;
  }

  if (!room) notFound();

  const badge = ROOM_STATUS_MAP[room.status];

  return (
    <div className="space-y-6">
      <Link
        href="/rooms"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Kamar
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {room.photoPaths.length > 0 ? (
              <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2">
                {room.photoPaths.map((p, idx) => (
                  <img
                    key={p}
                    src={`${PUBLIC_API_ORIGIN}${p}`}
                    alt={`Foto kamar ${room.roomNumber} #${idx + 1}`}
                    className={`w-full rounded-lg object-cover ${idx === 0 ? 'h-64 sm:col-span-2' : 'h-40'}`}
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-56 items-center justify-center bg-slate-100 text-sm text-slate-500">
                Belum ada foto yang diunggah pemilik
              </div>
            )}

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-teal-700">{room.property?.name}</p>
                  <h1 className="text-2xl font-bold text-slate-900">
                    Kamar {room.roomNumber} · {room.type}
                  </h1>
                </div>
                <StatusBadge label={badge.label} cls={badge.cls} />
              </div>

              <p className="flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  {room.property?.address}, {room.property?.city}
                </span>
              </p>

              <div className="border-t border-slate-100 pt-4">
                <h2 className="text-sm font-semibold text-slate-900">Harga Sewa Bulanan</h2>
                <p className="mt-1 text-2xl font-bold text-teal-700">
                  {formatRupiah(room.monthlyPrice)}
                  <span className="text-sm font-normal text-slate-500"> / bulan</span>
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h2 className="text-sm font-semibold text-slate-900">Fasilitas Kamar</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {room.facilities.length > 0 ? (
                    room.facilities.map((f) => (
                      <span
                        key={f.id}
                        className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800"
                      >
                        {f.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">Tidak ada data fasilitas</span>
                  )}
                </div>
              </div>

              {room.property?.rules && (
                <div className="border-t border-slate-100 pt-4">
                  <h2 className="text-sm font-semibold text-slate-900">Peraturan Kos</h2>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">
                    {room.property.rules}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <RentalRequestForm
            roomId={room.id}
            monthlyPrice={room.monthlyPrice}
            status={room.status}
          />
        </div>
      </div>
    </div>
  );
}
