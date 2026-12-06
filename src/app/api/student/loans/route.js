import { desc, eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { books, bookItems, loans, fines, users } from '@/db/schema.js';
import { ApiError, handle, json, requireRole } from '@/lib/api.js';
import { getLoanStatus } from '@/lib/fine-calculator.js';
import { generateQrDataUrl } from '@/lib/qr-generator.js';

export const dynamic = 'force-dynamic';

// GET -> pinjaman aktif (dengan sisa waktu), riwayat, dan kartu anggota digital
export const GET = handle(async () => {
  const session = await requireRole('STUDENT');

  const [me] = await db.select().from(users).where(eq(users.id, session.id)).limit(1);
  if (!me) throw new ApiError(401, 'Akun tidak ditemukan. Silakan masuk kembali.');

  const rows = await db
    .select({
      loanId: loans.id,
      title: books.title,
      author: books.author,
      borrowedAt: loans.borrowedAt,
      dueDate: loans.dueDate,
      returnedAt: loans.returnedAt,
      loanStatus: loans.status,
      fineAmount: fines.amount,
      fineDays: fines.daysOverdue,
      finePaid: fines.isPaid,
    })
    .from(loans)
    .innerJoin(bookItems, eq(loans.bookItemId, bookItems.id))
    .innerJoin(books, eq(bookItems.bookId, books.id))
    .leftJoin(fines, eq(fines.loanId, loans.id))
    .where(eq(loans.userId, me.id))
    .orderBy(desc(loans.id));

  const now = new Date();
  const active = rows
    .filter((r) => r.loanStatus === 'ACTIVE')
    .map((r) => ({
      loanId: r.loanId,
      title: r.title,
      author: r.author,
      borrowedAt: r.borrowedAt,
      dueDate: r.dueDate,
      state: getLoanStatus(r.dueDate, now),
    }))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  return json({
    card: {
      name: me.name,
      identifier: me.identifier,
      qrDataUrl: await generateQrDataUrl(me.identifier),
    },
    active,
    history: rows,
  });
});
