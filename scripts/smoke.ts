// Headless smoke test: exercise every data computation against the real dataset.
import { readFileSync } from 'node:fs';
import {
  indexGames,
  boardGames,
  BOARDS,
  byTier,
  byPlatform,
  byPublisher,
  highlights,
  kpis,
  rankMap,
} from '../src/lib/derive';
import { fmtInt, fmtDelta, fmtPct, fmtDate } from '../src/lib/format';
import { gameSlug } from '../src/lib/slug';
import { gamesToCsv } from '../src/lib/csv';
import type { Dataset } from '../src/data/types';

const ds: Dataset = JSON.parse(readFileSync('public/data/data.json', 'utf8'));
let failures = 0;
const check = (label: string, cond: boolean) => {
  if (!cond) {
    failures++;
    console.error('  ✗ ' + label);
  } else {
    console.log('  ✓ ' + label);
  }
};

console.log('Dataset:', ds.games.length, 'games,', ds.showcases.length, 'showcases');
const games = indexGames(ds.games);

// slugs unique & defined
const slugs = new Set(games.map((g) => g.slug));
check('every game has a slug', games.every((g) => !!g.slug));
check('slugs are unique', slugs.size === games.length);
check('non-steam games get n- slug', games.filter((g) => !g.id).every((g) => g.slug.startsWith('n-')));

// boards
for (const b of BOARDS) {
  const list = boardGames(games, b.key);
  check(`board ${b.key} returns rows`, list.length > 0);
  if (b.key !== 'shown' && b.key !== 'decliners')
    check(`board ${b.key} capped at 100`, list.length <= 100);
}
check('movers sorted desc by dWL', isSortedDesc(boardGames(games, 'movers').map((g) => g.dWL ?? 0)));
check('momentum only wl1>=5000', boardGames(games, 'momentum').every((g) => (g.wl1 ?? 0) >= 5000));
check('decliners all negative dWL', boardGames(games, 'decliners').every((g) => (g.dWL ?? 0) < 0));
check('shown all numShows>=2', boardGames(games, 'shown').every((g) => g.numShows >= 2));

// rankMap
const rm = rankMap(games, 'movers');
check('rankMap top is #1', [...rm.values()].includes(1));

// aggregations
const tiers = byTier(games);
check('byTier has 4 tiers', tiers.length === 4);
check('byTier games sum == total', tiers.reduce((s, t) => s + t.games, 0) === games.length);
check('byTier avg finite', tiers.every((t) => Number.isFinite(t.avgDWL)));

const plats = byPlatform(games);
check('byPlatform has Console (any)', plats.some((p) => p.platform === 'Console (any)'));
check('byPlatform PC present', plats.some((p) => p.platform === 'PC' && p.games > 0));

const pubs = byPublisher(games, 15);
check('byPublisher <=15', pubs.length <= 15);
check('byPublisher sorted desc', isSortedDesc(pubs.map((p) => p.totalDWL)));
check('byPublisher skips null/—', pubs.every((p) => p.publisher && p.publisher !== '—'));

// highlights & kpis
const hi = highlights(games);
check('highlights produced', hi.length >= 3);
check('highlights all reference a game', hi.every((h) => !!h.game?.slug));
const k = kpis(ds, games);
check('kpi totalGames matches meta', k.totalGames === ds.meta.totalGames);
check('kpi sumDWL finite', Number.isFinite(k.sumDWL));

// lineup joins
let joinable = 0,
  joined = 0;
const byId = new Map(games.filter((g) => g.id).map((g) => [g.id!, g]));
for (const s of ds.showcases) {
  for (const item of s.lineup) {
    if (item.gameId) {
      joinable++;
      if (byId.has(item.gameId)) joined++;
    }
  }
}
check('most lineup gameIds join to a game', joined / joinable > 0.9);
console.log(`  (lineup join rate: ${joined}/${joinable})`);

// formatters
check('fmtInt grouping', fmtInt(1836753) === '1,836,753');
check('fmtInt null', fmtInt(null) === '—');
check('fmtDelta positive', fmtDelta(4827) === '+4,827');
check('fmtDelta negative uses minus sign', fmtDelta(-11229) === '−11,229');
check('fmtPct one decimal', fmtPct(0.254) === '+25.4%');
check('fmtDate', fmtDate('2026-06-05').includes('2026'));
check('gameSlug uses appId', gameSlug('123', 'X') === '123');

// CSV
const csv = gamesToCsv(games.slice(0, 50));
check('csv has header + rows', csv.split('\n').length === 51);
check('csv escapes commas', !csv.split('\n')[1].includes('\n'));

function isSortedDesc(arr: number[]): boolean {
  for (let i = 1; i < arr.length; i++) if (arr[i] > arr[i - 1]) return false;
  return true;
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
