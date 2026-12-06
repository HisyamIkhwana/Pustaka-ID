import QRCode from 'qrcode';

const QR_OPTIONS = {
  errorCorrectionLevel: 'M',
  margin: 1,
  width: 360,
  color: { dark: '#0B3032', light: '#FFFFFF' },
};

/** Isi QR untuk satu eksemplar buku. */
export const newBookItemCode = () => `BK-${crypto.randomUUID()}`;

/**
 * Token acak untuk kolom users.qr_token (kolom lama, tidak lagi dipakai untuk QR).
 * QR kartu mahasiswa kini berisi NIM saja, sesuai kartu mahasiswa kampus.
 */
export const newStudentToken = () => `MHS-${crypto.randomUUID()}`;

export const generateQrDataUrl = (value) => QRCode.toDataURL(value, QR_OPTIONS);

export const generateQrSvg = (value) =>
  QRCode.toString(value, { type: 'svg', errorCorrectionLevel: 'M', margin: 1 });

/** Tambahkan properti qrDataUrl ke daftar eksemplar. */
export function attachQr(items) {
  return Promise.all(
    items.map(async (item) => ({
      ...item,
      qrDataUrl: await generateQrDataUrl(item.qrCodeValue),
    })),
  );
}
