import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, TrendingUp } from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { usePageTitle } from '../lib/usePageTitle';
import {
  boardGames,
  byTier,
  highlights,
  kpis,
  median,
} from '../lib/derive';
import { TIPS } from '../lib/labels';
import { StatCard } from '../components/StatCard';
import { Card, SectionHeading } from '../components/ui';
import { TierBadge } from '../components/TierBadge';
import { WindowExplainer } from '../components/WindowExplainer';
import { BarRowChart } from '../components/charts/BarRowChart';
import { VBarChart } from '../components/charts/VBarChart';
import { fmtInt, fmtDelta } from '../lib/format';

const TIER_COLORS: Record<string, string> = {
  Indie: '#6B7280',
  III: '#8b5cf6',
  AA: '#3b82f6',
  AAA: '#1F2A44',
};

export default function Overview() {
  const ds = useDataset();
  const { games, raw } = ds;
  const navigate = useNavigate();
  usePageTitle();

  const k = useMemo(() => kpis(ds.raw!, games), [ds.raw, games]);
  const movers = useMemo(() => boardGames(games, 'movers').slice(0, 10), [games]);
  const tiers = useMemo(() => byTier(games), [games]);
  const cards = useMemo(() => highlights(games).slice(0, 6), [games]);
  const medLift = useMemo(
    () => median(games.map((g) => g.lift).filter((x): x is number => typeof x === 'number')),
    [games],
  );
  const topShows = useMemo(
    () =>
      [...(raw?.showcases ?? [])]
        .sort((a, b) => b.totalDWL - a.totalDWL)
        .slice(0, 8),
    [raw],
  );

  return (
    <div className="animate-fade-in space-y-8">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-accent">
          Summer Game Fest 2026
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Showcase Explorer
          </h1>
          <span className="hand-note" aria-hidden="true">what a slot is worth</span>
        </div>
        <p className="mt-3 text-lg text-muted">
          For every game shown across {raw?.meta.showcaseCount} June-2026 showcases, how its{' '}
          <strong className="font-semibold text-text">wishlists and followers moved in the
          week before and the week after its reveal</strong> — the cumulative buildup +
          afterglow effect of the showcase and the marketing around it.
        </p>
        <p className="mt-1 text-xs text-muted">
          Modeled Gamalytic estimates · directional, not official Valve numbers.
        </p>
      </header>

      <WindowExplainer />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Total games" value={fmtInt(k.totalGames)} />
        <StatCard label="On Steam" value={fmtInt(k.onSteam)} />
        <StatCard
          label="Σ dWL"
          value={<span className="text-positive">{fmtDelta(k.sumDWL)}</span>}
          sub="wishlists gained"
        />
        <StatCard
          label="Σ dFollowers"
          value={<span className="text-positive">{fmtDelta(k.sumDFollowers)}</span>}
          sub="followers gained"
        />
        <StatCard
          label="Median lift"
          tip={TIPS.lift}
          value={<span className="text-positive">{fmtDelta(medLift)}</span>}
          sub={
            <Link to="/insights" className="text-accent hover:underline">
              above trend, per game →
            </Link>
          }
        />
        <StatCard label="Showcases" value={fmtInt(k.showcases)} />
      </div>

      {/* Highlights */}
      <section>
        <SectionHeading title="Highlights" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((h) => (
            <Link
              key={h.label}
              to={`/games/${h.game.slug}`}
              className="group rounded border-[1.5px] border-text bg-bg p-4 transition-colors hover:border-accent"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
                <TrendingUp size={13} /> {h.label}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="truncate font-bold group-hover:text-accent">
                  {h.game.name}
                </span>
                <TierBadge tier={h.game.tier} />
              </div>
              <div className="mt-1 text-2xl font-extrabold tabular">{h.valueText}</div>
              {h.note && <div className="text-xs text-muted">{h.note}</div>}
            </Link>
          ))}
        </div>
      </section>

      {/* Top movers */}
      <Card>
        <SectionHeading
          title="Top 10 movers"
          action={
            <Link
              to="/leaderboards/movers"
              className="text-sm font-medium text-accent hover:underline"
            >
              See all 100 →
            </Link>
          }
        />
        <BarRowChart
          rows={movers.map((g) => ({
            label: g.name.length > 24 ? g.name.slice(0, 23) + '…' : g.name,
            value: g.dWL ?? 0,
            tooltip: 'dWL',
            onClick: () => navigate(`/games/${g.slug}`),
          }))}
          barColor="#10b981"
          valueFormatter={fmtDelta}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* dWL by tier */}
        <Card>
          <SectionHeading
            title="dWL by tier"
            action={
              <Link to="/insights" className="text-sm font-medium text-accent hover:underline">
                Insights →
              </Link>
            }
          />
          <VBarChart
            rows={tiers.map((t) => ({
              label: t.tier,
              value: t.totalDWL,
              color: TIER_COLORS[t.tier],
            }))}
            valueName="Σ dWL"
          />
        </Card>

        {/* Top showcases */}
        <Card>
          <SectionHeading
            title="Top showcases by Σ dWL"
            action={
              <Link to="/showcases" className="text-sm font-medium text-accent hover:underline">
                All shows →
              </Link>
            }
          />
          <BarRowChart
            rows={topShows.map((s) => ({
              label: s.name.length > 22 ? s.name.slice(0, 21) + '…' : s.name,
              value: s.totalDWL,
              tooltip: 'Σ dWL',
              onClick: () => navigate(`/showcases/${s.id}`),
            }))}
            barColor="#3b82f6"
            valueFormatter={fmtDelta}
          />
        </Card>
      </div>

      <div className="flex justify-center pt-2">
        <Link
          to="/games"
          className="inline-flex items-center gap-2 rounded border border-text bg-text px-6 py-3 text-base font-semibold text-white transition-colors hover:border-accent hover:bg-accent"
        >
          Explore all {fmtInt(k.totalGames)} games <ArrowRight size={18} />
        </Link>
      </div>
    </div>
  );
}
