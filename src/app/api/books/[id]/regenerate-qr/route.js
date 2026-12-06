import { and, eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { bookItems } from '@/db/schema.js';
import { ApiError, handle, json, parseId, requireRole } from '@/lib/api.js';
import { attachQr, newBookItemCode } from '@/lib/qr-generator.js';

export const dynamic = 'force-dynamic';

// POST -> (EXTEND) buat ulang QR Code. Body: { itemId? }
// Tanpa itemId, seluruh eksemplar buku ini mendapat kode baru.
// Kode lama otomatis tidak berlaku lagi.
export const POST = handle(async (request, { params }) => {
  await requireRole('ADMIN');
  const bookId = parseId((await params).id);
  const body = await request.json().catch(() => ({}));
  const itemId = body?.itemId != null ? parseId(body.itemId) : null;

  const updated = await db.transaction(async (tx) => {
    const targets = await tx
      .select()
      .from(bookItems)
      .where(itemId ? and(eq(bookItems.bookId, bookId), eq(bookItems.id, itemId)) : eq(bookItems.bookId, bookId));
    if (targets.length === 0) throw new ApiError(404, 'Eksemplar buku tidak ditemukan.');

    const result = [];
    for (const target of targets) {
      const [row] = await tx
        .update(bookItems)
        .set({ qrCodeValue: newBookItemCode() })
        .where(eq(bookItems.id, target.id))
        .returning();
      result.push(row);
    }
    return result;
  });

  return json({ items: await attachQr(updated) });
});
