const STYLES = {
  safe: 'bg-aman-soft text-aman',
  warning: 'bg-waspada-soft text-waspada',
  overdue: 'bg-telat-soft text-telat',
};

/** Penanda status pinjaman: hijau (aman), kuning (<= 2 hari), merah (terlambat). */
export default function LoanBadge({ state }) {
  return <span className={`badge ${STYLES[state.level]}`}>{state.label}</span>;
}

export const LEVEL_BAR = {
  safe: 'border-l-aman-bar',
  warning: 'border-l-waspada-bar',
  overdue: 'border-l-telat-bar',
};
