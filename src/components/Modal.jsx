'use client';

import { useEffect } from 'react';
import { Icon } from './icons.jsx';

/** Bottom sheet di ponsel, dialog di layar lebar. Sudut atas/dialog 28px. */
export default function Modal({ title, onClose, children, footer, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/40 sm:items-center sm:p-4 print:hidden"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[92vh] w-full flex-col rounded-t-feature bg-white shadow-floating sm:rounded-feature ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-garis sm:hidden" aria-hidden="true" />
        <header className="flex items-center justify-between gap-3 px-6 pb-2 pt-4">
          <h2 className="text-[20px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="btn btn-secondary btn-icon !p-0">
            <Icon name="x" />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">{footer}</footer>}
      </div>
    </div>
  );
}
