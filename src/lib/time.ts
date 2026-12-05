/** "2025-11" → fractional year (2025.83). */
export function toYears(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return y + (m - 1) / 12;
}

export function nowYears(date = new Date()): number {
  return date.getFullYear() + date.getMonth() / 12;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-11" → "Nov 2025"; undefined → "now". */
export function formatMonth(ym?: string): string {
  if (!ym) return 'now';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Whole months between two fractional years, formatted as "4y 2m". */
export function formatSpan(from: number, to: number): string {
  const months = Math.max(1, Math.round((to - from) * 12));
  const y = Math.floor(months / 12), m = months % 12;
  return [y ? `${y}y` : '', m ? `${m}m` : ''].filter(Boolean).join(' ');
}
