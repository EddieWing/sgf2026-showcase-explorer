import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Sparkles,
  GitCompare,
  Calendar,
} from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { useCompare } from '../data/compare';
import { usePageTitle } from '../lib/usePageTitle';
import { rankMap } from '../lib/derive';
import { StatCard } from '../components/StatCard';
import { Card, SectionHeading, TypeBadge } from '../components/ui';
import { TierBadge } from '../components/TierBadge';
import { DeltaValue } from '../components/DeltaValue';
import { PlatformChips } from '../components/PlatformChips';
import { StatusIcon, NotOnSteamBadge } from '../components/Badges';
import { WindowExplainer } from '../components/WindowExplainer';
import { fmtDate, fmtInt, windowDates } from '../lib/format';
import { cn } from '../lib/cn';
import type { IndexedGame } from '../data/types';
import { TIPS } from '../lib/labels';
import { WishlistCurve } from '../components/charts/WishlistCurve';

export default function GameDetail() {
  const { id } = useParams();
  const { bySlug, games, showcaseByName } = useDataset();
  const compare = useCompare();
  const game = id ? bySlug.get(id) : undefined;
  usePageTitle(game?.name);

  const ranks = useMemo(() => {
    if (!game) return [];
    const out: { label: string; rank: number; to: string }[] = [];
    const boards = [
      { key: 'movers', label: 'dWL', path: 'movers' },
      { key: 'momentum', label: 'momentum', path: 'momentum' },
      { key: 'followers', label: 'followers', path: 'followers' },
      { key: 'wl', label: 'wishlist size', path: 'wl' },
    ] as const;
    for (const b of boards) {
      const r = rankMap(games, b.key).get(game.slug);
      if (r) out.push({ label: b.label, rank: r, to: `/leaderboards/${b.path}` });
    }
    return out;
  }, [game, games]);

  const prevNext = useMemo(() => {
    if (!game) return { prev: null as string | null, next: null as string | null };
    try {
      const order: string[] = JSON.parse(sessionStorage.getItem('explorerOrder') ?? '[]');
      const i = order.indexOf(game.slug);
      if (i === -1) return { prev: null, next: null };
      return {
        prev: i > 0 ? order[i - 1] : null,
        next: i < order.length - 1 ? order[i + 1] : null,
      };
    } catch {
      return { prev: null, next: null };
    }
  }, [game]);

  if (!game) {
    return (
      <div className="py-20 text-center">
        <p className="font-semibold">Game not found.</p>
        <Link to="/games" className="mt-3 inline-block text-accent hover:underline">
          ← Back to all games
        </Link>
      </div>
    );
  }

  const selected = compare.has(game.slug);
  const win = windowDates(game.date);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/games"
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-text"
        >
          <ArrowLeft size={14} /> All games
        </Link>
        <div className="flex items-center gap-1.5">
          <PrevNextLink slug={prevNext.prev} dir="prev" bySlug={bySlug} />
          <PrevNextLink slug={prevNext.next} dir="next" bySlug={bySlug} />
        </div>
      </div>

      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusIcon status={game.status} />
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {game.name}
            </h1>
            <TierBadge tier={game.tier} />
            {!game.id && <NotOnSteamBadge />}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {game.developer && <span>{game.developer}</span>}
            {game.publisher && game.publisher !== '—' && (
              <span>· {game.publisher}</span>
            )}
            <span className="inline-flex items-center gap-1" title="Show date (T) — the metric window is T ±7 days">
              <Calendar size={13} /> Show date (T): {fmtDate(game.date)}
            </span>
          </p>
          <div className="mt-3">
            <PlatformChips platforms={game.platforms} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => compare.toggle(game.slug)}
            disabled={!selected && compare.full}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium',
              selected
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-surface text-muted hover:text-text disabled:opacity-40',
            )}
          >
            <GitCompare size={15} /> {selected ? 'In compare' : 'Compare'}
          </button>
          {game.steamUrl && (
            <a
              href={game.steamUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            >
              View on Steam <ExternalLink size={14} />
            </a>
          )}
        </div>
      </header>

      {game.id &&
        (game.fresh ? (
          <div className="flex items-start gap-2 rounded-xl border border-[rgb(var(--tier-iii)/0.4)] bg-[rgb(var(--tier-iii)/0.08)] px-4 py-3 text-sm">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-[rgb(var(--tier-iii))]" />
            <span>
              <strong>Fresh reveal.</strong> The Steam page went live inside this window, so
              the buildup baseline is 0 and dWL is the game’s entire wishlist at T+7d.
            </span>
          </div>
        ) : (
          <div className="rounded border border-border bg-bg px-4 py-3 text-sm text-muted">
            <strong className="text-text">Window:</strong> {win.start} → {win.end}, centred on
            its {game.firstShowcase} showcase on {win.center}.
          </div>
        ))}

      {game.id && <WindowExplainer caption={false} />}

      {/* Metrics */}
      {game.id ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard label="WL · buildup (T−7d)" value={fmtInt(game.wl1)} />
            <StatCard label="WL · afterglow (T+7d)" value={fmtInt(game.wl13)} />
            <StatCard
              label="Δ Wishlists"
              value={<DeltaValue value={game.dWL} />}
              sub={
                game.growthPct !== null ? (
                  <DeltaValue value={game.growthPct} pct />
                ) : (
                  'base too small for %'
                )
              }
            />
            <StatCard label="Followers · buildup (T−7d)" value={fmtInt(game.f1)} />
            <StatCard label="Followers · afterglow (T+7d)" value={fmtInt(game.f13)} />
            <StatCard label="Δ Followers" value={<DeltaValue value={game.dFollowers} />} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TwoPoint
              label="Wishlists"
              a={game.wl1}
              b={game.wl13}
              aLabel="buildup"
              bLabel="afterglow"
              delta={game.dWL}
            />
            <TwoPoint
              label="Followers"
              a={game.f1}
              b={game.f13}
              aLabel="buildup"
              bLabel="afterglow"
              delta={game.dFollowers}
            />
          </div>

          {game.lift !== undefined && (
            <section className="space-y-3">
              <SectionHeading title="Against trend, and after the window" />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <StatCard
                  label="Lift"
                  tip={TIPS.lift}
                  value={<DeltaValue value={game.lift} />}
                  sub={game.liftX ? `${game.liftX.toFixed(1)}× the pre-show trend` : game.fresh ? 'fresh reveal, no trend' : 'trend too small to compare'}
                />
                <StatCard
                  label="Pre-show pace"
                  tip={TIPS.baseRate}
                  value={fmtInt(game.baseRate)}
                  sub="wishlists a day"
                />
                <StatCard label="dWL +30d" tip={TIPS.dWL30} value={<DeltaValue value={game.dWL30 ?? null} />} sub="vs T−7" />
                <StatCard
                  label="dWL +90d"
                  tip={TIPS.dWL90}
                  value={<DeltaValue value={game.dWL90 ?? null} />}
                  sub={game.launchedAt ? `launched ${fmtDate(game.launchedAt)}` : 'vs T−7'}
                />
                <StatCard
                  label="Pace after"
                  tip={TIPS.paceRatio}
                  value={game.paceRatio ? `${game.paceRatio.toFixed(1)}×` : '—'}
                  sub={game.pacePost !== undefined ? `${fmtInt(game.pacePost)} a day, T+7 → T+30` : undefined}
                />
              </div>
              <Card>
                <p className="mb-2 text-sm text-muted">
                  Weekly wishlists around the show. The shaded band is the ±7-day window, the dashed
                  line is where the pre-show trend would have gone.
                </p>
                <WishlistCurve game={game} />
              </Card>
              {(game.tags?.length ?? 0) > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="mr-1 font-semibold uppercase tracking-wide text-muted">Steam tags</span>
                  {game.tags!.map((t) => (
                    <Link
                      key={t}
                      to={`/games?q=${encodeURIComponent(t)}`}
                      className="rounded-full border border-border px-2 py-0.5 hover:border-accent hover:text-accent"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <Card className="text-sm text-muted">
          No Steam page for this title, so wishlist and follower metrics aren’t available.
        </Card>
      )}

      <Card className="text-[15px] leading-relaxed">{game.insight}</Card>

      {ranks.length > 0 && (
        <section>
          <SectionHeading title="Leaderboard ranks" />
          <div className="flex flex-wrap gap-2">
            {ranks.map((r) => (
              <Link
                key={r.label}
                to={r.to}
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm hover:border-accent"
              >
                <span className="font-bold tabular">#{r.rank}</span>{' '}
                <span className="text-muted">by {r.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeading title={`Showcases · ${game.numShows}`} />
        <div className="space-y-2">
          {game.showcases.map((name) => {
            const sc = showcaseByName.get(name);
            const item = sc?.lineup.find((l) => l.gameId === game.id);
            return (
              <div
                key={name}
                className="rounded border border-border bg-bg p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {sc ? (
                    <Link
                      to={`/showcases/${sc.id}`}
                      className="font-semibold hover:text-accent hover:underline"
                    >
                      {name}
                    </Link>
                  ) : (
                    <span className="font-semibold">{name}</span>
                  )}
                  {item?.type && <TypeBadge type={item.type} />}
                  {sc && <span className="text-xs text-muted">{fmtDate(sc.date)}</span>}
                </div>
                {item?.announcement && (
                  <p className="mt-1 text-sm text-muted">{item.announcement}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function PrevNextLink({
  slug,
  dir,
  bySlug,
}: {
  slug: string | null;
  dir: 'prev' | 'next';
  bySlug: Map<string, IndexedGame>;
}) {
  const g = slug ? bySlug.get(slug) : null;
  if (!g)
    return (
      <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-sm text-muted opacity-40">
        {dir === 'prev' ? <ArrowLeft size={14} /> : null}
        {dir === 'prev' ? 'Prev' : 'Next'}
        {dir === 'next' ? <ArrowRight size={14} /> : null}
      </span>
    );
  return (
    <Link
      to={`/games/${g.slug}`}
      className="inline-flex max-w-[140px] items-center gap-1 truncate rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-muted hover:text-text"
      title={g.name}
    >
      {dir === 'prev' && <ArrowLeft size={14} />}
      <span className="truncate">{dir === 'prev' ? 'Prev' : 'Next'}</span>
      {dir === 'next' && <ArrowRight size={14} />}
    </Link>
  );
}

function TwoPoint({
  label,
  a,
  b,
  aLabel,
  bLabel,
  delta,
}: {
  label: string;
  a: number | null;
  b: number | null;
  aLabel: string;
  bLabel: string;
  delta: number | null;
}) {
  const lo = Math.min(a ?? 0, b ?? 0);
  const hi = Math.max(a ?? 0, b ?? 0, 1);
  const span = hi - lo || 1;
  const pa = ((((a ?? 0) - lo) / span) * 100).toFixed(1);
  const pb = ((((b ?? 0) - lo) / span) * 100).toFixed(1);
  const up = (delta ?? 0) >= 0;
  return (
    <Card>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
        <DeltaValue value={delta} />
      </div>
      <div className="relative mx-12 mt-6 h-10">
        <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-border" />
        <Dot pos={pa} label={aLabel} value={a} muted />
        <Dot pos={pb} label={bLabel} value={b} tone={up ? 'pos' : 'neg'} />
      </div>
    </Card>
  );
}

function Dot({
  pos,
  label,
  value,
  muted,
  tone,
}: {
  pos: string;
  label: string;
  value: number | null;
  muted?: boolean;
  tone?: 'pos' | 'neg';
}) {
  return (
    <div
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-center"
      style={{ left: `${pos}%` }}
    >
      <div
        className={cn(
          'mx-auto h-3 w-3 rounded-full ring-2 ring-bg',
          muted ? 'bg-muted' : tone === 'neg' ? 'bg-negative' : 'bg-positive',
        )}
      />
      <div className="mt-1 whitespace-nowrap text-[10px] text-muted">
        {label}
        <span className="ml-1 font-semibold text-text tabular">{fmtInt(value)}</span>
      </div>
    </div>
  );
}
