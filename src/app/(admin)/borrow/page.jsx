'use client';

import { useRef, useState } from 'react';
import QrScanner from '@/components/QrScanner.jsx';
import Notice from '@/components/Notice.jsx';
import { Icon } from '@/components/icons.jsx';
import { api } from '@/lib/api-client.js';
import { formatDate } from '@/lib/format.js';
import { MAX_ACTIVE_LOANS, LOAN_DAYS } from '@/lib/fine-calculator.js';

export default function BorrowPage() {
  const [student, setStudent] = useState(null); // { name, identifier, activeLoans }
  const [lent, setLent] = useState([]); // buku yang dipinjamkan pada sesi ini
  const [notice, setNotice] = useState({ tone: 'info', text: 'Pindai QR Code kartu mahasiswa untuk memulai.' });
  const [nim, setNim] = useState('');
  const [bookCode, setBookCode] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function run(task) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
      navigator.vibrate?.(40);
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // INCLUDE: Memindai QR Code mahasiswa (atau input manual NIM)
  const identify = (params) =>
    run(async () => {
      const data = await api(`/api/students/lookup?${new URLSearchParams(params)}`);
      setStudent({ ...data.student, activeLoans: data.activeLoans });
      setLent([]);
      setNim('');
      setNotice(
        data.activeLoans >= MAX_ACTIVE_LOANS
          ? { tone: 'warning', text: `${data.student.name} sudah meminjam ${MAX_ACTIVE_LOANS} buku. Kembalikan dulu sebelum meminjam lagi.` }
          : { tone: 'success', text: `${data.student.name} terverifikasi. Sekarang pindai QR Code buku.` },
      );
    });

  // INCLUDE: Memindai QR Code buku
  const lend = (code) =>
    run(async () => {
      const data = await api('/api/loans/borrow', {
        method: 'POST',
        body: { studentNim: student.identifier, bookQrCode: code },
      });
      setStudent((s) => ({ ...s, activeLoans: data.activeLoans }));
      setLent((prev) => [{ id: data.loan.id, title: data.book.title, dueDate: data.loan.dueDate }, ...prev]);
      setBookCode('');
      setNotice({ tone: 'success', text: `"${data.book.title}" dipinjamkan.` });
    });

  function handleScan(raw) {
    const text = raw.trim();
    if (!student) {
      if (text.startsWith('BK-')) {
        setNotice({ tone: 'warning', text: 'Itu QR Code buku. Pindai kartu mahasiswa terlebih dahulu.' });
        return;
      }
      identify({ nim: text });
      return;
    }
    if (!text.startsWith('BK-')) {
      setNotice({ tone: 'warning', text: 'Itu bukan QR Code buku (kemungkinan NIM mahasiswa). Pilih "Ganti mahasiswa" untuk beralih.' });
      return;
    }
    if (student.activeLoans >= MAX_ACTIVE_LOANS) {
      setNotice({ tone: 'warning', text: `Batas ${MAX_ACTIVE_LOANS} buku aktif sudah tercapai.` });
      return;
    }
    lend(text);
  }

  function reset() {
    setStudent(null);
    setLent([]);
    setNotice({ tone: 'info', text: 'Pindai QR Code kartu mahasiswa untuk memulai.' });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight">Peminjaman buku</h1>
        <p className="mt-1 text-tinta-muted">
          Masa pinjam {LOAN_DAYS} hari, maksimal {MAX_ACTIVE_LOANS} buku aktif per mahasiswa.
        </p>
      </div>

      <div aria-live="polite">
        <Notice tone={notice.tone}>{notice.text}</Notice>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="space-y-4" aria-label="Pemindai">
          <h2 className="text-lg font-semibold">{student ? 'Pindai QR Code buku' : 'Pindai kartu mahasiswa'}</h2>
          <QrScanner onScan={handleScan} hint={student ? 'Arahkan ke label QR pada buku' : 'Arahkan ke QR kartu anggota'} />

          {!student ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (nim.trim()) identify({ nim: nim.trim() });
              }}
            >
              <label htmlFor="nim" className="sr-only">NIM mahasiswa</label>
              <input id="nim" className="field" placeholder="Atau ketik NIM mahasiswa" inputMode="numeric" value={nim} onChange={(e) => setNim(e.target.value)} />
              <button type="submit" className="btn btn-secondary shrink-0" disabled={busy || !nim.trim()}>Cari</button>
            </form>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (bookCode.trim()) handleScan(bookCode);
              }}
            >
              <label htmlFor="book-code" className="sr-only">Kode buku</label>
              <input id="book-code" className="field" placeholder="Atau tempel kode label buku (BK-…)" value={bookCode} onChange={(e) => setBookCode(e.target.value)} />
              <button type="submit" className="btn btn-secondary shrink-0" disabled={busy || !bookCode.trim()}>Pinjamkan</button>
            </form>
          )}
        </section>

        <section className="space-y-4" aria-label="Status peminjaman">
          <h2 className="text-lg font-semibold">Mahasiswa</h2>
          {student ? (
            <div className="card p-5">
              <p className="text-lg font-semibold">{student.name}</p>
              <p className="text-sm text-tinta-muted">NIM {student.identifier}</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex gap-1.5" aria-hidden="true">
                  {Array.from({ length: MAX_ACTIVE_LOANS }, (_, i) => (
                    <span key={i} className={`h-2.5 w-8 rounded-full ${i < student.activeLoans ? 'bg-rak' : 'bg-garis'}`} />
                  ))}
                </div>
                <p className="text-sm font-medium">
                  {student.activeLoans} dari {MAX_ACTIVE_LOANS} buku aktif
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={reset}>
                <Icon name="refresh" className="h-3.5 w-3.5" />
                Ganti mahasiswa
              </button>
            </div>
          ) : (
            <p className="card p-5 text-sm text-tinta-muted">Belum ada mahasiswa yang dipilih.</p>
          )}

          {lent.length > 0 && (
            <div>
              <h3 className="mb-2 font-semibold">Dipinjamkan sekarang</h3>
              <ul className="card divide-y divide-garis !p-0">
                {lent.map((l) => (
                  <li key={l.id} className="p-4">
                    <p className="font-semibold">{l.title}</p>
                    <p className="text-sm text-tinta-muted">Kembali paling lambat {formatDate(l.dueDate)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
