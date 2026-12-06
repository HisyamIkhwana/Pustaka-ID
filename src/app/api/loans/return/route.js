import { and, eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { books, bookItems, loans, fines, users } from '@/db/schema.js';
import { ApiError, handle, json, requireRole } from '@/lib/api.js';
import { calculateFine } from '@/lib/fine-calculator.js';

export const dynamic = 'force-dynamic';

// POST { bookQrCode, finePaid? } -> selesaikan pengembalian
export const POST = handle(async (request) => {
  await requireRole('ADMIN');
  const body = await request.json().catch(() => null);
  const bookQrCode = String(body?.bookQrCode ?? '').trim();
  const finePaid = body?.finePaid !== false; // default: denda diterima di meja
  if (!bookQrCode) throw new ApiError(400, 'QR Code buku wajib diisi.');

  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ itemId: bookItems.id, itemStatus: bookItems.status, title: books.title })
      .from(bookItems)
      .innerJoin(books, eq(bookItems.bookId, books.id))
      .where(eq(bookItems.qrCodeValue, bookQrCode))
      .limit(1);
    if (!row) throw new ApiError(404, 'QR Code buku tidak dikenali.');
    if (row.itemStatus !== 'BORROWED') {
      throw new ApiError(409, `"${row.title}" tidak tercatat sedang dipinjam.`);
    }

    const [loan] = await tx
      .select({ id: loans.id, dueDate: loans.dueDate, studentName: users.name })
      .from(loans)
      .innerJoin(users, eq(loans.userId, users.id))
      .where(and(eq(loans.bookItemId, row.itemId), eq(loans.status, 'ACTIVE')))
      .limit(1);
    if (!loan) throw new ApiError(409, 'Tidak ada transaksi aktif untuk buku ini.');

    const now = new Date();
    const fine = calculateFine(loan.dueDate, now);

    const closed = await tx
      .update(loans)
      .set({ status: 'RETURNED', returnedAt: now })
      .where(and(eq(loans.id, loan.id), eq(loans.status, 'ACTIVE')));
    if (closed.rowsAffected !== 1) throw new ApiError(409, 'Transaksi ini sudah selesai.');

    await tx.update(bookItems).set({ status: 'AVAILABLE' }).where(eq(bookItems.id, row.itemId));

    let fineRecord = null;
    if (fine.amount > 0) {
      [fineRecord] = await tx
        .insert(fines)
        .values({
          loanId: loan.id,
          daysOverdue: fine.daysOverdue,
          amount: fine.amount,
          isPaid: finePaid,
          paidAt: finePaid ? now : null,
        })
        .returning();
    }

    return { title: row.title, studentName: loan.studentName, returnedAt: now, fineRecord };
  });

  return json({
    returned: true,
    book: { title: result.title },
    student: { name: result.studentName },
    returnedAt: result.returnedAt,
    fine: result.fineRecord
      ? {
          daysOverdue: result.fineRecord.daysOverdue,
          amount: result.fineRecord.amount,
          isPaid: result.fineRecord.isPaid,
        }
      : null,
  });
});
