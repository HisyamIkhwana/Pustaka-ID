import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema.js';

// Tanpa env, pakai SQLite file lokal supaya `npm run dev` langsung jalan.
const url = process.env.TURSO_DATABASE_URL || 'file:local.db';

// Pakai ulang koneksi saat hot-reload di mode development.
const globalForDb = globalThis;
const client =
  globalForDb.__pustakaLibsql ??
  createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__pustakaLibsql = client;
}

export const db = drizzle(client, { schema });
export { schema };
