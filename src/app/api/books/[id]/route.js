import { eq, inArray } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { books, bookItems, loans, fines } from '@/db/schema.js';
import { ApiError, handle, json, parseId, requireRole } from '@/lib/api.js';
import { parseBookInput } from '@/lib/book-input.js';
import { attachQr, newBookItemCode } from '@/lib/qr-generator.js';

export const dynamic = 'force-dynamic';

// GET -> detail buku + seluruh eksemplar beserta gambar QR-nya
export const GET = handle(async (_request, { params }) => {
  await requireRole('ADMIN');
  const id = parseId((await params).id);
  const [book] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  if (!book) throw new ApiError(404, 'Buku tidak ditemukan.');
  const items = await db.select().from(bookItems).where(eq(bookItems.bookId, id)).orderBy(bookItems.id);
  return json({ book, items: await attachQr(items) });
});

// PUT -> ubah data buku dan/atau jumlah eksemplar
export const PUT = handle(async (request, { params }) => {
  await requireRole('ADMIN');
  const id = parseId((await params).id);
  const { copies, ...bookData } = parseBookInput(await request.json().catch(() => null));

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(books).where(eq(books.id, id)).limit(1);
    if (!existing) throw new ApiError(404, 'Buku tidak ditemukan.');

    const items = await tx.select().from(bookItems).where(eq(bookItems.bookId, id));
    const diff = copies - items.length;
    let added = [];

    if (diff > 0) {
      added = await tx
        .insert(bookItems)
        .values(
          Array.from({ length: diff }, () => ({
            bookId: id,
            qrCodeValue: newBookItemCode(),
            status: 'AVAILABLE',
          })),
        )
        .returning();
    }

    if (diff < 0) {
      // Hanya eksemplar tersedia & belum punya riwayat pinjam yang boleh dikurangi.
      const itemIds = items.map((i) => i.id);
      const withHistory = await tx
        .selectDistinct({ id: loans.bookItemId })
        .from(loans)
        .where(inArray(loans.bookItemId, itemIds));
      const historyIds = new Set(withHistory.map((r) => r.id));
      const removable = items
        .filter((i) => i.status === 'AVAILABLE' && !historyIds.has(i.id))
        .sort((a, b) => b.id - a.id);
      const need = -diff;
      if (removable.length < need) {
        throw new ApiError(
          409,
          `Hanya ${removable.length} eksemplar yang bisa dikurangi (berstatus tersedia dan belum punya riwayat peminjaman).`,
        );
      }
      await tx.delete(bookItems).where(inArray(bookItems.id, removable.slice(0, need).map((i) => i.id)));
    }

    const [book] = await tx.update(books).set(bookData).where(eq(books.id, id)).returning();
    return { book, added };
  });

  return json({ book: result.book, addedItems: await attachQr(result.added) });
});

// DELETE -> hapus buku, ditolak jika masih ada eksemplar BORROWED
export const DELETE = handle(async (_request, { params }) => {
  await requireRole('ADMIN');
  const id = parseId((await params).id);

  await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(books).where(eq(books.id, id)).limit(1);
    if (!existing) throw new ApiError(404, 'Buku tidak ditemukan.');

    const items = await tx.select().from(bookItems).where(eq(bookItems.bookId, id));
    const borrowed = items.filter((i) => i.status === 'BORROWED').length;
    if (borrowed > 0) {
      throw new ApiError(
        409,
        `Buku tidak dapat dihapus: ${borrowed} eksemplar masih dipinjam.`,
      );
    }

    const itemIds = items.map((i) => i.id);
    if (itemIds.length > 0) {
      // Riwayat transaksi buku ini ikut dihapus agar relasi tetap konsisten.
      const loanIds = tx.select({ id: loans.id }).from(loans).where(inArray(loans.bookItemId, itemIds));
      await tx.delete(fines).where(inArray(fines.loanId, loanIds));
      await tx.delete(loans).where(inArray(loans.bookItemId, itemIds));
      await tx.delete(bookItems).where(eq(bookItems.bookId, id));
    }
    await tx.delete(books).where(eq(books.id, id));
  });

  return json({ ok: true });
});
