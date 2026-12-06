import { ApiError } from './api.js';

const text = (value, max) => {
  const s = String(value ?? '').trim();
  return s ? s.slice(0, max) : null;
};

/** Validasi body formulir buku (tambah & edit). */
export function parseBookInput(body) {
  const title = text(body?.title, 200);
  const author = text(body?.author, 150);
  if (!title) throw new ApiError(400, 'Judul buku wajib diisi.');
  if (!author) throw new ApiError(400, 'Penulis wajib diisi.');

  let year = null;
  if (body?.year !== '' && body?.year != null) {
    year = Number(body.year);
    if (!Number.isInteger(year) || year < 1000 || year > new Date().getFullYear() + 1) {
      throw new ApiError(400, 'Tahun terbit tidak valid.');
    }
  }

  const copies = Number(body?.copies);
  if (!Number.isInteger(copies) || copies < 1 || copies > 100) {
    throw new ApiError(400, 'Jumlah eksemplar harus antara 1 dan 100.');
  }

  return {
    title,
    author,
    publisher: text(body?.publisher, 150),
    year,
    isbn: text(body?.isbn, 20),
    category: text(body?.category, 80),
    copies,
  };
}
