import { and, eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { books, bookItems, loans, users } from '@/db/schema.js';
import { ApiError, handle, json, requireRole } from '@/lib/api.js';
import { calculateFine } from '@/lib/fine-calculator.js';

export const dynamic = 'force-dynamic';

// GET -> (INCLUDE) identifikasi transaksi aktif dari QR buku + estimasi denda
export const GET = handle(async (_request, { params }) => {
  await requireRole('ADMIN');
  const code = String((await params).bookQrCode ?? '').trim();

  const [row] = await db
    .select({
      itemId: bookItems.id,
      itemStatus: bookItems.status,
      title: books.title,
      author: books.author,
    })
    .from(bookItems)
    .innerJoin(books, eq(bookItems.bookId, books.id))
    .where(eq(bookItems.qrCodeValue, code))
    .limit(1);
  if (!row) throw new ApiError(404, 'QR Code buku tidak dikenali.');
  if (row.itemStatus !== 'BORROWED') {
    throw new ApiError(409, `"${row.title}" tidak tercatat sedang dipinjam.`);
  }

  const [loan] = await db
    .select({
      id: loans.id,
      borrowedAt: loans.borrowedAt,
      dueDate: loans.dueDate,
      studentName: users.name,
      studentIdentifier: users.identifier,
    })
    .from(loans)
    .innerJoin(users, eq(loans.userId, users.id))
    .where(and(eq(loans.bookItemId, row.itemId), eq(loans.status, 'ACTIVE')))
    .limit(1);
  if (!loan) throw new ApiError(409, 'Tidak ada transaksi aktif untuk buku ini.');

  // (INCLUDE) hitung denda keterlambatan
  const fine = calculateFine(loan.dueDate, new Date());

  return json({
    bookQrCode: code,
    book: { title: row.title, author: row.author },
    loan: {
      id: loan.id,
      borrowedAt: loan.borrowedAt,
      dueDate: loan.dueDate,
      student: { name: loan.studentName, identifier: loan.studentIdentifier },
    },
    fine,
  });
});
