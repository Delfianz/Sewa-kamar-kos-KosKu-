import Link from 'next/link';
import { RoomForm } from '@/components/RoomForm';

export default function NewRoomPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tambah Kamar Baru</h1>
          <p className="text-sm text-slate-600">Lengkapi informasi kamar kos Anda.</p>
        </div>
        <Link href="/owner/rooms" className="text-sm font-medium text-slate-600 hover:text-teal-700">
          ← Kembali
        </Link>
      </div>
      <RoomForm />
    </div>
  );
}
