import { desc, eq, like, or, sql } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { books, bookItems } from '@/db/schema.js';
import { handle, json, requireRole } from '@/lib/api.js';
import { parseBookInput } from '@/lib/book-input.js';
import { attachQr, newBookItemCode } from '@/lib/qr-generator.js';

export const dynamic = 'force-dynamic';

// GET /api/books?q=kata  -> daftar katalog + ringkasan eksemplar
export const GET = handle(async (request) => {
  await requireRole('ADMIN');
  const q = new URL(request.url).searchParams.get('q')?.trim();
  const pattern = q ? `%${q}%` : null;

  const rows = await db
    .select({
      id: books.id,
      isbn: books.isbn,
      title: books.title,
      author: books.author,
      publisher: books.publisher,
      year: books.year,
      category: books.category,
      createdAt: books.createdAt,
      totalItems: sql`count(${bookItems.id})`.mapWith(Number),
      available: sql`coalesce(sum(case when ${bookItems.status} = 'AVAILABLE' then 1 else 0 end), 0)`.mapWith(Number),
      borrowed: sql`coalesce(sum(case when ${bookItems.status} = 'BORROWED' then 1 else 0 end), 0)`.mapWith(Number),
    })
    .from(books)
    .leftJoin(bookItems, eq(bookItems.bookId, books.id))
    .where(
      pattern
        ? or(
            like(books.title, pattern),
            like(books.author, pattern),
            like(books.isbn, pattern),
            like(books.category, pattern),
          )
        : undefined,
    )
    .groupBy(books.id)
    .orderBy(desc(books.id));

  return json({ books: rows });
});

// POST /api/books -> tambah buku (INCLUDE: membuat QR Code tiap eksemplar)
export const POST = handle(async (request) => {
  await requireRole('ADMIN');
  const { copies, ...bookData } = parseBookInput(await request.json().catch(() => null));

  const created = await db.transaction(async (tx) => {
    const [book] = await tx.insert(books).values(bookData).returning();
    const items = await tx
      .insert(bookItems)
      .values(
        Array.from({ length: copies }, () => ({
          bookId: book.id,
          qrCodeValue: newBookItemCode(),
          status: 'AVAILABLE',
        })),
      )
      .returning();
    return { book, items };
  });

  return json({ book: created.book, items: await attachQr(created.items) }, { status: 201 });
});
