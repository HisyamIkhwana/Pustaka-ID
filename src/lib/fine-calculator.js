// Aturan bisnis sirkulasi. Murni (tanpa dependensi server) sehingga
// dipakai bersama oleh API dan komponen client.

export const LOAN_DAYS = 7; // durasi pinjam standar (hari kalender)
export const FINE_PER_DAY = 500; // Rp per hari keterlambatan, tanpa masa tenggang
export const MAX_ACTIVE_LOANS = 3; // maksimal buku aktif per mahasiswa
export const PURGE_AFTER_DAYS = 365; // umur transaksi RETURNED sebelum boleh dihapus
export const WARNING_DAYS = 2; // <= 2 hari sebelum jatuh tempo = kuning

const DAY_MS = 86_400_000;
const WIB_OFFSET_MS = 7 * 3_600_000; // hari dihitung menurut WIB (UTC+7)

const toMs = (d) => (d instanceof Date ? d.getTime() : new Date(d).getTime());

// Nomor hari kalender WIB (bilangan bulat) untuk sebuah waktu.
const wibDayNumber = (d) => Math.floor((toMs(d) + WIB_OFFSET_MS) / DAY_MS);

/** Jatuh tempo = akhir hari (23:59:59.999 WIB) pada hari ke-7 setelah pinjam. */
export function calculateDueDate(borrowedAt = new Date()) {
  const dueDay = wibDayNumber(borrowedAt) + LOAN_DAYS;
  return new Date(dueDay * DAY_MS - WIB_OFFSET_MS + DAY_MS - 1);
}

/** Jumlah hari terlambat (0 jika belum lewat jatuh tempo). */
export function getDaysOverdue(dueDate, now = new Date()) {
  if (toMs(now) <= toMs(dueDate)) return 0;
  return Math.max(1, wibDayNumber(now) - wibDayNumber(dueDate));
}

/** Denda = hari terlambat x Rp500. */
export function calculateFine(dueDate, returnDate = new Date()) {
  const daysOverdue = getDaysOverdue(dueDate, returnDate);
  return { daysOverdue, amount: daysOverdue * FINE_PER_DAY };
}

/**
 * Status tampilan pinjaman aktif:
 * safe (hijau), warning (kuning, <= 2 hari), overdue (merah).
 */
export function getLoanStatus(dueDate, now = new Date()) {
  const daysOverdue = getDaysOverdue(dueDate, now);
  if (daysOverdue > 0) {
    return {
      level: 'overdue',
      daysLeft: 0,
      daysOverdue,
      estimatedFine: daysOverdue * FINE_PER_DAY,
      label: `Terlambat ${daysOverdue} hari`,
    };
  }
  const daysLeft = wibDayNumber(dueDate) - wibDayNumber(now);
  return {
    level: daysLeft <= WARNING_DAYS ? 'warning' : 'safe',
    daysLeft,
    daysOverdue: 0,
    estimatedFine: 0,
    label: daysLeft === 0 ? 'Jatuh tempo hari ini' : `Sisa ${daysLeft} hari`,
  };
}
