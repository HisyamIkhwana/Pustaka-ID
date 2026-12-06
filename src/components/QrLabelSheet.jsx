'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons.jsx';

const STATUS = {
  AVAILABLE: { text: 'Tersedia', cls: 'bg-aman-soft text-aman' },
  BORROWED: { text: 'Dipinjam', cls: 'bg-waspada-soft text-waspada' },
  LOST: { text: 'Hilang', cls: 'bg-telat-soft text-telat' },
};

const shortCode = (v) => v.slice(0, 11);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

/** Daftar QR Code eksemplar + lembar cetak label (via window.print). */
export default function QrLabelSheet({ book, items, onRegenerate, regeneratingId }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tinta-muted">
          {items.length} eksemplar. Tempel label pada sampul agar bisa dipindai saat pinjam dan kembali.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          <Icon name="printer" className="h-4 w-4" />
          Cetak semua label
        </button>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item, i) => {
          const st = STATUS[item.status] ?? STATUS.AVAILABLE;
          return (
            <li key={item.id} className="flex gap-3 rounded-2xl border border-garis p-4">
              <img src={item.qrDataUrl} alt={`QR Code eksemplar ${i + 1}`} width={112} height={112} className="h-28 w-28 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-sm font-semibold">Eksemplar {i + 1}</p>
                <p className="text-xs text-tinta-muted">{shortCode(item.qrCodeValue)}</p>
                <span className={`badge mt-1.5 w-fit ${st.cls}`}>{st.text}</span>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <a href={item.qrDataUrl} download={`qr-${slug(book.title)}-${i + 1}.png`} className="btn btn-secondary btn-sm">
                    Unduh
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={regeneratingId === item.id}
                    onClick={() => onRegenerate(item)}
                  >
                    <Icon name="refresh" className="h-3.5 w-3.5" />
                    {regeneratingId === item.id ? 'Membuat…' : 'Buat ulang'}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Lembar cetak: hanya tampil saat print, dirender di luar shell/modal yang disembunyikan. */}
      {mounted &&
        createPortal(
          <div className="hidden print:grid print:grid-cols-3 print:gap-3">
            {items.map((item, i) => (
              <div key={item.id} className="flex break-inside-avoid flex-col items-center rounded border border-black p-2 text-center">
                <img src={item.qrDataUrl} alt="" width={150} height={150} className="h-[150px] w-[150px]" />
                <p className="mt-1 text-[11px] font-bold leading-tight">{book.title}</p>
                <p className="text-[10px]">
                  Eks. {i + 1} - {shortCode(item.qrCodeValue)}
                </p>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
