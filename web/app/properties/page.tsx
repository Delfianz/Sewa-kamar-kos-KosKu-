'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ApiClientError, apiFetch } from '@/lib/api';
import type { PaginationMeta, Property, User } from '@/lib/types';

export default function PropertiesPage() {
  const [user, setUser] = useState<User | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [rules, setRules] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async (targetPage: number) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [meRes, propRes] = await Promise.all([
        apiFetch<{ data: User }>('/auth/me'),
        apiFetch<{ data: Property[]; meta: PaginationMeta }>(`/properties?page=${targetPage}&limit=10`),
      ]);
      setUser(meRes.data);
      setProperties(propRes.data);
      setMeta(propRes.meta);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memuat properti');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(page);
  }, [loadData, page]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await apiFetch('/properties', {
        method: 'POST',
        body: JSON.stringify({ name, address, city, rules: rules || undefined }),
      });
      setName('');
      setAddress('');
      setCity('');
      setRules('');
      await loadData(1);
      setPage(1);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Gagal menambah properti');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(prop: Property) {
    try {
      await apiFetch(`/properties/${prop.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !prop.isActive }),
      });
      await loadData(page);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal mengubah status properti');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manajemen Properti Kos</h1>
        <p className="text-sm text-slate-600">
          {user?.role === 'OWNER'
            ? 'Tambah dan kelola bangunan kos milik Anda.'
            : 'Pantau seluruh properti kos yang terdaftar di platform.'}
        </p>
      </div>

      {user?.role === 'OWNER' && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold text-slate-900">Tambah Properti Baru</h2>
          {formError && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{formError}</div>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Nama Properti</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Kos Anggrek Setiabudi"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Kota</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bandung"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Alamat Lengkap</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Jl. Dr. Setiabudi No. 88"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Peraturan Kos (Opsional)</label>
            <textarea
              rows={2}
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder="Jam malam, tamu, kebersihan..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Tambah Properti'}
          </button>
        </form>
      )}

      {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}

      {loading ? (
        <p className="text-sm text-slate-500">Memuat data properti...</p>
      ) : properties.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Belum ada properti terdaftar.
        </div>
      ) : (
        <div className="space-y-3">
          {properties.map((prop) => (
            <div
              key={prop.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{prop.name}</h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      prop.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {prop.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-sm text-slate-600">
                  {prop.address}, {prop.city}
                </p>
                <p className="text-xs text-slate-500">
                  Jumlah kamar: {prop._count?.rooms ?? 0}
                  {prop.owner ? ` · Pemilik: ${prop.owner.name}` : ''}
                </p>
              </div>

              {user?.role === 'OWNER' && (
                <button
                  type="button"
                  onClick={() => toggleActive(prop)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {prop.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              )}
            </div>
          ))}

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
