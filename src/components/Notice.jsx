import { Icon } from './icons.jsx';

const TONES = {
  success: { box: 'border-aman/30 bg-aman-soft text-aman', icon: 'check' },
  error: { box: 'border-telat/30 bg-telat-soft text-telat', icon: 'alert' },
  warning: { box: 'border-waspada/30 bg-waspada-soft text-waspada', icon: 'alert' },
  info: { box: 'border-rak/20 bg-rak-soft text-rak-pressed', icon: 'qr' },
};

/** Pesan status singkat. Diumumkan ke pembaca layar lewat aria-live. */
export default function Notice({ tone = 'info', children, className = '' }) {
  const t = TONES[tone] ?? TONES.info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-[20px] border px-4 py-3 text-sm font-medium ${t.box} ${className}`}
    >
      <Icon name={t.icon} className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
