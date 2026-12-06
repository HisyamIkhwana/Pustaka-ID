'use client';

import { useState } from 'react';
import Modal from './Modal.jsx';
import Notice from './Notice.jsx';
import { api } from '@/lib/api-client.js';

/** Formulir tambah/ubah buku. `book` kosong = mode tambah. */
export default function BookFormModal({ book, onClose, onSaved }) {
  const editing = Boolean(book);
  const [form, setForm] = useState({
    title: book?.title ?? '',
    author: book?.author ?? '',
    publisher: book?.publisher ?? '',
    year: book?.year ?? '',
    isbn: book?.isbn ?? '',
    category: book?.category ?? '',
    copies: book?.totalItems ?? 1,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const data = editing
        ? await api(`/api/books/${book.id}`, { method: 'PUT', body: form })
        : await api('/api/books', { method: 'POST', body: form });
      onSaved(data, editing);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal
      title={editing ? 'Ubah data buku' : 'Tambah buku'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="book-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan dan buat QR Code'}
          </button>
        </>
      }
    >
      <form id="book-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="f-title" className="mb-2 block text-sm font-medium">Judul</label>
          <input id="f-title" className="field" value={form.title} onChange={set('title')} required />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-author" className="mb-2 block text-sm font-medium">Penulis</label>
          <input id="f-author" className="field" value={form.author} onChange={set('author')} required />
        </div>
        <div>
          <label htmlFor="f-publisher" className="mb-2 block text-sm font-medium">Penerbit</label>
          <input id="f-publisher" className="field" value={form.publisher} onChange={set('publisher')} />
        </div>
        <div>
          <label htmlFor="f-year" className="mb-2 block text-sm font-medium">Tahun terbit</label>
          <input id="f-year" className="field" type="number" inputMode="numeric" value={form.year} onChange={set('year')} />
        </div>
        <div>
          <label htmlFor="f-isbn" className="mb-2 block text-sm font-medium">ISBN</label>
          <input id="f-isbn" className="field" value={form.isbn} onChange={set('isbn')} />
        </div>
        <div>
          <label htmlFor="f-category" className="mb-2 block text-sm font-medium">Kategori</label>
          <input id="f-category" className="field" value={form.category} onChange={set('category')} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-copies" className="mb-2 block text-sm font-medium">Jumlah eksemplar</label>
          <input id="f-copies" className="field sm:max-w-[10rem]" type="number" min="1" max="100" inputMode="numeric" value={form.copies} onChange={set('copies')} required />
          <p className="mt-1.5 text-xs text-tinta-muted">
            {editing
              ? 'Menambah jumlah membuat QR Code baru. Mengurangi hanya bisa untuk eksemplar tersedia yang belum punya riwayat pinjam.'
              : 'Setiap eksemplar mendapat QR Code sendiri.'}
          </p>
        </div>
        {error && <Notice tone="error" className="sm:col-span-2">{error}</Notice>}
      </form>
    </Modal>
  );
}
