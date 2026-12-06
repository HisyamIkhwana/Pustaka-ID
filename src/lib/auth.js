import { cookies } from 'next/headers';
import { SESSION_COOKIE, SESSION_SECONDS, verifySessionToken } from './jwt.js';

export { SESSION_COOKIE, signSession } from './jwt.js';

export function sessionCookieOptions() {
  return {
    httpOnly: true, // tidak bisa dibaca JavaScript browser
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_SECONDS,
  };
}

/** Membaca sesi dari cookie HTTP-only. Mengembalikan null jika tidak valid. */
export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}
