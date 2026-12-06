'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from './icons.jsx';
import { api } from '@/lib/api-client.js';

const NAV = [
  { href: '/my-loans', label: 'Pinjaman saya', icon: 'clock' },
  { href: '/history', label: 'Riwayat', icon: 'history' },
];

const initial = (name) => (name?.trim()?.[0] ?? '?').toUpperCase();

export default function StudentShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen print:hidden">
      <header className="bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rak-light font-semibold text-rak-pressed" aria-hidden="true">
              {initial(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight">PustakaID</p>
              <p className="truncate text-xs text-tinta-muted">
                {user.name} ({user.identifier})
              </p>
            </div>
          </div>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Menu mahasiswa">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                    active ? 'bg-rak-light text-rak-pressed' : 'text-tinta-muted hover:bg-kertas hover:text-tinta'
                  }`}
                >
                  <Icon name={item.icon} className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <button type="button" onClick={logout} aria-label="Keluar" className="btn btn-secondary btn-icon !p-0">
            <Icon name="logout" className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 pb-32 pt-6 sm:px-6 sm:pb-10 sm:pt-8">{children}</main>

      <nav
        aria-label="Menu mahasiswa"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:hidden"
      >
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-rak-dark p-2 shadow-floating">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                className={
                  active
                    ? 'flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-medium text-rak-dark transition-all'
                    : 'grid h-11 w-11 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10'
                }
              >
                <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                {active && <span>{item.label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
