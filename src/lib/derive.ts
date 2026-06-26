import type { Game, IndexedGame, Dataset } from '../data/types';
import { gameSlug } from './slug';

export const PLATFORM_ORDER = ['PC', 'PS5', 'Xbox', 'Switch 2', 'Switch', 'Mac'];
export const TIER_ORDER = ['Indie', 'III', 'AA', 'AAA'] as const;
export const CONSOLE_PLATFORMS = ['PS5', 'Xbox', 'Switch', 'Switch 2'];

export type BoardKey =
  | 'movers'
  | 'momentum'
  | 'followers'
  | 'wl'
  | 'shown'
  | 'decliners';

export interface BoardDef {
  key: BoardKey;
  title: string;
  blurb: string;
  metric: 'dWL' | 'growthPct' | 'dFollowers' | 'wl13' | 'numShows';
}

export const BOARDS: BoardDef[] = [
  { key: 'movers', title: 'Top Movers', blurb: 'Largest wishlist gains across each game’s ±7-day show window.', metric: 'dWL' },
  { key: 'momentum', title: 'Momentum', blurb: 'Fastest relative growth vs. the buildup baseline (T−7d; base ≥ 5,000).', metric: 'growthPct' },
  { key: 'followers', title: 'Follower Gains', blurb: 'Largest follower gains across the ±7-day window.', metric: 'dFollowers' },
  { key: 'wl', title: 'Biggest Wishlists', blurb: 'Largest absolute wishlist totals at afterglow (T+7d).', metric: 'wl13' },
  { key: 'shown', title: 'Most Shown', blurb: 'Games that appeared in the most showcases.', metric: 'numShows' },
  { key: 'decliners', title: 'Decliners', blurb: 'Negative wishlist movement (post-launch cleanups, etc.).', metric: 'dWL' },
];

/** Attach a routable slug to every game once, at load time. */
export function indexGames(games: Game[]): IndexedGame[] {
  return games.map((g) => ({ ...g, slug: gameSlug(g.id, g.name) }));
}

export function boardGames(games: IndexedGame[], board: BoardKey): IndexedGame[] {
  switch (board) {
    case 'movers':
      return [...games]
        .filter((g) => g.dWL !== null)
        .sort((a, b) => (b.dWL ?? 0) - (a.dWL ?? 0))
        .slice(0, 100);
    case 'momentum':
      return [...games]
        .filter((g) => g.growthPct !== null && (g.wl1 ?? 0) >= 5000)
        .sort((a, b) => (b.growthPct ?? 0) - (a.growthPct ?? 0))
        .slice(0, 100);
    case 'followers':
      return [...games]
        .filter((g) => g.dFollowers !== null)
        .sort((a, b) => (b.dFollowers ?? 0) - (a.dFollowers ?? 0))
        .slice(0, 100);
    case 'wl':
      return [...games]
        .filter((g) => g.wl13 !== null)
        .sort((a, b) => (b.wl13 ?? 0) - (a.wl13 ?? 0))
        .slice(0, 100);
    case 'shown':
      return [...games]
        .filter((g) => g.numShows >= 2)
        .sort((a, b) => b.numShows - a.numShows || (b.dWL ?? 0) - (a.dWL ?? 0));
    case 'decliners':
      return [...games]
        .filter((g) => g.dWL !== null && g.dWL < 0)
        .sort((a, b) => (a.dWL ?? 0) - (b.dWL ?? 0));
    default:
      return [];
  }
}

/** Map from game slug -> rank (1-based) within a board, for "rank" badges. */
export function rankMap(games: IndexedGame[], board: BoardKey): Map<string, number> {
  const list = boardGames(games, board);
  const m = new Map<string, number>();
  list.forEach((g, i) => m.set(g.slug, i + 1));
  return m;
}

// ---- Insights aggregations ----

export interface TierAgg {
  tier: string;
  games: number;
  totalDWL: number;
  totalDFollowers: number;
  avgDWL: number;
}

export function byTier(games: Game[]): TierAgg[] {
  return TIER_ORDER.map((tier) => {
    const inTier = games.filter((g) => g.tier === tier);
    const withDWL = inTier.filter((g) => g.dWL !== null);
    const totalDWL = withDWL.reduce((s, g) => s + (g.dWL ?? 0), 0);
    const totalDFollowers = inTier
      .filter((g) => g.dFollowers !== null)
      .reduce((s, g) => s + (g.dFollowers ?? 0), 0);
    return {
      tier,
      games: inTier.length,
      totalDWL,
      totalDFollowers,
      avgDWL: withDWL.length ? Math.round(totalDWL / withDWL.length) : 0,
    };
  });
}

export interface PlatformAgg {
  platform: string;
  games: number;
  totalDWL: number;
}

export function byPlatform(games: Game[]): PlatformAgg[] {
  const rows: PlatformAgg[] = PLATFORM_ORDER.map((platform) => {
    const inP = games.filter((g) => g.platforms.includes(platform));
    return {
      platform,
      games: inP.length,
      totalDWL: inP
        .filter((g) => g.dWL !== null)
        .reduce((s, g) => s + (g.dWL ?? 0), 0),
    };
  });
  // Console (any) — PS5 | Xbox | Switch | Switch 2
  const consoleGames = games.filter((g) =>
    g.platforms.some((p) => CONSOLE_PLATFORMS.includes(p)),
  );
  rows.push({
    platform: 'Console (any)',
    games: consoleGames.length,
    totalDWL: consoleGames
      .filter((g) => g.dWL !== null)
      .reduce((s, g) => s + (g.dWL ?? 0), 0),
  });
  return rows;
}

