// Mengisi database dengan akun & data contoh.
//   npm run db:push        (buat tabel)
//   npm run db:seed        (akun + buku contoh)
//   npm run db:seed:demo   (ditambah 2 peminjaman contoh)
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../src/db/index.js';
import { users, books, bookItems, loans } from '../src/db/schema.js';
import { newBookItemCode, newStudentToken } from '../src/lib/qr-generator.js';
import { calculateDueDate } from '../src/lib/fine-calculator.js';

const withDemo = process.argv.includes('--demo');
const DAY = 86_400_000;

const accounts = [
  { identifier: 'admin', name: 'Pustakawan Utama', role: 'ADMIN', password: 'admin123' },
  { identifier: '241351001', name: 'Rina Maharani', role: 'STUDENT', password: 'mahasiswa123' },
  { identifier: '241351002', name: 'Bagas Pratama', role: 'STUDENT', password: 'mahasiswa123' },
  { identifier: '241351003', name: 'Sekar Ayu Lestari', role: 'STUDENT', password: 'mahasiswa123' },
];

// Data contoh (bukan data katalog resmi).
const sampleBooks = [
  { title: 'Laskar Pelangi', author: 'Andrea Hirata', publisher: 'Bentang Pustaka', year: 2005, category: 'Novel', copies: 3 },
  { title: 'Bumi Manusia', author: 'Pramoedya Ananta Toer', publisher: 'Hasta Mitra', year: 1980, category: 'Novel', copies: 2 },
  { title: 'Algoritma dan Pemrograman', author: 'Rinaldi Munir', publisher: 'Informatika', year: 2016, category: 'Informatika', copies: 4 },
  { title: 'Basis Data', author: 'Fathansyah', publisher: 'Informatika', year: 2018, category: 'Informatika', copies: 3 },
  { title: 'Pengantar Statistika', author: 'Sudjana', publisher: 'Tarsito', year: 2005, category: 'Matematika', copies: 2 },
  { title: 'Sejarah Indonesia Modern', author: 'M.C. Ricklefs', publisher: 'Serambi', year: 2008, category: 'Sejarah', copies: 2 },
];

async function main() {
  for (const acc of accounts) {
    const [exists] = await db.select().from(users).where(eq(users.identifier, acc.identifier)).limit(1);
    if (exists) continue;
    await db.insert(users).values({
      identifier: acc.identifier,
      name: acc.name,
      role: acc.role,
      passwordHash: await bcrypt.hash(acc.password, 10),
      qrToken: newStudentToken(),
    });
  }

  const existingBooks = await db.select().from(books).limit(1);
  if (existingBooks.length === 0) {
    for (const { copies, ...data } of sampleBooks) {
      const [book] = await db.insert(books).values(data).returning();
      await db.insert(bookItems).values(
        Array.from({ length: copies }, () => ({ bookId: book.id, qrCodeValue: newBookItemCode(), status: 'AVAILABLE' })),
      );
    }
  }

  if (withDemo) {
    const [rina] = await db.select().from(users).where(eq(users.identifier, '241351001')).limit(1);
    const items = await db.select().from(bookItems).where(eq(bookItems.status, 'AVAILABLE')).limit(2);
    const offsets = [10, 5]; // hari lalu: 10 -> terlambat 3 hari, 5 -> jatuh tempo 2 hari lagi
    for (const [i, item] of items.entries()) {
      const borrowedAt = new Date(Date.now() - offsets[i] * DAY);
      await db.insert(loans).values({
        userId: rina.id,
        bookItemId: item.id,
        borrowedAt,
        dueDate: calculateDueDate(borrowedAt),
        status: 'ACTIVE',
      });
      await db.update(bookItems).set({ status: 'BORROWED' }).where(eq(bookItems.id, item.id));
    }
  }

  console.log('\nSeed selesai. Akun untuk masuk:');
  for (const a of accounts) console.log(`  ${a.role.padEnd(8)} ${a.identifier.padEnd(8)} / ${a.password}`);
  console.log('');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
