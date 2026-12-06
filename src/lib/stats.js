import { and, desc, eq, lt, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { books, bookItems, loans, users } from '../db/schema.js';

const count = () => sql`count(*)`.mapWith(Number);

/** Data ringkasan dashboard pustakawan (dipanggil dari Server Component). */
export async function getDashboardStats() {
  const now = new Date();
  const overdueCond = and(eq(loans.status, 'ACTIVE'), lt(loans.dueDate, now));

  const loanRows = () =>
    db
      .select({
        loanId: loans.id,
        title: books.title,
        studentName: users.name,
        identifier: users.identifier,
        borrowedAt: loans.borrowedAt,
        dueDate: loans.dueDate,
        returnedAt: loans.returnedAt,
        status: loans.status,
      })
      .from(loans)
      .innerJoin(bookItems, eq(loans.bookItemId, bookItems.id))
      .innerJoin(books, eq(bookItems.bookId, books.id))
      .innerJoin(users, eq(loans.userId, users.id));

  const [[titles], [items], [active], [overdue], overdueList, recent] = await Promise.all([
    db.select({ n: count() }).from(books),
    db
      .select({
        total: count(),
        available: sql`coalesce(sum(case when ${bookItems.status} = 'AVAILABLE' then 1 else 0 end), 0)`.mapWith(Number),
        borrowed: sql`coalesce(sum(case when ${bookItems.status} = 'BORROWED' then 1 else 0 end), 0)`.mapWith(Number),
      })
      .from(bookItems),
    db.select({ n: count() }).from(loans).where(eq(loans.status, 'ACTIVE')),
    db.select({ n: count() }).from(loans).where(overdueCond),
    loanRows().where(overdueCond).orderBy(loans.dueDate).limit(8),
    loanRows().orderBy(desc(loans.id)).limit(6),
  ]);

  return {
    titles: titles.n,
    items,
    activeLoans: active.n,
    overdueLoans: overdue.n,
    overdueList,
    recent,
  };
}
