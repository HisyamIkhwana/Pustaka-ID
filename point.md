# point.md — Catatan progres PustakaID

File ini diperbarui di setiap chat sebagai penanda perubahan yang dibuat. Entri terbaru ada di atas.

---

## Chat 3 — 6 Des 2026: Desain baru (Mindly Design System / DESIGN.md) + NIM contoh

### Yang diubah
- **Token dan font**: `tailwind.config.js` dan `globals.css` dipetakan ke palet Mindly (biru `#438BEF`, hitam `#000203`, permukaan `#F6F8FA`). Nama kelas lama (`rak`, `tinta`, `garis`, dll.) dipertahankan agar halaman tidak perlu ditulis ulang. Font diganti ke **Outfit** (`layout.jsx`). Kuning/mustard dihapus.
- **Geometri kontrol** (bagian UPDATE di DESIGN.md): tombol dan input 52px dengan radius 26px (tinggi / 2); `btn-sm` 44px / 22px; tombol ikon lingkaran 44px; kartu 24px (fitur 28px); lencana/chip pil.
- **Komponen bersama** di `globals.css`: `.btn` (+ `-primary`, `-secondary` kaca, `-outlined`, `-dark`, `-ghost`, `-danger`, `-sm`, `-icon`), `.field`, `.card` (padding 20px wajib), `.badge`, `.glass-surface`. Blur punya cadangan warna solid lewat `@supports`.
- **Navigasi**: mobile memakai pil hitam mengambang dengan kapsul putih (ikon + label) untuk menu aktif, menu lain hanya ikon dengan `aria-label`. Desktop memakai sidebar putih dengan kapsul biru muda. Header memakai avatar inisial.
- **Modal**: bottom sheet di ponsel, sudut 28px, ada pegangan geser.
- **Halaman**: login (hero gradien biru muda, tab peran bergaya kaca), dashboard (kartu statistik terpisah), peminjaman (indikator batas pinjam biru), pinjaman saya (garis kiri warna diganti lencana dan angka berwarna), tabel riwayat.
- **NIM contoh** akun seed diganti ke format kampus: `241351001`, `241351002`, `241351003` (kata sandi tetap `mahasiswa123`). Database lama yang sudah di-seed akan menambah akun baru, akun lama tidak dihapus.

### Keputusan
- DESIGN.md punya dua aturan yang bertabrakan untuk radius tombol/input (bagian UPDATE: tinggi / 2; bagian "override": 18px/20px). Dipakai bagian UPDATE karena ia menyatakan menggantikan nilai lama dan cocok dengan token di bagian 17.
- Warna teks status (hijau, kuning, merah) dibuat sedikit lebih gelap dari token DESIGN.md agar lolos kontras WCAG AA. Warna aslinya dipakai untuk indikator. Teks sekunder `#697280` (token asli `#737B86` hanya 4,3:1).
- Hanya komponen yang relevan dipakai. Bar prompt AI, orb, dan tile AI tidak dimasukkan karena tidak ada fitur AI di aplikasi ini.

### Status verifikasi
- Lolos: pengecekan sintaks semua `.js`/`.jsx`.
- **Belum dijalankan**: `npm install`, `next build`, dan pengecekan tampilan di browser (tidak ada akses internet di lingkungan ini). Periksa terutama navigasi bawah di layar sempit (<= 360px) dan halaman cetak label QR.

---

## Chat 2 — 6 Des 2026: QR mahasiswa hanya berisi NIM

### Yang diubah
- QR kartu anggota digital kini berisi **NIM saja** (mis. `241351036`), sama seperti kartu mahasiswa kampus. Sebelumnya berisi token acak `MHS-...`.
- `api/student/loans`: QR dibuat dari `identifier` (NIM), bukan `qrToken`.
- `api/students/lookup`: mencari berdasarkan `?nim=`; `?token=` tetap diterima sebagai alias NIM. Respons tidak lagi mengirim `qrToken`.
- `api/loans/borrow`: body sekarang `{ studentNim, bookQrCode }` (sebelumnya `studentQrToken`).
- `(admin)/borrow` dan `(admin)/return`: pemindai membedakan jenis QR dari awalan `BK-` (buku). Selain itu dianggap NIM mahasiswa. Di halaman return, QR non-`BK-` ditolak dengan pesan.
- `qr-generator.js`: `newStudentToken` diberi komentar bahwa kolom `qr_token` kini tidak dipakai.

