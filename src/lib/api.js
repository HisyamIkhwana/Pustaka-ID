import { NextResponse } from 'next/server';
import { getSession } from './auth.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const json = (data, init) => NextResponse.json(data, init);

/** Pastikan pengguna login (dan berperan `role` bila diberikan). */
export async function requireRole(role) {
  const session = await getSession();
  if (!session) throw new ApiError(401, 'Sesi berakhir. Silakan masuk kembali.');
  if (role && session.role !== role) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke fitur ini.');
  }
  return session;
}

export function parseId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new ApiError(400, 'ID tidak valid.');
  return n;
}

/** Bungkus handler agar ApiError menjadi respons JSON yang rapi. */
export function handle(fn) {
  return async (request, ctx) => {
    try {
      return await fn(request, ctx);
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error(error);
      return NextResponse.json(
        { error: 'Terjadi kesalahan pada server. Coba lagi.' },
        { status: 500 },
      );
    }
  };
}
