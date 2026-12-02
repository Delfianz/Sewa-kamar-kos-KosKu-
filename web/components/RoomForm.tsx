'use client';

import { useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { ApiClientError, PUBLIC_API_ORIGIN, apiFetch } from '@/lib/api';
import type { Facility, Property, Room, RoomStatus } from '@/lib/types';

export function RoomForm({ existingRoom }: { existingRoom?: Room }) {
  const router = useRouter();
  const isEdit = Boolean(existingRoom);

  const [properties, setProperties] = useState<Property[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [propertyId, setPropertyId] = useState(existingRoom?.propertyId || '');
  const [roomNumber, setRoomNumber] = useState(existingRoom?.roomNumber || '');
  const [type, setType] = useState(existingRoom?.type || '');
  const [monthlyPrice, setMonthlyPrice] = useState(
    existingRoom ? String(Number(existingRoom.monthlyPrice)) : '',
  );
  const [status, setStatus] = useState<RoomStatus>(existingRoom?.status || 'AVAILABLE');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>(
    existingRoom?.facilities.map((f) => f.id) || [],
  );
  const [photoPaths, setPhotoPaths] = useState<string[]>(existingRoom?.photoPaths || []);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<{ data: Property[] }>('/properties?limit=100'),
      apiFetch<{ data: Facility[] }>('/facilities'),
    ])
      .then(([propRes, facRes]) => {
        setProperties(propRes.data);
        setFacilities(facRes.data);
        if (!isEdit && propRes.data.length > 0 && !propertyId) {
          setPropertyId(propRes.data[0].id);
        }
      })
      .catch((err) => {
        setGeneralError(err instanceof Error ? err.message : 'Gagal memuat data properti/fasilitas');
      });
  }, [isEdit, propertyId]);

  function toggleFacility(id: string) {
    setSelectedFacilities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setGeneralError(null);
    setFieldErrors({});

    try {
      if (isEdit && existingRoom) {
        await apiFetch(`/rooms/${existingRoom.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            roomNumber,
            type,
            monthlyPrice: Number(monthlyPrice),
            status,
            facilityIds: selectedFacilities,
          }),
        });
        router.push('/owner/rooms');
        router.refresh();
      } else {
        const res = await apiFetch<{ data: Room }>('/rooms', {
          method: 'POST',
          body: JSON.stringify({
            propertyId,
            roomNumber,
            type,
            monthlyPrice: Number(monthlyPrice),
            facilityIds: selectedFacilities,
          }),
        });
        router.push(`/owner/rooms/${res.data.id}/edit`);
        router.refresh();
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setGeneralError(err.message);
        const mapped: Record<string, string> = {};
        for (const d of err.details) {
          mapped[d.path] = d.message;
        }
        if (err.code === 'DUPLICATE_ROOM_NUMBER') {
          mapped.roomNumber = err.message;
        }
        setFieldErrors(mapped);
      } else {
        setGeneralError('Gagal menyimpan data kamar');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !existingRoom) return;

    setUploading(true);
    setPhotoMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ data: { photoPaths: string[] } }>(
        `/rooms/${existingRoom.id}/photos`,
        {
          method: 'POST',
          body: formData,
        },
      );
      setPhotoPaths(res.data.photoPaths);
      setPhotoMsg('Foto kamar berhasil diunggah.');
    } catch (err) {
      setPhotoMsg(err instanceof ApiClientError ? err.message : 'Gagal mengunggah foto');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleDelete() {
    if (!existingRoom) return;
    if (!window.confirm('Yakin ingin menghapus kamar ini?')) return;

    setGeneralError(null);
    try {
      await apiFetch(`/rooms/${existingRoom.id}`, { method: 'DELETE' });
      router.push('/owner/rooms');
      router.refresh();
    } catch (err) {
      setGeneralError(err instanceof ApiClientError ? err.message : 'Gagal menghapus kamar');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {generalError && (
          <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{generalError}</div>
        )}

        {!isEdit && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Properti Kos</label>
            <select
              required
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.city})
                </option>
              ))}
            </select>
            {fieldErrors.propertyId && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.propertyId}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nomor Kamar</label>
            <input
              type="text"
              required
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="Mis. A-01"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            {fieldErrors.roomNumber && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.roomNumber}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Tipe Kamar</label>
            <input
              type="text"
              required
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Mis. VIP AC"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            {fieldErrors.type && <p className="mt-1 text-xs text-rose-600">{fieldErrors.type}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Harga Bulanan (Rp)</label>
            <input
              type="number"
              required
              min={1}
              value={monthlyPrice}
              onChange={(e) => setMonthlyPrice(e.target.value)}
              placeholder="1500000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
            {fieldErrors.monthlyPrice && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.monthlyPrice}</p>
            )}
          </div>

          {isEdit && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Status Kamar</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RoomStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="AVAILABLE">Tersedia</option>
                <option value="OCCUPIED">Terisi</option>
                <option value="MAINTENANCE">Perawatan</option>
              </select>
              {fieldErrors.status && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.status}</p>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">Fasilitas Kamar</label>
          <div className="flex flex-wrap gap-2">
            {facilities.map((fac) => {
              const checked = selectedFacilities.includes(fac.id);
              return (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => toggleFacility(fac.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    checked
                      ? 'border-teal-700 bg-teal-50 text-teal-800'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {fac.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Kamar'}
          </button>

          {isEdit && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
            >
              Hapus Kamar
            </button>
          )}
        </div>
      </form>

      {isEdit && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Foto Kamar (Maks. 5 foto, JPG/PNG ≤ 2 MB)</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photoPaths.map((p) => (
              <div key={p} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                <img
                  src={`${PUBLIC_API_ORIGIN}${p}`}
                  alt="Foto kamar"
                  className="h-28 w-full object-cover"
                />
              </div>
            ))}
          </div>
          {photoPaths.length < 5 && (
            <div className="mt-4">
              <input
                type="file"
                accept="image/jpeg,image/png"
                disabled={uploading}
                onChange={handlePhotoUpload}
                className="text-sm text-slate-600"
              />
            </div>
          )}
          {photoMsg && <p className="mt-2 text-sm text-slate-700">{photoMsg}</p>}
        </div>
      )}
    </div>
  );
}
