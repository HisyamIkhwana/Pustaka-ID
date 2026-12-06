import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // NIM (mahasiswa) atau NIP/username (admin)
  identifier: text('identifier').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['ADMIN', 'STUDENT'] }).notNull(),
  // Isi QR Code kartu anggota digital
  qrToken: text('qr_token').notNull().unique(),
});

export const books = sqliteTable('books', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  isbn: text('isbn'),
  title: text('title').notNull(),
  author: text('author').notNull(),
  publisher: text('publisher'),
  year: integer('year'),
  category: text('category'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const bookItems = sqliteTable(
  'book_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bookId: integer('book_id')
      .notNull()
      .references(() => books.id),
    // Isi QR Code label pada fisik eksemplar
    qrCodeValue: text('qr_code_value').notNull().unique(),
    status: text('status', { enum: ['AVAILABLE', 'BORROWED', 'LOST'] })
      .notNull()
      .default('AVAILABLE'),
  },
  (t) => [index('book_items_book_idx').on(t.bookId)],
);

export const loans = sqliteTable(
  'loans',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id),
    bookItemId: integer('book_item_id')
      .notNull()
      .references(() => bookItems.id),
    borrowedAt: integer('borrowed_at', { mode: 'timestamp_ms' }).notNull(),
    dueDate: integer('due_date', { mode: 'timestamp_ms' }).notNull(),
    returnedAt: integer('returned_at', { mode: 'timestamp_ms' }),
    status: text('status', { enum: ['ACTIVE', 'RETURNED'] })
      .notNull()
      .default('ACTIVE'),
  },
  (t) => [
    index('loans_user_idx').on(t.userId),
    index('loans_item_idx').on(t.bookItemId),
    index('loans_status_idx').on(t.status),
  ],
);

export const fines = sqliteTable('fines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  loanId: integer('loan_id')
    .notNull()
    .references(() => loans.id),
  daysOverdue: integer('days_overdue').notNull(),
  amount: integer('amount').notNull(),
  isPaid: integer('is_paid', { mode: 'boolean' }).notNull().default(false),
  paidAt: integer('paid_at', { mode: 'timestamp_ms' }),
});
