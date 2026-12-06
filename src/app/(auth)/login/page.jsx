'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client.js';
import Notice from '@/components/Notice.jsx';

const ROLES = {
  ADMIN: { tab: 'Pustakawan', label: 'NIP atau username', placeholder: 'mis. admin' },
  STUDENT: { tab: 'Mahasiswa', label: 'NIM', placeholder: 'mis. 241351036' },
};

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState('STUDENT');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/api/auth/login', { method: 'POST', body: { identifier, password, role } });
      router.replace(data.redirectTo);
      router.refresh();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-between bg-gradient-to-b from-rak-light via-rak-soft to-white px-6 py-8 sm:px-10 lg:bg-gradient-to-br lg:px-14 lg:py-14">
        <p className="font-display text-xl font-semibold">PustakaID</p>
        <div className="my-10 max-w-md lg:my-0">
          <div className="glass-surface mb-6 inline-flex min-h-[32px] items-center px-4 text-sm font-medium text-rak-pressed">
            Sirkulasi QR Code
          </div>
          <h1 className="text-[32px] font-bold leading-tight sm:text-4xl">
            Pinjam dan kembalikan buku cukup dengan satu pindai.
          </h1>
          <p className="mt-4 text-tinta-muted">
            Pustakawan mencatat transaksi dari kamera ponsel. Mahasiswa memantau sisa waktu pinjam dari kartu anggota digital.
          </p>
        </div>
        <p className="hidden text-sm text-tinta-muted lg:block">Masa pinjam 7 hari, maksimal 3 buku, denda Rp500 per hari.</p>
      </section>

      <section className="flex items-center px-6 py-10 sm:px-10 lg:px-16">
        <form onSubmit={submit} className="mx-auto w-full max-w-sm">
          <h2 className="text-[28px] font-semibold">Masuk</h2>

          <div role="tablist" aria-label="Masuk sebagai" className="glass-surface mt-6 grid grid-cols-2 gap-1 p-1">
            {Object.entries(ROLES).map(([key, r]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={role === key}
                onClick={() => {
                  setRole(key);
                  setError('');
                }}
                className={`min-h-[44px] rounded-full px-3 text-sm font-medium transition-colors ${role === key ? 'bg-rak-light text-rak-pressed shadow-control' : 'text-tinta-muted hover:text-tinta'}`}
              >
                {r.tab}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="identifier" className="mb-2 block text-sm font-medium">
                {ROLES[role].label}
              </label>
              <input
                id="identifier"
                className="field"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={ROLES[role].placeholder}
                autoComplete="username"
                inputMode={role === 'STUDENT' ? 'numeric' : 'text'}
                required
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium">
                Kata sandi
              </label>
              <input
                id="password"
                type="password"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          {error && <Notice tone="error" className="mt-4">{error}</Notice>}

          <button type="submit" disabled={loading} className="btn btn-primary mt-6 w-full">
            {loading ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
      </section>
    </div>
  );
}