### Catatan
- Kolom `users.qr_token` sengaja **tidak dihapus** agar tidak perlu migrasi database. Tidak ada efek ke fitur lain.
- QR yang hanya berisi NIM bisa ditiru siapa saja yang tahu NIM. Aman dipakai karena hanya pustakawan (login) yang bisa memindai dan meminjamkan; mahasiswa tidak bisa meminjam sendiri.
- Kartu mahasiswa fisik yang QR/barcode-nya berisi NIM kini bisa langsung dipindai. Jika kartu memakai barcode 1D (bukan QR), pemindai kamera `html5-qrcode` perlu diatur agar membaca format barcode tersebut; belum diubah.
- QR lama (`MHS-...`) yang sudah tercetak/tersimpan tidak berlaku lagi.
- Belum dijalankan ulang: `next build` dan uji di browser (lingkungan tanpa dependensi). Pemeriksaan sintaks `node --check` lolos.

---

## Chat 1 — 6 Des 2026: Pembangunan awal (PRD v1.1 + use case)

### Yang dibuat
Seluruh proyek `pustaka-id/` dari nol sesuai PRD (JavaScript murni, Next.js 15 App Router, Tailwind 3, Drizzle + libSQL/Turso, jose + bcryptjs, `qrcode` + `html5-qrcode`).

### Pemetaan use case ke kode

| Use case di diagram | Aktor | Diimplementasikan di |
| --- | --- | --- |
| Login / Logout | Pustakawan, Mahasiswa | `api/auth/login`, `api/auth/logout`, `(auth)/login/page.jsx`, `middleware.js` |
| Menambah buku | Pustakawan | `api/books` (POST), `BookFormModal.jsx` |
| Membuat QR code buku (`<<INCLUDE>>` dari Menambah buku) | Sistem | otomatis di `api/books` (POST): tiap eksemplar mendapat QR, langsung tampil di `QrLabelSheet.jsx` |
| Membuat QR code buku (`<<EXTEND>>`, cetak ulang) | Pustakawan | `api/books/[id]/regenerate-qr`, tombol "Buat ulang" di `QrLabelSheet.jsx` |
| Mengedit data buku | Pustakawan | `api/books/[id]` (PUT) |
| Menghapus data buku | Pustakawan | `api/books/[id]` (DELETE), ditolak jika ada eksemplar `BORROWED` |
| Melakukan peminjaman buku | Pustakawan | `(admin)/borrow/page.jsx`, `api/loans/borrow` |
| Memindai QR code mahasiswa (`<<INCLUDE>>` peminjaman) | Pustakawan | `QrScanner.jsx`, `api/students/lookup` (QR atau input manual NIM) |
| Memindai QR code buku (`<<INCLUDE>>` peminjaman & pengembalian) | Pustakawan | `QrScanner.jsx` di halaman borrow dan return |
| Melakukan pengembalian buku | Pustakawan | `(admin)/return/page.jsx`, `api/loans/return` |
| Mengidentifikasi transaksi aktif (`<<INCLUDE>>`) | Sistem | `api/loans/lookup/[bookQrCode]` |
| Menghitung denda keterlambatan (`<<INCLUDE>>`) | Sistem | `lib/fine-calculator.js`, dipakai lookup dan return |
| Menghapus transaksi lama | Pustakawan | `(admin)/maintenance/page.jsx`, `api/loans/purge` |
| Melihat sisa waktu peminjaman | Mahasiswa | `(student)/my-loans/page.jsx`, `api/student/loans` (hijau, kuning <= 2 hari, merah terlambat) |
| Melihat riwayat peminjaman | Mahasiswa | `(student)/history/page.jsx` |
| Kartu anggota digital | Mahasiswa | QR pada `my-loans/page.jsx` |

