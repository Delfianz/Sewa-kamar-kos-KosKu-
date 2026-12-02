'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RoomForm } from '@/components/RoomForm';
import { ApiClientError, apiFetch } from '@/lib/api';
import type { Room } from '@/lib/types';

export default function EditRoomPage() {
  const params = useParams<{ id: string }>();
  const [room, setRoom] = useState<Room | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ data: Room }>(`/rooms/${params.id}`)
      .then((res) => setRoom(res.data))
      .catch((err) => {
        setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memuat detail kamar');
      });
  }, [params.id]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ubah Kamar & Foto</h1>
          <p className="text-sm text-slate-600">Perbarui detail kamar atau unggah foto baru.</p>
        </div>
        <Link href="/owner/rooms" className="text-sm font-medium text-slate-600 hover:text-teal-700">
          ← Kembali
        </Link>
      </div>

      {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}
      {!room && !errorMsg && <p className="text-sm text-slate-500">Memuat data kamar...</p>}
      {room && <RoomForm existingRoom={room} />}
    </div>
  );
}
