'use client';

import { useRef, useState } from 'react';
import QrScanner from '@/components/QrScanner.jsx';
import Notice from '@/components/Notice.jsx';
import { api } from '@/lib/api-client.js';
import { formatDate, formatRupiah } from '@/lib/format.js';
import { FINE_PER_DAY } from '@/lib/fine-calculator.js';

export default function ReturnPage() {
  const [pending, setPending] = useState(null); // hasil lookup menunggu konfirmasi
  const [finePaid, setFinePaid] = useState(false);
  const [notice, setNotice] = useState({ tone: 'info', text: 'Pindai QR Code pada buku yang dikembalikan.' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const pendingRef = useRef(null);

  async function run(task) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // INCLUDE: Memindai QR buku -> Mengidentifikasi transaksi aktif -> Menghitung denda
  function handleScan(raw) {
    const text = raw.trim();
    if (!text || pendingRef.current) return; // sedang menunggu konfirmasi
    if (!text.startsWith('BK-')) {
      setNotice({ tone: 'warning', text: 'Itu bukan QR Code buku (kemungkinan NIM mahasiswa). Pindai QR Code pada buku.' });
      return;
    }
    run(async () => {
      const data = await api(`/api/loans/lookup/${encodeURIComponent(text)}`);
      pendingRef.current = data;
      setPending(data);
      setFinePaid(false);
      setCode('');
      navigator.vibrate?.(40);
      setNotice({ tone: 'info', text: 'Periksa data di bawah, lalu konfirmasi pengembalian.' });
    });
  }

  function cancel() {
    pendingRef.current = null;
    setPending(null);
    setNotice({ tone: 'info', text: 'Dibatalkan. Pindai QR Code buku berikutnya.' });
  }

  function confirm() {
    run(async () => {
      const data = await api('/api/loans/return', {
        method: 'POST',
        body: { bookQrCode: pending.bookQrCode, finePaid },
      });
      pendingRef.current = null;
      setPending(null);
      setNotice({
        tone: 'success',
        text: data.fine
          ? `"${data.book.title}" dikembalikan. Denda ${formatRupiah(data.fine.amount)} tercatat.`
          : `"${data.book.title}" dikembalikan tepat waktu.`,
      });
    });
  }

  const hasFine = pending?.fine.amount > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight">Pengembalian buku</h1>
        <p className="mt-1 text-tinta-muted">
          Denda {formatRupiah(FINE_PER_DAY)} per hari keterlambatan, tanpa masa tenggang.
        </p>
      </div>

      <div aria-live="polite">
        <Notice tone={notice.tone}>{notice.text}</Notice>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="space-y-4" aria-label="Pemindai">
          <h2 className="text-lg font-semibold">Pindai QR Code buku</h2>
          <QrScanner onScan={handleScan} hint="Arahkan ke label QR pada buku" />
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleScan(code);
            }}
          >
            <label htmlFor="code" className="sr-only">Kode buku</label>
            <input id="code" className="field" placeholder="Atau tempel kode label buku (BK-…)" value={code} onChange={(e) => setCode(e.target.value)} />
            <button type="submit" className="btn btn-secondary shrink-0" disabled={busy || !code.trim() || Boolean(pending)}>Cari</button>
          </form>
        </section>

        <section className="space-y-4" aria-label="Konfirmasi pengembalian">
          <h2 className="text-lg font-semibold">Transaksi aktif</h2>
          {pending ? (
            <div className="card space-y-4 p-5">
              <div>
                <p className="text-lg font-semibold">{pending.book.title}</p>
                <p className="text-sm text-tinta-muted">{pending.book.author}</p>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-tinta-muted">Peminjam</dt>
                <dd className="font-medium">{pending.loan.student.name} ({pending.loan.student.identifier})</dd>
                <dt className="text-tinta-muted">Tanggal pinjam</dt>
                <dd className="font-medium">{formatDate(pending.loan.borrowedAt)}</dd>
                <dt className="text-tinta-muted">Jatuh tempo</dt>
                <dd className="font-medium">{formatDate(pending.loan.dueDate)}</dd>
              </dl>

              {hasFine ? (
                <div className="rounded-2xl bg-telat-soft p-4">
                  <p className="text-sm font-semibold text-telat">Terlambat {pending.fine.daysOverdue} hari</p>
                  <p className="font-display text-3xl font-bold text-telat">{formatRupiah(pending.fine.amount)}</p>
                  <label className="mt-3 flex items-start gap-2 text-sm font-medium">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-rak" checked={finePaid} onChange={(e) => setFinePaid(e.target.checked)} />
                    Denda sudah diterima dari mahasiswa
                  </label>
                </div>
              ) : (
                <p className="rounded-2xl bg-aman-soft p-4 text-sm font-semibold text-aman">Tepat waktu, tidak ada denda.</p>
              )}

              <div className="flex gap-2">
                <button type="button" className="btn btn-primary flex-1" disabled={busy || (hasFine && !finePaid)} onClick={confirm}>
                  Konfirmasi pengembalian
                </button>
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={cancel}>Batal</button>
              </div>
              {hasFine && !finePaid && <p className="text-xs text-tinta-muted">Centang penerimaan denda untuk melanjutkan.</p>}
            </div>
          ) : (
            <p className="card p-5 text-sm text-tinta-muted">Belum ada buku yang dipindai.</p>
          )}
        </section>
      </div>
    </div>
  );
}