Catatan diagram: kotak "Membuat QR core buku" muncul dua kali. Mengikuti PRD, yang tersambung `<<INCLUDE>>` dari "Menambah buku" dipahami sebagai pembuatan otomatis saat tambah buku, dan yang tersambung `<<EXTEND>>` sebagai pembuatan ulang/cetak ulang.

### Daftar file utama
- Konfigurasi: `package.json`, `next.config.mjs`, `jsconfig.json`, `tailwind.config.js`, `postcss.config.js`, `drizzle.config.js`, `.env.example`
- Database: `src/db/schema.js` (users, books, book_items, loans, fines), `src/db/index.js`, `scripts/seed.js`
- Library: `src/lib/` (`fine-calculator`, `qr-generator`, `jwt`, `auth`, `api`, `book-input`, `api-client`, `format`, `stats`)
- API: 12 route handler di `src/app/api/`
- Halaman: login, dashboard, books, borrow, return, maintenance, my-loans, history
- Komponen: `QrScanner`, `QrLabelSheet`, `BookFormModal`, `Modal`, `AdminShell`, `StudentShell`, `Notice`, `LoanBadge`, `icons`
- Dokumen: `README.md`, `point.md`

### Penambahan di luar daftar PRD (perlu diketahui)
- `GET /api/students/lookup`: dibutuhkan agar input manual NIM dan verifikasi status anggota (PRD 3.3) berjalan sebelum peminjaman.
- `GET /api/books/[id]`: detail buku + QR semua eksemplar untuk halaman cetak label.
- `GET /api/loans/purge`: pratinjau jumlah transaksi yang akan dihapus.

### Keputusan teknis
- Jatuh tempo dihitung per hari kalender WIB (akhir hari ke-7), bukan 168 jam, supaya telat beberapa menit tidak langsung kena denda.
- Peminjaman dan pengembalian memakai transaksi database dan klaim eksemplar secara kondisional (`AVAILABLE` -> `BORROWED`) agar tidak terpinjam ganda.
- Mengurangi jumlah eksemplar hanya untuk yang `AVAILABLE` dan belum punya riwayat pinjam. Menghapus seluruh buku ikut menghapus riwayat transaksinya (ada peringatan di dialog).
- Saat ada denda, tombol konfirmasi pengembalian meminta pustakawan mencentang "denda sudah diterima", sehingga catatan `fines.is_paid` terisi sesuai kenyataan di meja.
- Cookie sesi HTTP-only 8 jam. Middleware memblokir rute lintas role, API juga mengecek role sendiri.
- Tanpa env, aplikasi memakai SQLite lokal `file:local.db` agar langsung jalan saat pengembangan.

### Status verifikasi
- Lolos: `node --check` untuk semua file `.js`, pemeriksaan sintaks JSX untuk semua file `.jsx`, dan 11 uji logika `fine-calculator.js` (jatuh tempo, denda per hari, warna hijau/kuning/merah).
- **Belum dijalankan**: `npm install`, `next build`, dan uji end-to-end di browser. Lingkungan pembuatan tidak punya akses internet, jadi dependensi belum terpasang. Pemindaian kamera juga perlu dicoba langsung di perangkat (HTTPS).

### Langkah berikutnya
1. Jalankan `npm install`, `npm run db:push`, `npm run db:seed:demo`, lalu `npm run dev` dan coba alur: tambah buku, cetak QR, pinjam, kembali (dengan dan tanpa denda), hapus transaksi lama.
2. Jika ada error saat build atau saat dijalankan, kirim pesan error-nya di chat berikutnya untuk diperbaiki.
3. Belum ada: halaman pembayaran denda yang tertunda, pembatasan percobaan login, dan pengujian otomatis.
