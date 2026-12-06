/** @type {import('tailwindcss').Config} */
// Token mengikuti Mindly Design System (DESIGN.md). Nama kelas lama dipertahankan,
// nilainya dipetakan ke palet baru: rak = biru utama, kertas = kanvas, tinta = teks.
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        rak: { DEFAULT: '#438BEF', dark: '#000203', pressed: '#246FD5', soft: '#EEF5FF', light: '#DCEBFF' },
        kertas: '#F6F8FA',
        label: { DEFAULT: '#DCEBFF', soft: '#EEF5FF' },
        tinta: { DEFAULT: '#111318', muted: '#697280', faint: '#A0A7B0' },
        garis: '#E9EEF3',
        // Warna status: DEFAULT dipakai untuk teks (kontras AA), bar untuk indikator.
        aman: { DEFAULT: '#1B7F4F', soft: '#E4F5EC', bar: '#28A66A' },
        waspada: { DEFAULT: '#8F5B05', soft: '#FDF1DB', bar: '#E9A23B' },
        telat: { DEFAULT: '#C23B3B', soft: '#FCE9E9', bar: '#E05252' },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '24px',
        feature: '28px',
      },
      boxShadow: {
        card: '0 4px 16px rgba(30, 65, 105, 0.045)',
        floating: '0 6px 24px rgba(0, 0, 0, 0.10)',
        control: '0 3px 10px rgba(30, 65, 105, 0.08)',
      },
    },
  },
  plugins: [],
};
