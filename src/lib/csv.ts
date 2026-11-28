import type { IndexedGame } from '../data/types';

function esc(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const COLUMNS: { header: string; get: (g: IndexedGame) => unknown }[] = [
  { header: 'name', get: (g) => g.name },
  { header: 'appId', get: (g) => g.id ?? '' },
  { header: 'developer', get: (g) => g.developer ?? '' },
  { header: 'publisher', get: (g) => g.publisher ?? '' },
  { header: 'tier', get: (g) => g.tier },
  { header: 'status', get: (g) => g.status },
  { header: 'platforms', get: (g) => g.platforms.join(' / ') },
  { header: 'numShows', get: (g) => g.numShows },
  { header: 'wl1', get: (g) => g.wl1 ?? '' },
  { header: 'wl13', get: (g) => g.wl13 ?? '' },
  { header: 'dWL', get: (g) => g.dWL ?? '' },
  { header: 'f1', get: (g) => g.f1 ?? '' },
  { header: 'f13', get: (g) => g.f13 ?? '' },
  { header: 'dFollowers', get: (g) => g.dFollowers ?? '' },
  { header: 'growthPct', get: (g) => (g.growthPct ?? '') },
  { header: 'fresh', get: (g) => (g.fresh ? 'true' : 'false') },
  { header: 'firstShowcase', get: (g) => g.firstShowcase },
  { header: 'baseRatePerDay', get: (g) => g.baseRate ?? '' },
  { header: 'lift', get: (g) => g.lift ?? '' },
  { header: 'liftX', get: (g) => g.liftX ?? '' },
  { header: 'dWL30', get: (g) => g.dWL30 ?? '' },
  { header: 'dWL90', get: (g) => g.dWL90 ?? '' },
  { header: 'paceRatio', get: (g) => g.paceRatio ?? '' },
  { header: 'launchedAt', get: (g) => g.launchedAt ?? '' },
  { header: 'genres', get: (g) => (g.genres ?? []).join(' / ') },
  { header: 'tags', get: (g) => (g.tags ?? []).join(' / ') },
];

export function gamesToCsv(games: IndexedGame[]): string {
  const head = COLUMNS.map((c) => c.header).join(',');
  const rows = games.map((g) => COLUMNS.map((c) => esc(c.get(g))).join(','));
  return [head, ...rows].join('\n');
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
