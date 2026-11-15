import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Search,
  X,
  SlidersHorizontal,
  Download,
  Columns3,
  ChevronUp,
  ChevronDown,
  GitCompare,
} from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { useCompare } from '../data/compare';
import { usePageTitle } from '../lib/usePageTitle';
import { useQueryParam, useListParam } from '../lib/url-state';
import { PLATFORM_ORDER, TIER_ORDER } from '../lib/derive';
import { LABELS, TIPS } from '../lib/labels';
import { fmtInt } from '../lib/format';
import { gamesToCsv, downloadCsv } from '../lib/csv';
import { cn } from '../lib/cn';
import { GameLink } from '../components/GameLink';
import { DeltaValue } from '../components/DeltaValue';
import { PlatformChips } from '../components/PlatformChips';
import { TierBadge } from '../components/TierBadge';
import { EmptyState, Pill } from '../components/ui';
import type { IndexedGame, Tier } from '../data/types';

type SortDir = 'asc' | 'desc';
interface SortState {
  field: SortField;
  dir: SortDir;
}
type SortField =
  | 'name'
  | 'wl1'
  | 'wl13'
  | 'dWL'
  | 'f1'
  | 'f13'
  | 'dFollowers'
  | 'growthPct'
  | 'numShows'
  | 'lift'
  | 'liftX'
  | 'dWL30'
  | 'dWL90'
  | 'paceRatio';

const OPTIONAL_COLS = [
  { key: 'liftX', label: '× trend' },
  { key: 'dWL30', label: 'dWL +30d' },
  { key: 'dWL90', label: 'dWL +90d' },
  { key: 'paceRatio', label: 'Pace after (× before)' },
  { key: 'genres', label: 'Steam genres' },
  { key: 'wl1', label: 'WL buildup (T−7d)' },
  { key: 'f1', label: 'Followers buildup (T−7d)' },
  { key: 'f13', label: 'Followers afterglow (T+7d)' },
  { key: 'growthPct', label: 'Growth %' },
  { key: 'status', label: 'Status' },
  { key: 'firstShowcase', label: 'First showcase' },
] as const;
type OptColKey = (typeof OPTIONAL_COLS)[number]['key'];

const STATUS_OPTIONS = ['Released', 'Unreleased'];

function num(g: IndexedGame, f: SortField): number | string | null {
  if (f === 'name') return g.name.toLowerCase();
  return (g[f] as number | null | undefined) ?? null;
}

