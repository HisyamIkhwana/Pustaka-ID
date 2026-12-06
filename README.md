# PustakaID

Aplikasi sirkulasi perpustakaan dengan pemindaian QR Code. JavaScript murni (tanpa TypeScript), Next.js App Router, Tailwind CSS, Turso/libSQL, Drizzle ORM. Siap deploy ke Vercel. Dibuat berdasarkan `product_requirements_document_pustakaid.md` dan use case diagram Sistem Perpustakaan. Catatan perubahan ada di `point.md`.

## Menjalankan di komputer sendiri

Butuh Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run db:push                # membuat tabel (SQLite lokal: local.db)
npm run db:seed:demo           # akun + buku contoh + 2 peminjaman contoh
npm run dev                    # http://localhost:3000
```

Gunakan `npm run db:seed` jika tidak ingin peminjaman contoh.

Akun contoh:

| Peran | Username / NIM | Kata sandi |
| --- | --- | --- |
| Pustakawan | `admin` | `admin123` |
| Mahasiswa | `241351001` | `mahasiswa123` |
| Mahasiswa | `241351002` | `mahasiswa123` |
| Mahasiswa | `241351003` | `mahasiswa123` |

Ganti semua kata sandi ini sebelum dipakai sungguhan.

Kamera browser hanya bisa dipakai di `localhost` atau HTTPS. Untuk mencoba pemindaian dari ponsel saat pengembangan, buka lewat deployment Vercel (HTTPS) atau terowongan HTTPS.

## Deploy ke Vercel

1. Buat database Turso: `turso db create pustakaid`, lalu `turso db show pustakaid --url` dan `turso db tokens create pustakaid`.
2. Dari komputer Anda, isi `.env.local` dengan URL dan token Turso, lalu jalankan `npm run db:push` dan `npm run db:seed` untuk membuat tabel dan akun awal di database cloud.
3. Impor repositori ke Vercel dan isi Environment Variables:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `JWT_SECRET` (minimal 32 karakter acak, mis. `openssl rand -base64 32`)
4. Deploy.

## Aturan bisnis

Semua konstanta ada di `src/lib/fine-calculator.js`.

- Masa pinjam 7 hari kalender. Jatuh tempo adalah akhir hari (23:59 WIB) pada hari ke-7.
- Maksimal 3 buku aktif per mahasiswa.
- Denda Rp500 per hari keterlambatan, tanpa masa tenggang.
- Transaksi `RETURNED` lebih dari 365 hari bisa dihapus dari menu Pemeliharaan data.
- Buku tidak bisa dihapus jika masih ada eksemplar `BORROWED`.
