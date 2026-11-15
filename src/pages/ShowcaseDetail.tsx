import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Play, ArrowLeft } from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { usePageTitle } from '../lib/usePageTitle';
import { StatCard } from '../components/StatCard';
import { Card, SectionHeading, TypeBadge } from '../components/ui';
import { DeltaValue } from '../components/DeltaValue';
import { BarRowChart } from '../components/charts/BarRowChart';
import { fmtDate, fmtDelta, fmtInt } from '../lib/format';
import { cn } from '../lib/cn';
import { TIPS } from '../lib/labels';
import { showMedianLift } from '../lib/derive';
import { TermsBlock } from '../components/AccessBadge';
import type { IndexedGame } from '../data/types';

export default function ShowcaseDetail() {
  const { id } = useParams();
  const { showcaseById, byId } = useDataset();
  const navigate = useNavigate();
  const show = id ? showcaseById.get(id) : undefined;
  usePageTitle(show?.name);

  const rows = useMemo(() => {
    if (!show) return [];
    return show.lineup.map((item) => ({
      item,
      game: item.gameId ? byId.get(item.gameId) ?? null : null,
    }));
  }, [show, byId]);

  const topMovers = useMemo(() => {
    return rows
      .filter((r) => r.game && (r.game.dWL ?? 0) > 0)
      .sort((a, b) => (b.game!.dWL ?? 0) - (a.game!.dWL ?? 0))
      .slice(0, 8)
      .map((r) => ({
        label: r.game!.name.length > 22 ? r.game!.name.slice(0, 21) + '…' : r.game!.name,
        value: r.game!.dWL ?? 0,
        tooltip: 'dWL',
        onClick: () => navigate(`/games/${r.game!.slug}`),
      }));
  }, [rows, navigate]);

  const medianLift = useMemo(() => (show ? showMedianLift(show, byId) : null), [show, byId]);

  if (!show) {
    return (
      <div className="py-20 text-center">
        <p className="font-semibold">Showcase not found.</p>
        <Link to="/showcases" className="mt-3 inline-block text-accent hover:underline">
          ← All showcases
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <Link
        to="/showcases"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-text"
      >
        <ArrowLeft size={14} /> All showcases
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{show.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">
            <span>{fmtDate(show.date)}</span>
            {show.orderConf && (
              <span
                className="rounded bg-surface-2 px-1.5 py-0.5 text-xs"
                title="Confidence in broadcast ordering"
              >
                {show.orderConf} order
              </span>
            )}
          </p>
        </div>
        {show.recording && (
          <a
            href={show.recording}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            <Play size={15} /> Watch recording
          </a>
        )}
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <StatCard label="Games" value={fmtInt(show.games)} sub={`${show.onSteam} on Steam`} />
        <StatCard
          label="Σ dWL"
          value={<DeltaValue value={show.totalDWL} />}
          sub="wishlists"
        />
        <StatCard
          label="Σ dFollowers"
          value={<DeltaValue value={show.totalDFollowers} />}
          sub="followers"
        />
        <StatCard label="Avg dWL" value={fmtInt(show.avgDWL)} sub="per game" />
        <StatCard
          label="Median lift"
          value={<DeltaValue value={medianLift} />}
          sub="above trend, per game"
          tip={TIPS.medianLift}
        />
        <StatCard
          label="Hit rate"
          value={`${Math.round(show.hitRate * 100)}%`}
          sub="games with ≥ 1,000 dWL"
          tip={TIPS.hitRate}
        />
      </div>

      <Card>
        <SectionHeading title="How games get in" />
        <TermsBlock terms={show.terms} />
      </Card>

      {topMovers.length > 0 && (
        <Card>
          <SectionHeading title="Top movers in this show" />
          <BarRowChart rows={topMovers} barColor="#10b981" valueFormatter={fmtDelta} />
        </Card>
      )}

      <section>
        <SectionHeading title={`Lineup · ${show.lineup.length} segments`} />
        <div className="overflow-x-auto rounded border-[1.5px] border-text bg-bg">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface text-left text-xs uppercase tracking-wide text-muted">
                <th className="w-10 px-3 py-2.5 text-right">#</th>
                <th className="px-3 py-2.5">Game</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="hidden px-3 py-2.5 md:table-cell">Announcement</th>
                <th className="px-3 py-2.5 text-right" title={TIPS.dWL}>dWL</th>
                <th className="px-3 py-2.5 text-right" title={TIPS.lift}>Lift</th>
                <th className="px-3 py-2.5 text-right">dFollowers</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ item, game }) => (
                <LineupRow key={item.order} order={item.order} game={game} item={item} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function LineupRow({
  order,
  game,
  item,
}: {
  order: number;
  game: IndexedGame | null;
  item: { name: string; type: string | null; announcement: string | null };
}) {
  const isReveal = item.type === 'reveal' || item.type === 'launch';
  return (
    <tr
      className={cn(
        'border-b border-border last:border-0 align-top',
        isReveal ? 'bg-[rgb(var(--tier-iii)/0.05)]' : 'hover:bg-surface',
      )}
    >
      <td className="px-3 py-2.5 text-right tabular text-muted">{order}</td>
      <td className="px-3 py-2.5">
        {game ? (
          <Link
            to={`/games/${game.slug}`}
            className="font-medium hover:text-accent hover:underline"
          >
            {game.name}
          </Link>
        ) : (
          <span className="font-medium">
            {item.name}
            <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">
              not on Steam
            </span>
          </span>
        )}
      </td>
      <td className="px-3 py-2.5">
        <TypeBadge type={item.type} />
      </td>
      <td className="hidden max-w-md px-3 py-2.5 text-muted md:table-cell">
        {item.announcement ?? '—'}
      </td>
      <td className="px-3 py-2.5 text-right">
        <DeltaValue value={game?.dWL ?? null} />
      </td>
      <td className="px-3 py-2.5 text-right">
        <DeltaValue value={game?.lift ?? null} />
      </td>
      <td className="px-3 py-2.5 text-right">
        <DeltaValue value={game?.dFollowers ?? null} />
      </td>
    </tr>
  );
}
