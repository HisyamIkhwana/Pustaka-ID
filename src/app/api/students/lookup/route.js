import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { loans, users } from '@/db/schema.js';
import { ApiError, handle, json, requireRole } from '@/lib/api.js';

export const dynamic = 'force-dynamic';

// GET /api/students/lookup?nim=...  (QR kartu mahasiswa berisi NIM saja; ?token= diterima sebagai alias)
// (INCLUDE) verifikasi identitas mahasiswa dari QR kartu atau input manual NIM
export const GET = handle(async (request) => {
  await requireRole('ADMIN');
  const params = new URL(request.url).searchParams;
  const nim = (params.get('nim') ?? params.get('token'))?.trim();
  if (!nim) throw new ApiError(400, 'Sertakan QR Code atau NIM mahasiswa.');

  const [student] = await db
    .select()
    .from(users)
    .where(and(eq(users.role, 'STUDENT'), eq(users.identifier, nim)))
    .limit(1);
  if (!student) {
    throw new ApiError(404, 'NIM tidak terdaftar sebagai mahasiswa.');
  }

  const [{ n }] = await db
    .select({ n: sql`count(*)`.mapWith(Number) })
    .from(loans)
    .where(and(eq(loans.userId, student.id), eq(loans.status, 'ACTIVE')));

  return json({
    student: {
      id: student.id,
      name: student.name,
      identifier: student.identifier,
    },
    activeLoans: n,
  });
});
