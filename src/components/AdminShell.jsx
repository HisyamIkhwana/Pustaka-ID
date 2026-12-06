'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from './icons.jsx';
import { api } from '@/lib/api-client.js';

const NAV = [
  { href: '/dashboard', label: 'Ringkasan', short: 'Ringkasan', icon: 'home' },
  { href: '/books', label: 'Katalog buku', short: 'Buku', icon: 'book' },
  { href: '/borrow', label: 'Peminjaman', short: 'Pinjam', icon: 'upload' },
  { href: '/return', label: 'Pengembalian', short: 'Kembali', icon: 'download' },
  { href: '/maintenance', label: 'Pemeliharaan data', short: 'Data', icon: 'trash' },
];

const initial = (name) => (name?.trim()?.[0] ?? '?').toUpperCase();

export default function AdminShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr] print:hidden">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-garis bg-white px-4 py-6 lg:flex">
        <div className="px-3">
          <p className="font-display text-xl font-semibold">PustakaID</p>
          <p className="mt-0.5 text-sm text-tinta-muted">Meja sirkulasi</p>
        </div>
        <nav className="mt-8 flex-1 space-y-1" aria-label="Menu utama">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className={`flex min-h-[44px] items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors ${
                isActive(item.href) ? 'bg-rak-light text-rak-pressed' : 'text-tinta-muted hover:bg-kertas hover:text-tinta'
              }`}
            >
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="rounded-card bg-kertas p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rak-light font-semibold text-rak-pressed" aria-hidden="true">
              {initial(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-tinta-muted">{user.identifier}</p>
            </div>
          </div>
          <button type="button" onClick={logout} className="btn btn-secondary btn-sm mt-3 w-full">
            <Icon name="logout" className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Header mobile */}
        <header className="flex items-center justify-between gap-3 bg-white px-5 py-3 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rak-light font-semibold text-rak-pressed" aria-hidden="true">
              {initial(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight">PustakaID</p>
              <p className="truncate text-xs text-tinta-muted">{user.name}</p>
            </div>
          </div>
          <button type="button" onClick={logout} aria-label="Keluar" className="btn btn-secondary btn-icon !p-0">
            <Icon name="logout" className="h-5 w-5" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl px-5 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">{children}</main>

        {/* Navigasi bawah mobile: pil hitam mengambang, kapsul putih untuk menu aktif */}
        <nav
          aria-label="Menu utama"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <div className="pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full bg-rak-dark p-2 shadow-floating">
            {NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  title={item.label}
                  className={
                    active
                      ? 'flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-medium text-rak-dark transition-all'
                      : 'grid h-11 w-11 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10'
                  }
                >
                  <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                  {active && <span>{item.short}</span>}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
