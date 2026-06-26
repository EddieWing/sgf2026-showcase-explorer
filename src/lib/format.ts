/** Thousands-separated integer, or em-dash for null/undefined. */
export function fmtInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Math.round(n).toLocaleString('en-US');
}

/** Signed thousands-separated delta with a true minus sign. */
export function fmtDelta(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const r = Math.round(n);
  if (r === 0) return '0';
  const abs = Math.abs(r).toLocaleString('en-US');
  return r > 0 ? `+${abs}` : `−${abs}`;
}

/** Percentage from a fraction (0.254 -> "+25.4%"), one decimal, signed. */
export function fmtPct(frac: number | null | undefined): string {
  if (frac === null || frac === undefined || Number.isNaN(frac)) return '—';
  const pct = frac * 100;
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  return `${sign}${Math.abs(pct).toFixed(1)}%`;
}

/** Compact number for axis labels (12,500 -> "12.5k"). */
export function fmtCompact(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${sign}${abs}`;
}

export function fmtDate(iso: string): string {
  if (!iso || iso === '—') return '—';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function fmtDateShort(iso: string): string {
  if (!iso || iso === '—') return '—';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Shift an ISO date by N days and return a new ISO string. */
export function shiftDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The ±7-day window around a show date T, as formatted strings. */
export function windowDates(iso: string) {
  return {
    start: fmtDateShort(shiftDays(iso, -7)),
    end: fmtDateShort(shiftDays(iso, 7)),
    center: fmtDate(iso),
  };
}
