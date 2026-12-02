import Link from 'next/link';
import { Suspense } from 'react';
import { MapPin } from 'lucide-react';
import { RoomFilterBar } from '@/components/RoomFilterBar';
import { StatusBadge } from '@/components/StatusBadge';
import { PUBLIC_API_ORIGIN, serverApiFetch } from '@/lib/api';
import { ROOM_STATUS_MAP, formatRupiah } from '@/lib/format';
import type { PaginationMeta, Room } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface RoomsSearchParams {
  page?: string;
  limit?: string;
  q?: string;
  city?: string;
  type?: string;
  minPrice?: string;
  maxPrice?: string;
  available?: string;
  sort?: string;
}

export default async function RoomsPage({ searchParams }: { searchParams: RoomsSearchParams }) {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(searchParams)) {
    if (val) qs.set(key, val);
  }
  if (!qs.has('page')) qs.set('page', '1');
  if (!qs.has('limit')) qs.set('limit', '10');

  let rooms: Room[] = [];
  let meta: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };
  let loadError: string | null = null;

  try {
    const res = await serverApiFetch<{ data: Room[]; meta: PaginationMeta }>(
      `/rooms?${qs.toString()}`,
    );
    rooms = res.data;
    meta = res.meta;
  } catch (err) {
    loadError = err instanceof Error ? err.message : 'Gagal memuat daftar kamar';
  }

  function buildPageHref(nextPage: number) {
    const next = new URLSearchParams(qs.toString());
    next.set('page', String(nextPage));
    return `/rooms?${next.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Daftar Kamar Kos</h1>
        <p className="text-sm text-slate-600">
          Temukan kamar sesuai lokasi, tipe, fasilitas, dan anggaran bulanan Anda.
        </p>
      </div>

      <Suspense fallback={<div className="h-24 rounded-xl bg-slate-100" />}>
        <RoomFilterBar />
      </Suspense>

      {loadError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadError}
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Tidak ada kamar yang sesuai dengan kriteria pencarian Anda.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
              const badge = ROOM_STATUS_MAP[room.status];
              return (
                <Link
                  key={room.id}
                  href={`/rooms/${room.id}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-teal-600"
                >
                  <div className="relative h-44 bg-slate-200">
                    {room.photoPaths[0] ? (
                      <img
                        src={`${PUBLIC_API_ORIGIN}${room.photoPaths[0]}`}
                        alt={`Kamar ${room.roomNumber}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-500">
                        Belum ada foto kamar
                      </div>
                    )}
                    <div className="absolute right-3 top-3">
                      <StatusBadge label={badge.label} cls={badge.cls} />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-teal-700">{room.property?.name}</p>
                        <h2 className="text-base font-semibold text-slate-900 group-hover:text-teal-700">
                          Kamar {room.roomNumber} · {room.type}
                        </h2>
                      </div>
                    </div>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {room.property?.city}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {room.facilities.slice(0, 4).map((f) => (
                        <span
                          key={f.id}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          {f.name}
                        </span>
                      ))}
                      {room.facilities.length > 4 && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                          +{room.facilities.length - 4}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto pt-4 flex items-baseline justify-between border-t border-slate-100">
                      <span className="text-base font-bold text-slate-900">
                        {formatRupiah(room.monthlyPrice)}
                        <span className="text-xs font-normal text-slate-500">/bulan</span>
                      </span>
                      <span className="text-xs font-semibold text-teal-700">Lihat Detail →</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
            <span className="text-slate-600">
              Halaman <strong>{meta.page}</strong> dari <strong>{Math.max(meta.totalPages, 1)}</strong>{' '}
              (Total {meta.total} kamar)
            </span>
            <div className="flex gap-2">
              {meta.page > 1 && (
                <Link
                  href={buildPageHref(meta.page - 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Sebelumnya
                </Link>
              )}
              {meta.page < meta.totalPages && (
                <Link
                  href={buildPageHref(meta.page + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Berikutnya
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
