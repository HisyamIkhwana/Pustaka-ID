import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db } from '@/db/index.js';
import { users } from '@/db/schema.js';
import { SESSION_COOKIE, signSession, sessionCookieOptions } from '@/lib/auth.js';
import { ApiError, handle } from '@/lib/api.js';

export const dynamic = 'force-dynamic';

// Dipakai agar waktu respons sama baik akun ada maupun tidak.
const DUMMY_HASH = bcrypt.hashSync('tidak-dipakai', 10);

export const POST = handle(async (request) => {
  const body = await request.json().catch(() => null);
  const identifier = String(body?.identifier ?? '').trim();
  const password = String(body?.password ?? '');
  const role = body?.role;

  if (!identifier || !password) {
    throw new ApiError(400, 'Isi NIM/NIP dan kata sandi.');
  }

  const [user] = await db.select().from(users).where(eq(users.identifier, identifier)).limit(1);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !ok || (role && user.role !== role)) {
    throw new ApiError(401, 'NIM/NIP atau kata sandi salah.');
  }

  const token = await signSession(user);
  const res = NextResponse.json({
    user: { name: user.name, role: user.role },
    redirectTo: user.role === 'ADMIN' ? '/dashboard' : '/my-loans',
  });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
});
