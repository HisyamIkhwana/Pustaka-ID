import { NextResponse } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/jwt.js';

// Proteksi rute berdasarkan role. Route API melakukan pengecekan sendiri.
const ADMIN_PATHS = ['/dashboard', '/books', '/borrow', '/return', '/maintenance'];
const STUDENT_PATHS = ['/my-loans', '/history'];

const matches = (pathname, list) =>
  list.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const home = session?.role === 'ADMIN' ? '/dashboard' : '/my-loans';
  const go = (path) => NextResponse.redirect(new URL(path, request.url));

  if (pathname === '/login') return session ? go(home) : NextResponse.next();

  if (matches(pathname, ADMIN_PATHS)) {
    if (!session) return go('/login');
    if (session.role !== 'ADMIN') return go(home);
  }
  if (matches(pathname, STUDENT_PATHS)) {
    if (!session) return go('/login');
    if (session.role !== 'STUDENT') return go(home);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/login',
    '/dashboard/:path*',
    '/books/:path*',
    '/borrow/:path*',
    '/return/:path*',
    '/maintenance/:path*',
    '/my-loans/:path*',
    '/history/:path*',
  ],
};
