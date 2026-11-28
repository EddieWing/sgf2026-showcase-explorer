import type { Game, IndexedGame, Dataset, Showcase, LineupItem } from '../data/types';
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

// ---- Showcase strategy slices (lift, announcement type, slot, genre, afterglow) ----

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export const TIER_GROUPS = ['Indie', 'III / AA', 'AAA'] as const;
export type TierGroup = (typeof TIER_GROUPS)[number];
export function tierGroup(t: string): TierGroup {
  return t === 'Indie' ? 'Indie' : t === 'AAA' ? 'AAA' : 'III / AA';
}

/** Rows with fewer games than this show a dot instead of a median. */
export const MIN_N = 5;

export interface Cell {
  n: number;
  median: number | null;
}
export interface SliceRow {
  key: string;
  label: string;
  all: Cell;
  groups: Record<TierGroup, Cell>;
}

function cell(games: Game[], metric: (g: Game) => number | null | undefined): Cell {
  const v = games.map(metric).filter((x): x is number => typeof x === 'number');
  return { n: v.length, median: v.length >= MIN_N ? median(v) : null };
}

function sliceRow(
  key: string,
  label: string,
  games: Game[],
  metric: (g: Game) => number | null | undefined,
): SliceRow {
  const groups = {} as Record<TierGroup, Cell>;
  for (const tg of TIER_GROUPS) groups[tg] = cell(games.filter((g) => tierGroup(g.tier) === tg), metric);
  return { key, label, all: cell(games, metric), groups };
}

export const liftOf = (g: Game) => g.lift;

export interface Appearance {
  game: IndexedGame;
  show: Showcase;
  item: LineupItem;
  /** 1-based slot and lineup length */
  order: number;
  size: number;
}

/** Each Steam game's segment in its first showcase (the show that defines T). */
export function firstAppearances(ds: Dataset, byId: Map<string, IndexedGame>): Appearance[] {
  const showByName = new Map(ds.showcases.map((s) => [s.name, s]));
  const out: Appearance[] = [];
  for (const game of byId.values()) {
    const show = showByName.get(game.firstShowcase);
    if (!show) continue;
    const item = show.lineup.find((l) => l.gameId === game.id);
    if (!item) continue;
    out.push({ game, show, item, order: item.order, size: show.lineup.length });
  }
  return out;
}

export const TYPE_LABELS: Record<string, string> = {
  reveal: 'World premiere / reveal',
  demo: 'Demo or playtest',
  trailer: 'New trailer',
  date: 'Release date',
  launch: 'Out now',
  update: 'Update',
  dlc: 'DLC',
  other: 'Other',
};

export function byAnnouncementType(apps: Appearance[]): SliceRow[] {
  const types = Object.keys(TYPE_LABELS);
  return types
    .map((t) =>
      sliceRow(
        t,
        TYPE_LABELS[t],
        apps.filter((a) => (a.item.type ?? 'other') === t).map((a) => a.game),
        liftOf,
      ),
    )
    .filter((r) => r.all.n > 0)
    .sort((a, b) => (b.all.median ?? -Infinity) - (a.all.median ?? -Infinity));
}

/** Slot position, only for shows whose running order is known exactly. */
export function bySlot(apps: Appearance[]): SliceRow[] {
  const exact = apps.filter((a) => a.show.orderConf === 'exact' && a.size >= 6);
  const third = (a: Appearance) => (a.order - 1) / a.size;
  const rows: [string, string, (a: Appearance) => boolean][] = [
    ['opening', 'Opening slot (#1)', (a) => a.order === 1],
    ['first', 'First third', (a) => third(a) < 1 / 3],
    ['middle', 'Middle third', (a) => third(a) >= 1 / 3 && third(a) < 2 / 3],
    ['last', 'Last third', (a) => third(a) >= 2 / 3],
    ['closing', 'Closing slot', (a) => a.order === a.size],
  ];
  return rows.map(([key, label, f]) => sliceRow(key, label, exact.filter(f).map((a) => a.game), liftOf));
}

export function byGenre(games: Game[], limit = 8): SliceRow[] {
  const counts = new Map<string, number>();
  for (const g of games) for (const x of g.genres ?? []) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([genre]) => sliceRow(genre, genre, games.filter((g) => g.genres?.includes(genre)), liftOf))
    .sort((a, b) => (b.all.median ?? -Infinity) - (a.all.median ?? -Infinity));
}

export function byShowCount(games: Game[]): SliceRow[] {
  return [
    sliceRow('1', '1 show', games.filter((g) => g.numShows === 1), liftOf),
    sliceRow('2', '2 shows', games.filter((g) => g.numShows === 2), liftOf),
    sliceRow('3', '3+ shows', games.filter((g) => g.numShows >= 3), liftOf),
  ];
}

export interface AfterglowRow {
  group: TierGroup | 'All';
  n: number;
  paceRatio: number | null;
  keptPace: number | null;
  dWL: number | null;
  dWL30: number | null;
  dWL90: number | null;
}

/** Afterglow per tier group. Games that launched within 90 days are left out. */
export function afterglow(games: Game[]): AfterglowRow[] {
  const pool = games.filter((g) => g.lift !== undefined && !g.launchedAt);
  const row = (group: AfterglowRow['group'], list: Game[]): AfterglowRow => {
    const pr = list.map((g) => g.paceRatio).filter((x): x is number => typeof x === 'number');
    const nums = (f: (g: Game) => number | null | undefined) =>
      median(list.map(f).filter((x): x is number => typeof x === 'number'));
    return {
      group,
      n: pr.length,
      paceRatio: median(pr),
      keptPace: pr.length ? pr.filter((x) => x > 1).length / pr.length : null,
      dWL: nums((g) => g.dWL),
      dWL30: nums((g) => g.dWL30),
      dWL90: nums((g) => g.dWL90),
    };
  };
  return [
    ...TIER_GROUPS.map((tg) => row(tg, pool.filter((g) => tierGroup(g.tier) === tg))),
    row('All', pool),
  ];
}

/** Median lift of a show's Steam games (each game counted once). */
export function showMedianLift(show: Showcase, byId: Map<string, IndexedGame>): number | null {
  const seen = new Set<string>();
  const v: number[] = [];
  for (const l of show.lineup) {
    if (!l.gameId || seen.has(l.gameId)) continue;
    seen.add(l.gameId);
    const g = byId.get(l.gameId);
    if (g?.lift !== undefined) v.push(g.lift);
  }
  return median(v);
}
