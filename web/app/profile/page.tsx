'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { ApiClientError, apiFetch } from '@/lib/api';
import { ROLE_LABEL_MAP } from '@/lib/format';
import type { User } from '@/lib/types';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ data: User }>('/auth/me')
      .then((res) => {
        setUser(res.data);
        setName(res.data.name);
        setPhone(res.data.phone);
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ data: User }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone }),
      });
      setUser(res.data);
      setMsg('Profil berhasil diperbarui.');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal memperbarui profil');
    } finally {
      setSaving(false);
    }
  }

  async function handleAnonymize() {
    if (
      !window.confirm(
        'Apakah Anda yakin ingin menghapus/menanonimkan akun Anda sesuai hak UU PDP? Akun akan dinonaktifkan permanen.',
      )
    ) {
      return;
    }

    try {
      await apiFetch('/auth/me', { method: 'DELETE' });
      router.push('/');
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Gagal menganonimkan akun');
    }
  }

  if (!user) return <p className="text-sm text-slate-500">Memuat profil...</p>;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profil & Privasi Akun</h1>
        <p className="text-sm text-slate-600">Peran: {ROLE_LABEL_MAP[user.role]}</p>
      </div>

      <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {msg && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</div>}
        {errorMsg && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{errorMsg}</div>}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Nama Lengkap</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Nomor Telepon</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>

      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-6 space-y-2">
        <h2 className="text-base font-semibold text-rose-900">Pelindungan Data Pribadi (UU PDP)</h2>
        <p className="text-xs text-rose-800">
          Anda berhak meminta penghapusan atau anonimisasi data pribadi dari sistem KosKu.
        </p>
        <button
          type="button"
          onClick={handleAnonymize}
          className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
        >
          Hapus / Anonimkan Akun Saya
        </button>
      </div>
    </div>
  );
}
