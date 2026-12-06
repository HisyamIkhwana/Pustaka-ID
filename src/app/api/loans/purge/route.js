import { and, eq, inArray, lt, sql } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { loans, fines } from '@/db/schema.js';
import { handle, json, requireRole } from '@/lib/api.js';
import { PURGE_AFTER_DAYS } from '@/lib/fine-calculator.js';

export const dynamic = 'force-dynamic';

const cutoffCondition = () => {
  const cutoff = new Date(Date.now() - PURGE_AFTER_DAYS * 86_400_000);
  return and(eq(loans.status, 'RETURNED'), lt(loans.returnedAt, cutoff));
};

// GET -> pratinjau: berapa transaksi yang akan dihapus
export const GET = handle(async () => {
  await requireRole('ADMIN');
  const [{ n }] = await db
    .select({ n: sql`count(*)`.mapWith(Number) })
    .from(loans)
    .where(cutoffCondition());
  return json({ count: n, olderThanDays: PURGE_AFTER_DAYS });
});

// DELETE -> hapus transaksi RETURNED yang berumur > 365 hari
export const DELETE = handle(async () => {
  await requireRole('ADMIN');
  const deleted = await db.transaction(async (tx) => {
    const oldLoanIds = tx.select({ id: loans.id }).from(loans).where(cutoffCondition());
    await tx.delete(fines).where(inArray(fines.loanId, oldLoanIds));
    const res = await tx.delete(loans).where(cutoffCondition());
    return res.rowsAffected;
  });
  return json({ deleted, olderThanDays: PURGE_AFTER_DAYS });
});
