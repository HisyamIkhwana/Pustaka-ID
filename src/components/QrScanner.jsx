'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './icons.jsx';

/**
 * Pemindai QR Code via kamera browser (html5-qrcode).
 * Membutuhkan HTTPS (atau localhost) agar izin kamera berfungsi.
 */
export default function QrScanner({ onScan, hint = 'Arahkan kamera ke QR Code' }) {
  const elementId = `qr-reader-${useId().replace(/:/g, '')}`;
  const [enabled, setEnabled] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const onScanRef = useRef(onScan);
  const lastScan = useRef({ value: '', at: 0 });

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    let scanner = null;
    let started = false;

    setError('');
    setStarting(true);

    (async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;
        scanner = new Html5Qrcode(elementId);
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: (w, h) => {
              const size = Math.floor(Math.min(w, h) * 0.7);
              return { width: size, height: size };
            },
          },
          (text) => {
            // Abaikan pemindaian ganda dari kode yang sama dalam 2,5 detik.
            const now = Date.now();
            const last = lastScan.current;
            if (text === last.value && now - last.at < 2500) return;
            lastScan.current = { value: text, at: now };
            onScanRef.current(text);
          },
          () => {},
        );
        started = true;
        if (cancelled) {
          await scanner.stop();
          scanner.clear();
        }
      } catch (e) {
        if (!cancelled) {
          setError(
            typeof e === 'string' && e.includes('Permission')
              ? 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser.'
              : 'Kamera tidak dapat dibuka. Gunakan input manual atau periksa izin kamera (butuh HTTPS).',
          );
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    })();

    return () => {
      cancelled = true;
      if (scanner && started) {
        scanner.stop().then(() => scanner.clear()).catch(() => {});
      }
    };
  }, [enabled, elementId]);

  return (
    <div className="overflow-hidden rounded-card border border-garis bg-rak-dark">
      <div className="relative aspect-square w-full sm:aspect-[4/3]">
        <div id={elementId} className="h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />
        {(!enabled || starting || error) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-rak-dark px-6 text-center text-sm text-white">
            <Icon name="camera" className="h-8 w-8 text-white/80" />
            <p>{!enabled ? 'Kamera dimatikan.' : error || 'Membuka kamera…'}</p>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 bg-rak-dark px-5 py-3 text-sm text-white">
        <span>{hint}</span>
        <button
          type="button"
          onClick={() => setEnabled((v) => !v)}
          className="min-h-[44px] shrink-0 rounded-full bg-white/15 px-4 text-xs font-medium hover:bg-white/25"
        >
          {enabled ? 'Matikan kamera' : 'Nyalakan kamera'}
        </button>
      </div>
    </div>
  );
}
