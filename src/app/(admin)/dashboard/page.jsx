import Link from 'next/link';
import { getDashboardStats } from '@/lib/stats.js';
import { getLoanStatus, FINE_PER_DAY } from '@/lib/fine-calculator.js';
import { formatDate, formatRupiah } from '@/lib/format.js';
import LoanBadge from '@/components/LoanBadge.jsx';
import { Icon } from '@/components/icons.jsx';

export const metadata = { title: 'Ringkasan' };
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const s = await getDashboardStats();

  const stats = [
    { label: 'Judul di katalog', value: s.titles },
    { label: 'Eksemplar tersedia', value: s.items.available },
    { label: 'Sedang dipinjam', value: s.activeLoans },
    { label: 'Lewat jatuh tempo', value: s.overdueLoans, alert: s.overdueLoans > 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight">Ringkasan sirkulasi</h1>
          <p className="mt-1 text-tinta-muted">Kondisi perpustakaan saat ini.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/borrow" className="btn btn-primary">
            <Icon name="upload" className="h-4 w-4" />
            Catat peminjaman
          </Link>
          <Link href="/return" className="btn btn-secondary">
            <Icon name="download" className="h-4 w-4" />
            Catat pengembalian
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st) => (
          <div key={st.label} className="card">
            <dt className="text-sm text-tinta-muted">{st.label}</dt>
            <dd className={`mt-1 font-display text-3xl font-bold ${st.alert ? 'text-telat' : ''}`}>{st.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="overdue-title">
          <h2 id="overdue-title" className="mb-3 text-lg font-semibold">Perlu ditindaklanjuti</h2>
          {s.overdueList.length === 0 ? (
            <p className="card p-5 text-sm text-tinta-muted">Tidak ada buku yang terlambat dikembalikan.</p>
          ) : (
            <ul className="card divide-y divide-garis !p-0">
              {s.overdueList.map((l) => {
                const state = getLoanStatus(l.dueDate);
                return (
                  <li key={l.loanId} className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{l.title}</p>
                      <p className="text-sm text-tinta-muted">
                        {l.studentName} ({l.identifier})
                      </p>
                      <p className="text-xs text-tinta-muted">Jatuh tempo {formatDate(l.dueDate)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <LoanBadge state={state} />
                      <p className="mt-1 text-xs text-tinta-muted">Denda {formatRupiah(state.estimatedFine)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-2 text-xs text-tinta-muted">Denda dihitung {formatRupiah(FINE_PER_DAY)} per hari tanpa masa tenggang.</p>
        </section>

        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="mb-3 text-lg font-semibold">Transaksi terbaru</h2>
          {s.recent.length === 0 ? (
            <p className="card p-5 text-sm text-tinta-muted">Belum ada transaksi. Mulai dari menu Peminjaman.</p>
          ) : (
            <ul className="card divide-y divide-garis !p-0">
              {s.recent.map((l) => (
                <li key={l.loanId} className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{l.title}</p>
                    <p className="text-sm text-tinta-muted">{l.studentName}</p>
                  </div>
                  <p className="shrink-0 text-right text-sm text-tinta-muted">
                    {l.status === 'ACTIVE' ? `Dipinjam ${formatDate(l.borrowedAt)}` : `Kembali ${formatDate(l.returnedAt)}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
