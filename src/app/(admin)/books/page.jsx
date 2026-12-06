'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client.js';
import Modal from '@/components/Modal.jsx';
import Notice from '@/components/Notice.jsx';
import QrLabelSheet from '@/components/QrLabelSheet.jsx';
import BookFormModal from '@/components/BookFormModal.jsx';
import { Icon } from '@/components/icons.jsx';

export default function BooksPage() {
  const [books, setBooks] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const [formFor, setFormFor] = useState(null); // null | 'new' | book
  const [qrFor, setQrFor] = useState(null); // { book, items }
  const [regeneratingId, setRegeneratingId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api(`/api/books?q=${encodeURIComponent(q)}`);
      setBooks(data.books);
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function openQr(book) {
    try {
      const data = await api(`/api/books/${book.id}`);
      setQrFor({ book: data.book, items: data.items });
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
    }
  }

  async function onSaved(data, editing) {
    setFormFor(null);
    await load();
    if (editing) {
      setNotice({ tone: 'success', text: 'Data buku diperbarui.' });
      if (data.addedItems?.length) await openQr(data.book);
    } else {
      setNotice({ tone: 'success', text: `"${data.book.title}" ditambahkan. Label QR Code siap dicetak.` });
      setQrFor({ book: data.book, items: data.items });
    }
  }

  async function regenerate(item) {
    if (!window.confirm('Buat ulang QR Code eksemplar ini? Label lama tidak akan bisa dipindai lagi.')) return;
    setRegeneratingId(item.id);
    try {
      const data = await api(`/api/books/${qrFor.book.id}/regenerate-qr`, { method: 'POST', body: { itemId: item.id } });
      setQrFor((cur) => ({
        ...cur,
        items: cur.items.map((it) => data.items.find((n) => n.id === it.id) ?? it),
      }));
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
    } finally {
      setRegeneratingId(null);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await api(`/api/books/${toDelete.id}`, { method: 'DELETE' });
      setNotice({ tone: 'success', text: `"${toDelete.title}" dihapus dari katalog.` });
      setToDelete(null);
      await load();
    } catch (e) {
      setDeleteError(e.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight">Katalog buku</h1>
          <p className="mt-1 text-tinta-muted">Kelola judul, eksemplar, dan label QR Code.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setFormFor('new')}>
          <Icon name="plus" className="h-4 w-4" />
          Tambah buku
        </button>
      </div>

      <div>
        <label htmlFor="search" className="sr-only">Cari buku</label>
        <input
          id="search"
          type="search"
          className="field sm:max-w-md"
          placeholder="Cari judul, penulis, ISBN, atau kategori"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      {loading ? (
        <p className="text-tinta-muted">Memuat katalog…</p>
      ) : books.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-semibold">{q ? 'Tidak ada buku yang cocok.' : 'Katalog masih kosong.'}</p>
          <p className="mt-1 text-sm text-tinta-muted">
            {q ? 'Coba kata kunci lain.' : 'Tambahkan buku pertama untuk membuat QR Code eksemplarnya.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {books.map((b) => (
            <li key={b.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold">{b.title}</h2>
                <p className="text-sm text-tinta-muted">{b.author}</p>
                <p className="text-sm text-tinta-muted">
                  {[b.publisher, b.year].filter(Boolean).join(', ')}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-tinta-muted">
                  {b.category && <span className="badge bg-label-soft text-tinta">{b.category}</span>}
                  {b.isbn && <span>ISBN {b.isbn}</span>}
                </div>
              </div>
              <div className="sm:w-40 sm:text-right">
                <p className="text-sm font-semibold">{b.available} dari {b.totalItems} tersedia</p>
                {b.borrowed > 0 && <p className="text-xs text-tinta-muted">{b.borrowed} sedang dipinjam</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openQr(b)}>
                  <Icon name="qr" className="h-3.5 w-3.5" />
                  QR Code
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFormFor(b)}>
                  <Icon name="pencil" className="h-3.5 w-3.5" />
                  Ubah
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm text-telat"
                  onClick={() => {
                    setDeleteError('');
                    setToDelete(b);
                  }}
                >
                  <Icon name="trash" className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {formFor && (
        <BookFormModal book={formFor === 'new' ? null : formFor} onClose={() => setFormFor(null)} onSaved={onSaved} />
      )}

      {qrFor && (
        <Modal title={`QR Code: ${qrFor.book.title}`} wide onClose={() => setQrFor(null)}>
          <QrLabelSheet book={qrFor.book} items={qrFor.items} onRegenerate={regenerate} regeneratingId={regeneratingId} />
        </Modal>
      )}

      {toDelete && (
        <Modal
          title="Hapus buku?"
          onClose={() => setToDelete(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setToDelete(null)}>Batal</button>
              <button type="button" className="btn btn-danger" disabled={deleting} onClick={confirmDelete}>
                {deleting ? 'Menghapus…' : 'Hapus buku'}
              </button>
            </>
          }
        >
          <p>
            <strong>{toDelete.title}</strong> beserta {toDelete.totalItems} eksemplar dan riwayat peminjamannya akan dihapus permanen.
          </p>
          <p className="mt-2 text-sm text-tinta-muted">Buku yang masih dipinjam tidak dapat dihapus.</p>
          {deleteError && <Notice tone="error" className="mt-4">{deleteError}</Notice>}
        </Modal>
      )}
    </div>
  );
}
