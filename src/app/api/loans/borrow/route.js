import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { books, bookItems, loans, users } from '@/db/schema.js';
import { ApiError, handle, json, requireRole } from '@/lib/api.js';
import { MAX_ACTIVE_LOANS, calculateDueDate } from '@/lib/fine-calculator.js';

export const dynamic = 'force-dynamic';

// POST { studentNim, bookQrCode } -> catat peminjaman baru
export const POST = handle(async (request) => {
  await requireRole('ADMIN');
  const body = await request.json().catch(() => null);
  const studentNim = String(body?.studentNim ?? '').trim();
  const bookQrCode = String(body?.bookQrCode ?? '').trim();
  if (!studentNim || !bookQrCode) {
    throw new ApiError(400, 'QR Code mahasiswa dan QR Code buku wajib diisi.');
  }

  const result = await db.transaction(async (tx) => {
    const [student] = await tx
      .select()
      .from(users)
      .where(and(eq(users.identifier, studentNim), eq(users.role, 'STUDENT')))
      .limit(1);
    if (!student) {
      throw new ApiError(404, 'Mahasiswa tidak ditemukan. Pastikan NIM pada kartu benar.');
    }

    const [row] = await tx
      .select({ item: bookItems, title: books.title })
      .from(bookItems)
      .innerJoin(books, eq(bookItems.bookId, books.id))
      .where(eq(bookItems.qrCodeValue, bookQrCode))
      .limit(1);
    if (!row) {
      throw new ApiError(404, 'QR Code buku tidak dikenali. Cetak ulang label jika sudah diganti.');
    }
    if (row.item.status === 'BORROWED') throw new ApiError(409, `"${row.title}" sedang dipinjam.`);
    if (row.item.status === 'LOST') throw new ApiError(409, `"${row.title}" ditandai hilang.`);

    const [{ n }] = await tx
      .select({ n: sql`count(*)`.mapWith(Number) })
      .from(loans)
      .where(and(eq(loans.userId, student.id), eq(loans.status, 'ACTIVE')));
    if (n >= MAX_ACTIVE_LOANS) {
      throw new ApiError(
        409,
        `${student.name} sudah meminjam ${MAX_ACTIVE_LOANS} buku. Buku harus dikembalikan dulu.`,
      );
    }

    // Klaim eksemplar secara kondisional agar tidak terpinjam ganda.
    const claimed = await tx
      .update(bookItems)
      .set({ status: 'BORROWED' })
      .where(and(eq(bookItems.id, row.item.id), eq(bookItems.status, 'AVAILABLE')));
    if (claimed.rowsAffected !== 1) {
      throw new ApiError(409, `"${row.title}" baru saja dipinjam.`);
    }

    const borrowedAt = new Date();
    const [loan] = await tx
      .insert(loans)
      .values({
        userId: student.id,
        bookItemId: row.item.id,
        borrowedAt,
        dueDate: calculateDueDate(borrowedAt),
        status: 'ACTIVE',
      })
      .returning();

    return { loan, student, title: row.title, activeLoans: n + 1 };
  });

  return json(
    {
      loan: { id: result.loan.id, borrowedAt: result.loan.borrowedAt, dueDate: result.loan.dueDate },
      book: { title: result.title },
      student: { name: result.student.name, identifier: result.student.identifier },
      activeLoans: result.activeLoans,
    },
    { status: 201 },
  );
});
