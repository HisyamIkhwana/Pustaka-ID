'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client.js';
import { formatDate, formatRupiah } from '@/lib/format.js';
import { getLoanStatus } from '@/lib/fine-calculator.js';
import LoanBadge from '@/components/LoanBadge.jsx';
import Notice from '@/components/Notice.jsx';

const NUMBER_COLOR = { safe: 'text-aman', warning: 'text-waspada', overdue: 'text-telat' };

export default function MyLoansPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/student/loans').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="text-tinta-muted">Memuat pinjaman…</p>;

  return (
    <div className="space-y-10">
      <section aria-labelledby="active-title">
        <h1 id="active-title" className="text-[28px] font-semibold leading-tight">Pinjaman saya</h1>
        <p className="mt-1 text-tinta-muted">Sisa waktu sebelum buku harus dikembalikan.</p>

        {data.active.length === 0 ? (
          <div className="card mt-5 p-6">
            <p className="font-semibold">Tidak ada buku yang sedang dipinjam.</p>
            <p className="mt-1 text-sm text-tinta-muted">Tunjukkan kartu anggota di bawah kepada pustakawan untuk meminjam.</p>
          </div>
        ) : (
          <ul className="mt-5 space-y-3">
            {data.active.map((loan) => {
              // Dihitung ulang di browser agar selalu sesuai waktu saat ini.
              const state = getLoanStatus(loan.dueDate);
              const overdue = state.level === 'overdue';
              return (
                <li key={loan.loanId} className={`card flex items-center gap-4 p-5`}>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold">{loan.title}</h2>
                    <p className="text-sm text-tinta-muted">{loan.author}</p>
                    <p className="mt-1 text-sm">Kembali paling lambat <strong>{formatDate(loan.dueDate)}</strong></p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <LoanBadge state={state} />
                      {overdue && <span className="text-xs font-medium text-telat">Denda sementara {formatRupiah(state.estimatedFine)}</span>}
                    </div>
                  </div>
                  <div className="shrink-0 text-center">
                    <p className={`font-display text-4xl font-bold leading-none ${NUMBER_COLOR[state.level]}`}>
                      {overdue ? state.daysOverdue : state.daysLeft}
                    </p>
                    <p className="mt-1 text-xs text-tinta-muted">{overdue ? 'hari terlambat' : state.daysLeft === 0 ? 'hari ini' : 'hari lagi'}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="card-title">
        <h2 id="card-title" className="text-xl font-bold">Kartu anggota digital</h2>
        <div className="card mt-4 flex flex-col items-center gap-5 rounded-feature p-6 sm:flex-row sm:items-center">
          <img src={data.card.qrDataUrl} alt={`QR Code kartu anggota ${data.card.name}`} width={208} height={208} className="h-52 w-52 shrink-0 rounded-2xl border border-garis" />
          <div className="text-center sm:text-left">
            <p className="text-xl font-semibold">{data.card.name}</p>
            <p className="text-tinta-muted">NIM {data.card.identifier}</p>
            <p className="mt-4 max-w-xs text-sm text-tinta-muted">
              Perlihatkan kode ini kepada pustakawan saat meminjam buku. Naikkan kecerahan layar jika sulit dipindai.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
