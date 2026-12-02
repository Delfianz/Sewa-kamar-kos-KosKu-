'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { StatusBadge } from '@/components/StatusBadge';
import { ApiClientError, apiFetch } from '@/lib/api';
import { ROOM_STATUS_MAP, formatRupiah } from '@/lib/format';
import type { Property, Room } from '@/lib/types';

export default function OwnerRoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [propRes, roomRes] = await Promise.all([
          apiFetch<{ data: Property[] }>('/properties?limit=100'),
          apiFetch<{ data: Room[] }>('/rooms?limit=100'),
        ]);
        const myPropertyIds = new Set(propRes.data.map((p) => p.id));
        setRooms(roomRes.data.filter((r) => myPropertyIds.has(r.propertyId)));
      } catch (err) {
        setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memuat daftar kamar');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kelola Kamar</h1>
          <p className="text-sm text-slate-600">Tambah, ubah tarif, unggah foto, dan atur status kamar.</p>
        </div>
        <Link
          href="/owner/rooms/new"
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          + Tambah Kamar
        </Link>
      </div>

      {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}

      {loading ? (
        <p className="text-sm text-slate-500">Memuat kamar...</p>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Belum ada kamar pada properti aktif Anda. Pastikan Anda sudah memiliki properti sebelum menambah kamar.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Properti</th>
                <th className="px-4 py-3">Nomor</th>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">Harga / Bulan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((room) => {
                const badge = ROOM_STATUS_MAP[room.status];
                return (
                  <tr key={room.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{room.property?.name}</td>
                    <td className="px-4 py-3">{room.roomNumber}</td>
                    <td className="px-4 py-3">{room.type}</td>
                    <td className="px-4 py-3 font-medium">{formatRupiah(room.monthlyPrice)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={badge.label} cls={badge.cls} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/owner/rooms/${room.id}/edit`}
                        className="font-semibold text-teal-700 hover:underline"
                      >
                        Ubah / Foto
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
