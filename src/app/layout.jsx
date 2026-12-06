import './globals.css';
import { Outfit } from 'next/font/google';

// Outfit dipakai di seluruh aplikasi (Mindly Design System).
const outfit = Outfit({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: { default: 'PustakaID', template: '%s · PustakaID' },
  description: 'Sirkulasi perpustakaan dengan pemindaian QR Code.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FFFFFF',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={outfit.variable} style={{ '--font-display': 'var(--font-body)' }}>
      <body>{children}</body>
    </html>
  );
}