export interface PublisherAgg {
  publisher: string;
  games: number;
  totalDWL: number;
  topTitle: string;
  topDWL: number;
}

export function byPublisher(games: IndexedGame[], limit = 15): PublisherAgg[] {
  const map = new Map<string, IndexedGame[]>();
  for (const g of games) {
    const p = g.publisher;
    if (!p || p === '—') continue;
    if (!map.has(p)) map.set(p, []);
    map.get(p)!.push(g);
  }
  const rows: PublisherAgg[] = [];
  for (const [publisher, list] of map) {
    const withDWL = list.filter((g) => g.dWL !== null);
    const totalDWL = withDWL.reduce((s, g) => s + (g.dWL ?? 0), 0);
    let top = list[0];
    for (const g of list) if ((g.dWL ?? -Infinity) > (top.dWL ?? -Infinity)) top = g;
    rows.push({
      publisher,
      games: list.length,
      totalDWL,
      topTitle: top.name,
      topDWL: top.dWL ?? 0,
    });
  }
  return rows.sort((a, b) => b.totalDWL - a.totalDWL).slice(0, limit);
}

// ---- Overview highlights ----

export interface Highlight {
  label: string;
  game: IndexedGame;
  valueText: string;
  note?: string;
}

export function highlights(games: IndexedGame[]): Highlight[] {
  const out: Highlight[] = [];
  const withDWL = games.filter((g) => g.dWL !== null);

  const biggestMover = [...withDWL].sort((a, b) => (b.dWL ?? 0) - (a.dWL ?? 0))[0];
  if (biggestMover)
    out.push({
      label: 'Biggest mover',
      game: biggestMover,
      valueText: signed(biggestMover.dWL),
      note: 'wishlists, ±7d around show',
    });

  const fastest = [...games]
    .filter((g) => g.growthPct !== null && (g.wl1 ?? 0) >= 5000)
    .sort((a, b) => (b.growthPct ?? 0) - (a.growthPct ?? 0))[0];
  if (fastest)
    out.push({
      label: 'Fastest grower',
      game: fastest,
      valueText: pct(fastest.growthPct),
      note: 'relative wishlist growth',
    });

  const biggestDebut = [...games]
    .filter((g) => g.fresh && g.dWL !== null)
    .sort((a, b) => (b.dWL ?? 0) - (a.dWL ?? 0))[0];
  if (biggestDebut)
    out.push({
      label: 'Biggest debut',
      game: biggestDebut,
      valueText: signed(biggestDebut.dWL),
      note: 'fresh reveal — baseline 0',
    });

  const biggestDecline = [...withDWL].sort((a, b) => (a.dWL ?? 0) - (b.dWL ?? 0))[0];
  if (biggestDecline && (biggestDecline.dWL ?? 0) < 0)
    out.push({
      label: 'Biggest decline',
      game: biggestDecline,
      valueText: signed(biggestDecline.dWL),
      note: 'wishlists, ±7d around show',
    });

  const topFollowers = [...games]
    .filter((g) => g.dFollowers !== null)
    .sort((a, b) => (b.dFollowers ?? 0) - (a.dFollowers ?? 0))[0];
  if (topFollowers)
    out.push({
      label: 'Top follower gain',
      game: topFollowers,
      valueText: signed(topFollowers.dFollowers),
      note: 'followers, ±7d around show',
    });

  const mostShown = [...games].sort((a, b) => b.numShows - a.numShows)[0];
  if (mostShown && mostShown.numShows >= 2)
    out.push({
      label: 'Most shown',
      game: mostShown,
      valueText: `${mostShown.numShows} showcases`,
      note: 'cross-show presence',
    });

  return out;
}

// ---- KPI sums ----

export interface Kpis {
  totalGames: number;
  onSteam: number;
  sumDWL: number;
  sumDFollowers: number;
  showcases: number;
}

export function kpis(ds: Dataset, games: IndexedGame[]): Kpis {
  return {
    totalGames: ds.meta.totalGames,
    onSteam: ds.meta.onSteam,
    sumDWL: games.filter((g) => g.dWL !== null).reduce((s, g) => s + (g.dWL ?? 0), 0),
    sumDFollowers: games
      .filter((g) => g.dFollowers !== null)
      .reduce((s, g) => s + (g.dFollowers ?? 0), 0),
    showcases: ds.meta.showcaseCount,
  };
}

function signed(n: number | null): string {
  if (n === null) return '—';
  const abs = Math.abs(Math.round(n)).toLocaleString('en-US');
  return n >= 0 ? `+${abs}` : `−${abs}`;
}
function pct(frac: number | null): string {
  if (frac === null) return '—';
  const p = frac * 100;
  return `${p >= 0 ? '+' : '−'}${Math.abs(p).toFixed(1)}%`;
}