export default function Explorer() {
  const { games, raw } = useDataset();
  const compare = useCompare();
  const navigate = useNavigate();
  usePageTitle('Games');

  const [q, setQ] = useQueryParam('q');
  const { list: tiers, toggle: toggleTier } = useListParam('tier');
  const { list: platforms, toggle: togglePlatform } = useListParam('platform');
  const [status, setStatus] = useQueryParam('status');
  const [genre, setGenre] = useQueryParam('genre');
  const [showcase, setShowcase] = useQueryParam('showcase');
  const [fresh, setFresh] = useQueryParam('fresh');
  const [hideNon, setHideNon] = useQueryParam('steam');
  const [sortRaw, setSortRaw] = useQueryParam('sort', 'dWL.desc');
  const { list: cols, toggle: toggleCol } = useListParam('cols');

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);

  const sort = useMemo<SortState>(() => {
    const [field, dir] = sortRaw.split('.');
    return { field: (field as SortField) || 'dWL', dir: dir === 'asc' ? 'asc' : 'desc' };
  }, [sortRaw]);

  const setSort = (field: SortField) => {
    if (sort.field === field) {
      setSortRaw(`${field}.${sort.dir === 'desc' ? 'asc' : 'desc'}`);
    } else {
      setSortRaw(`${field}.${field === 'name' ? 'asc' : 'desc'}`);
    }
  };

  const showcaseName = showcase
    ? raw?.showcases.find((s) => s.id === showcase)?.name
    : undefined;

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let rows = games.filter((g) => {
      if (query) {
        const hay = `${g.name} ${g.publisher ?? ''} ${g.developer ?? ''} ${(g.tags ?? []).join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (tiers.length && !tiers.includes(g.tier)) return false;
      if (platforms.length && !platforms.some((p) => g.platforms.includes(p))) return false;
      if (status && g.status !== status) return false;
      if (genre && !g.genres?.includes(genre)) return false;
      if (showcaseName && !g.showcases.includes(showcaseName)) return false;
      if (fresh === '1' && !g.fresh) return false;
      if (hideNon === '1' && !g.id) return false;
      return true;
    });

    const { field, dir } = sort;
    const mult = dir === 'asc' ? 1 : -1;
    rows = [...rows].sort((a, b) => {
      const av = num(a, field);
      const bv = num(b, field);
      // nulls always last regardless of direction
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === 'string' || typeof bv === 'string') {
        return mult * String(av).localeCompare(String(bv));
      }
      return mult * (av - bv);
    });
    return rows;
  }, [games, q, tiers, platforms, status, genre, showcaseName, fresh, hideNon, sort]);

  const genreOptions = useMemo(() => {
    const c = new Map<string, number>();
    for (const g of games) for (const x of g.genres ?? []) c.set(x, (c.get(x) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([x]) => x);
  }, [games]);

  // expose current order for game-detail prev/next
  useEffect(() => {
    try {
      sessionStorage.setItem(
        'explorerOrder',
        JSON.stringify(filtered.map((g) => g.slug)),
      );
    } catch {
      /* ignore */
    }
  }, [filtered]);

  const visibleOpt = new Set(cols as OptColKey[]);
  const activeFilterCount =
    (q ? 1 : 0) +
    tiers.length +
    platforms.length +
    (status ? 1 : 0) +
    (genre ? 1 : 0) +
    (showcase ? 1 : 0) +
    (fresh === '1' ? 1 : 0) +
    (hideNon === '1' ? 1 : 0);

  // keep visible columns, drop every filter/sort/search param
  const resetAll = () => {
    const keep = cols.length ? `?cols=${cols.join(',')}` : '';
    navigate(`/games${keep}`, { replace: true });
  };

  return (
    <div className="animate-fade-in space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Games</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="font-semibold text-text tabular">{fmtInt(filtered.length)}</span>{' '}
            of {fmtInt(games.length)} games shown
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadCsv('sgf2026-games.csv', gamesToCsv(filtered))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-muted hover:text-text"
            title="Export current view to CSV"
          >
            <Download size={15} /> <span className="hidden sm:inline">CSV</span>
          </button>
          <div className="relative">
            <button
              onClick={() => setColsOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-muted hover:text-text"
            >
              <Columns3 size={15} /> <span className="hidden sm:inline">Columns</span>
            </button>
            {colsOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setColsOpen(false)} />
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-border bg-bg p-1.5 shadow-xl">
                  {OPTIONAL_COLS.map((c) => (
                    <label
                      key={c.key}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-surface"
                    >
                      <input
                        type="checkbox"
                        checked={visibleOpt.has(c.key)}
                        onChange={() => toggleCol(c.key)}
                        className="accent-accent"
                      />
                      {c.label}
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Search + filter toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, publisher, developer, Steam tag…"
            className="w-full rounded-lg border border-border bg-surface py-2.5 pl-9 pr-9 text-sm outline-none focus:border-accent"
            aria-label="Search games"
          />
          {q && (
            <button
              onClick={() => setQ('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-text"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <button
          onClick={() => setFiltersOpen((o) => !o)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-medium',
            activeFilterCount
              ? 'border-accent bg-accent text-white'
              : 'border-border bg-surface text-muted hover:text-text',
          )}
        >
          <SlidersHorizontal size={15} /> Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-white/25 px-1.5 text-xs">
              {activeFilterCount}
            </span>
          )}
        </button>
        {activeFilterCount > 0 && (
          <button
            onClick={resetAll}
            className="text-sm font-medium text-muted hover:text-text"
          >
            Reset
          </button>
        )}
      </div>

      {/* Filter panel */}
      {filtersOpen && (
        <FilterPanel
          tiers={tiers}
          toggleTier={toggleTier}
          platforms={platforms}
          togglePlatform={togglePlatform}
          status={status}
          setStatus={setStatus}
          genre={genre}
          setGenre={setGenre}
          genres={genreOptions}
          showcase={showcase}
          setShowcase={setShowcase}
          showcases={raw?.showcases ?? []}
          fresh={fresh === '1'}
          setFresh={(v) => setFresh(v ? '1' : '')}
          hideNon={hideNon === '1'}
          setHideNon={(v) => setHideNon(v ? '1' : '')}
        />
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No games match these filters"
          hint="Try removing a filter or clearing your search."
          action={
            <button
              onClick={resetAll}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <DesktopTable
            rows={filtered}
            sort={sort}
            setSort={setSort}
            visibleOpt={visibleOpt}
            compare={compare}
          />
          <MobileList rows={filtered} compare={compare} />
        </>
      )}
    </div>
  );
}

// ---------------- Desktop virtualized table ----------------

const ROW_H = 48;

function DesktopTable({
  rows,
  sort,
  setSort,
  visibleOpt,
  compare,
}: {
  rows: IndexedGame[];
  sort: SortState;
  setSort: (f: SortField) => void;
  visibleOpt: Set<OptColKey>;
  compare: ReturnType<typeof useCompare>;
}) {
  // State-backed ref so the virtualizer re-measures once the scroll element
  // mounts (a plain useRef wouldn't trigger a re-render → empty on first paint).
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const virt = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollEl,
    estimateSize: () => ROW_H,
    overscan: 14,
  });

  const showWl1 = visibleOpt.has('wl1');
  const showF1 = visibleOpt.has('f1');
  const showF13 = visibleOpt.has('f13');
  const showGrowth = visibleOpt.has('growthPct');
  const showStatus = visibleOpt.has('status');
  const showFirst = visibleOpt.has('firstShowcase');
  const showLiftX = visibleOpt.has('liftX');
  const show30 = visibleOpt.has('dWL30');
  const show90 = visibleOpt.has('dWL90');
  const showPace = visibleOpt.has('paceRatio');
  const showGenres = visibleOpt.has('genres');

  return (
    <div className="hidden rounded border-[1.5px] border-text bg-bg md:block">
      <div
        ref={setScrollEl}
        className="h-[68vh] overflow-auto scroll-thin"
        style={{ contain: 'paint' }}
      >
        <table className="w-full min-w-[1180px] text-sm">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="flex w-full items-center border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <th className="w-9 shrink-0 px-2 py-2.5" />
              <th className="min-w-[260px] flex-[3] px-3 py-2.5">Game</th>
              <th className="flex-[2] px-3 py-2.5">Publisher</th>
              <th className="flex-[2] px-3 py-2.5">Platforms</th>
              <SortTh field="numShows" sort={sort} setSort={setSort} className="w-20 shrink-0 text-right">
                # shows
              </SortTh>
              {showStatus && <th className="flex-1 px-3 py-2.5">Status</th>}
              {showFirst && <th className="flex-[2] px-3 py-2.5">First showcase</th>}
              {showGenres && <th className="flex-[2] px-3 py-2.5">Genres</th>}
              {showWl1 && (
                <SortTh field="wl1" sort={sort} setSort={setSort} tip={TIPS.wlBuildup} className="flex-1 text-right">
                  {LABELS.wlBuildup}
                </SortTh>
              )}
              <SortTh field="wl13" sort={sort} setSort={setSort} tip={TIPS.wlAfterglow} className="flex-1 text-right">
                {LABELS.wlAfterglow}
              </SortTh>
              <SortTh field="dWL" sort={sort} setSort={setSort} tip={TIPS.dWL} className="flex-1 text-right">
                dWL
              </SortTh>
              <SortTh field="lift" sort={sort} setSort={setSort} tip={TIPS.lift} className="flex-1 text-right">
                Lift
              </SortTh>
              {showLiftX && (
                <SortTh field="liftX" sort={sort} setSort={setSort} tip={TIPS.liftX} className="flex-1 text-right">
                  × trend
                </SortTh>
              )}
              {show30 && (
                <SortTh field="dWL30" sort={sort} setSort={setSort} tip={TIPS.dWL30} className="flex-1 text-right">
                  +30d
                </SortTh>
              )}
              {show90 && (
                <SortTh field="dWL90" sort={sort} setSort={setSort} tip={TIPS.dWL90} className="flex-1 text-right">
                  +90d
                </SortTh>
              )}
              {showPace && (
                <SortTh field="paceRatio" sort={sort} setSort={setSort} tip={TIPS.paceRatio} className="flex-1 text-right">
                  Pace after
                </SortTh>
              )}
              {showGrowth && (
                <SortTh field="growthPct" sort={sort} setSort={setSort} tip={TIPS.growthPct} className="flex-1 text-right">
                  Growth
                </SortTh>
              )}
              {showF1 && (
                <SortTh field="f1" sort={sort} setSort={setSort} tip={TIPS.folBuildup} className="flex-1 text-right">
                  {LABELS.folBuildup}
                </SortTh>
              )}
              {showF13 && (
                <SortTh field="f13" sort={sort} setSort={setSort} tip={TIPS.folAfterglow} className="flex-1 text-right">
                  {LABELS.folAfterglow}
                </SortTh>
              )}
              <SortTh field="dFollowers" sort={sort} setSort={setSort} tip={TIPS.dFollowers} className="flex-1 text-right">
                dFollowers
              </SortTh>
            </tr>
          </thead>
        </table>
        <div className="min-w-[1180px]" style={{ height: virt.getTotalSize(), position: 'relative' }}>
          <table className="w-full min-w-[1180px] text-sm">
            <tbody>
              {virt.getVirtualItems().map((vi) => {
                const g = rows[vi.index];
                const selected = compare.has(g.slug);
                return (
                  <tr
                    key={g.slug}
                    data-index={vi.index}
                    className="absolute left-0 flex w-full items-center border-b border-border hover:bg-surface"
                    style={{ height: ROW_H, transform: `translateY(${vi.start}px)` }}
                  >
                    <td className="w-9 shrink-0 px-2">
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!selected && compare.full}
                        onChange={() => compare.toggle(g.slug)}
                        className="accent-accent disabled:opacity-30"
                        aria-label={`Compare ${g.name}`}
                      />
                    </td>
                    <td className="min-w-[260px] flex-[3] px-3">
                      <GameLink game={g} />
                    </td>
                    <td className="flex-[2] truncate px-3 text-muted">
                      {g.publisher && g.publisher !== '—' ? g.publisher : '—'}
                    </td>
                    <td className="flex-[2] px-3">
                      <PlatformChips platforms={g.platforms} max={3} />
                    </td>
                    <td className="w-20 shrink-0 px-3 text-right tabular">{g.numShows}</td>
                    {showStatus && (
                      <td className="flex-1 px-3 text-muted">{g.status}</td>
                    )}
                    {showFirst && (
                      <td className="flex-[2] truncate px-3 text-muted">{g.firstShowcase}</td>
                    )}
                    {showGenres && (
                      <td className="flex-[2] truncate px-3 text-muted" title={(g.tags ?? []).join(', ')}>
                        {(g.genres ?? []).join(', ') || '—'}
                      </td>
                    )}
                    {showWl1 && (
                      <td className="flex-1 px-3 text-right tabular text-muted">
                        {fmtInt(g.wl1)}
                      </td>
                    )}
                    <td className="flex-1 px-3 text-right tabular">{fmtInt(g.wl13)}</td>
                    <td className="flex-1 px-3 text-right">
                      <DeltaValue value={g.dWL} />
                    </td>
                    <td className="flex-1 px-3 text-right">
                      <DeltaValue value={g.lift ?? null} />
                    </td>
                    {showLiftX && (
                      <td className="flex-1 px-3 text-right tabular">
                        {g.liftX ? `${g.liftX.toFixed(1)}×` : '—'}
                      </td>
                    )}
                    {show30 && (
                      <td className="flex-1 px-3 text-right">
                        <DeltaValue value={g.dWL30 ?? null} />
                      </td>
                    )}
                    {show90 && (
                      <td className="flex-1 px-3 text-right" title={g.launchedAt ? `Launched ${g.launchedAt}` : undefined}>
                        <DeltaValue value={g.dWL90 ?? null} />
                        {g.launchedAt && <span className="ml-1 text-[10px] text-muted">L</span>}
                      </td>
                    )}
                    {showPace && (
                      <td className="flex-1 px-3 text-right tabular">
                        {g.paceRatio ? `${g.paceRatio.toFixed(1)}×` : '—'}
                      </td>
                    )}
                    {showGrowth && (
                      <td className="flex-1 px-3 text-right">
                        <DeltaValue value={g.growthPct} pct />
                      </td>
                    )}
                    {showF1 && (
                      <td className="flex-1 px-3 text-right tabular text-muted">
                        {fmtInt(g.f1)}
                      </td>
                    )}
                    {showF13 && (
                      <td className="flex-1 px-3 text-right tabular text-muted">
                        {fmtInt(g.f13)}
                      </td>
                    )}
                    <td className="flex-1 px-3 text-right">
                      <DeltaValue value={g.dFollowers} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SortTh({
  field,
  sort,
  setSort,
  className,
  tip,
  children,
}: {
  field: SortField;
  sort: SortState;
  setSort: (f: SortField) => void;
  className?: string;
  tip?: string;
  children: React.ReactNode;
}) {
  const active = sort.field === field;
  return (
    <th className={cn('px-3 py-2.5', className)} title={tip}>
      <button
        onClick={() => setSort(field)}
        className={cn(
          'inline-flex items-center gap-1 uppercase hover:text-text',
          active && 'text-text',
        )}
      >
        {children}
        {active &&
          (sort.dir === 'desc' ? <ChevronDown size={13} /> : <ChevronUp size={13} />)}
      </button>
    </th>
  );
}

// ---------------- Mobile cards ----------------

function MobileList({
  rows,
  compare,
}: {
  rows: IndexedGame[];
  compare: ReturnType<typeof useCompare>;
}) {
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const virt = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollEl,
    estimateSize: () => 92,
    overscan: 10,
  });

  return (
    <div
      ref={setScrollEl}
      className="h-[72vh] overflow-auto scroll-thin md:hidden"
      style={{ contain: 'paint' }}
    >
      <div style={{ height: virt.getTotalSize(), position: 'relative' }}>
        {virt.getVirtualItems().map((vi) => {
          const g = rows[vi.index];
          const selected = compare.has(g.slug);
          return (
            <div
              key={g.slug}
              className="absolute left-0 w-full px-0.5"
              style={{ transform: `translateY(${vi.start}px)`, height: 92 }}
            >
              <div className="m-1 rounded border-[1.5px] border-text bg-bg p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <GameLink game={g} showSteam={false} />
                  </div>
                  <button
                    onClick={() => compare.toggle(g.slug)}
                    disabled={!selected && compare.full}
                    className={cn(
                      'shrink-0 rounded-md border p-1.5',
                      selected
                        ? 'border-accent bg-accent text-white'
                        : 'border-border text-muted disabled:opacity-30',
                    )}
                    aria-label={`Compare ${g.name}`}
                  >
                    <GitCompare size={13} />
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-4 text-sm">
                  <span className="text-muted">
                    dWL <DeltaValue value={g.dWL} />
                  </span>
                  <span className="text-muted">
                    Lift <DeltaValue value={g.lift ?? null} />
                  </span>
                  <span className="ml-auto text-xs text-muted">{g.numShows} shows</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Filter panel ----------------

function FilterPanel({
  tiers,
  toggleTier,
  platforms,
  togglePlatform,
  status,
  setStatus,
  genre,
  setGenre,
  genres,
  showcase,
  setShowcase,
  showcases,
  fresh,
  setFresh,
  hideNon,
  setHideNon,
}: {
  tiers: string[];
  toggleTier: (v: string) => void;
  platforms: string[];
  togglePlatform: (v: string) => void;
  status: string;
  setStatus: (v: string) => void;
  genre: string;
  setGenre: (v: string) => void;
  genres: string[];
  showcase: string;
  setShowcase: (v: string) => void;
  showcases: { id: string; name: string }[];
  fresh: boolean;
  setFresh: (v: boolean) => void;
  hideNon: boolean;
  setHideNon: (v: boolean) => void;
}) {
  return (
    <div className="rounded border-[1.5px] border-text bg-bg p-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Tier
          </p>
          <div className="flex flex-wrap gap-1.5">
            {TIER_ORDER.map((t) => (
              <button key={t} onClick={() => toggleTier(t)}>
                <Pill active={tiers.includes(t)}>
                  <TierBadge tier={t as Tier} className="bg-transparent px-0" />
                </Pill>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Platform
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORM_ORDER.map((p) => (
              <button key={p} onClick={() => togglePlatform(p)}>
                <Pill active={platforms.includes(p)}>{p}</Pill>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Status
          </p>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-border bg-bg px-2.5 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">Any status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Steam genre
          </p>
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="w-full rounded-lg border border-border bg-bg px-2.5 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">Any genre</option>
            {genres.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Showcase
          </p>
          <select
            value={showcase}
            onChange={(e) => setShowcase(e.target.value)}
            className="w-full rounded-lg border border-border bg-bg px-2.5 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">Any showcase</option>
            {showcases.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={fresh}
            onChange={(e) => setFresh(e.target.checked)}
            className="accent-accent"
          />
          Only fresh reveals
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={hideNon}
            onChange={(e) => setHideNon(e.target.checked)}
            className="accent-accent"
          />
          Hide non-Steam
        </label>
      </div>
    </div>
  );
}
