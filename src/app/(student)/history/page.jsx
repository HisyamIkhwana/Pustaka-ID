'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client.js';
import { formatDate, formatRupiah } from '@/lib/format.js';
import Notice from '@/components/Notice.jsx';

export default function HistoryPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/student/loans').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="text-tinta-muted">Memuat riwayat…</p>;

  return (
    <div>
      <h1 className="text-[28px] font-semibold leading-tight">Riwayat peminjaman</h1>
      <p className="mt-1 text-tinta-muted">Semua buku yang pernah Anda pinjam.</p>

      {data.history.length === 0 ? (
        <div className="card mt-5 p-6">
          <p className="font-semibold">Belum ada riwayat.</p>
          <p className="mt-1 text-sm text-tinta-muted">Riwayat muncul setelah Anda meminjam buku pertama.</p>
        </div>
      ) : (
        <div className="card mt-5 overflow-x-auto !p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-garis bg-rak-soft text-tinta-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Buku</th>
                <th scope="col" className="px-4 py-3 font-semibold">Dipinjam</th>
                <th scope="col" className="px-4 py-3 font-semibold">Dikembalikan</th>
                <th scope="col" className="px-4 py-3 font-semibold">Denda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-garis">
              {data.history.map((h) => (
                <tr key={h.loanId}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{h.title}</p>
                    <p className="text-xs text-tinta-muted">{h.author}</p>
                  </td>
                  <td className="px-4 py-3">{formatDate(h.borrowedAt)}</td>
                  <td className="px-4 py-3">
                    {h.loanStatus === 'ACTIVE' ? <span className="badge bg-label-soft text-tinta">Masih dipinjam</span> : formatDate(h.returnedAt)}
                  </td>
                  <td className="px-4 py-3">
                    {h.fineAmount ? (
                      <>
                        <p className="font-semibold text-telat">{formatRupiah(h.fineAmount)}</p>
                        <p className="text-xs text-tinta-muted">Terlambat {h.fineDays} hari{h.finePaid ? ', lunas' : ', belum lunas'}</p>
                      </>
                    ) : (
                      <span className="text-tinta-muted">Tidak ada</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
