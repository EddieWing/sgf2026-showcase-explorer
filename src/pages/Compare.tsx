import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X, ExternalLink } from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { useCompare } from '../data/compare';
import { usePageTitle } from '../lib/usePageTitle';
import { TierBadge } from '../components/TierBadge';
import { DeltaValue } from '../components/DeltaValue';
import { PlatformChips } from '../components/PlatformChips';
import { EmptyState } from '../components/ui';
import { fmtInt } from '../lib/format';
import type { IndexedGame } from '../data/types';

interface Row {
  label: string;
  render: (g: IndexedGame) => React.ReactNode;
  best?: (g: IndexedGame) => number | null;
}

const ROWS: Row[] = [
  { label: 'Tier', render: (g) => <TierBadge tier={g.tier} /> },
  { label: 'Status', render: (g) => <span className="text-muted">{g.status}</span> },
  {
    label: 'Publisher',
    render: (g) => (
      <span className="text-muted">{g.publisher && g.publisher !== '—' ? g.publisher : '—'}</span>
    ),
  },
  { label: 'Platforms', render: (g) => <PlatformChips platforms={g.platforms} /> },
  { label: '# showcases', render: (g) => g.numShows, best: (g) => g.numShows },
  { label: 'WL buildup (T−7d)', render: (g) => fmtInt(g.wl1) },
  { label: 'WL afterglow (T+7d)', render: (g) => fmtInt(g.wl13), best: (g) => g.wl13 },
  { label: 'Δ Wishlists', render: (g) => <DeltaValue value={g.dWL} />, best: (g) => g.dWL },
  { label: 'Growth %', render: (g) => <DeltaValue value={g.growthPct} pct />, best: (g) => g.growthPct },
  { label: 'Followers buildup (T−7d)', render: (g) => fmtInt(g.f1) },
  { label: 'Followers afterglow (T+7d)', render: (g) => fmtInt(g.f13), best: (g) => g.f13 },
  {
    label: 'Δ Followers',
    render: (g) => <DeltaValue value={g.dFollowers} />,
    best: (g) => g.dFollowers,
  },
];

export default function Compare() {
  const { bySlug } = useDataset();
  const { ids, setMany, remove, clear } = useCompare();
  const [params, setParams] = useSearchParams();
  usePageTitle('Compare');

  // Seed from a shared URL once, if the store is empty.
  const urlIds = params.get('ids');
  useEffect(() => {
    if (urlIds && ids.length === 0) {
      setMany(urlIds.split(',').filter(Boolean));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlIds]);

  // Keep the URL in sync with the store so the view is shareable.
  useEffect(() => {
    const next = ids.join(',');
    if ((params.get('ids') ?? '') !== next) {
      setParams(next ? { ids: next } : {}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  const gamesList = useMemo(
    () => ids.map((s) => bySlug.get(s)).filter((g): g is IndexedGame => Boolean(g)),
    [ids, bySlug],
  );

  if (gamesList.length === 0) {
    return (
      <div className="animate-fade-in">
        <h1 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Compare</h1>
        <EmptyState
          title="No games selected"
          hint="Pick up to four games (checkboxes in the Games table or the Compare button on a game) to see them side by side."
          action={
            <Link
              to="/games"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white"
            >
              Browse games
            </Link>
          }
        />
      </div>
    );
  }

  // Precompute the winning value per metric row.
  const bestByRow = ROWS.map((r) => {
    if (!r.best) return null;
    const vals = gamesList.map((g) => r.best!(g)).filter((v): v is number => v !== null);
    return vals.length ? Math.max(...vals) : null;
  });

  return (
    <div className="animate-fade-in space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Compare</h1>
        <button onClick={clear} className="text-sm font-medium text-muted hover:text-text">
          Clear all
        </button>
      </header>

      <div className="overflow-x-auto rounded border-[1.5px] border-text bg-bg">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="w-36 px-3 py-3 text-left text-xs uppercase tracking-wide text-muted">
                Metric
              </th>
              {gamesList.map((g) => (
                <th key={g.slug} className="px-3 py-3 text-left align-top">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/games/${g.slug}`}
                      className="font-bold leading-tight hover:text-accent hover:underline"
                    >
                      {g.name}
                    </Link>
                    <button
                      onClick={() => remove(g.slug)}
                      className="shrink-0 text-muted hover:text-negative"
                      aria-label={`Remove ${g.name}`}
                    >
                      <X size={15} />
                    </button>
                  </div>
                  {g.steamUrl && (
                    <a
                      href={g.steamUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-normal text-muted hover:text-accent"
                    >
                      Steam <ExternalLink size={11} />
                    </a>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, ri) => (
              <tr key={r.label} className="border-b border-border last:border-0">
                <td className="px-3 py-2.5 text-xs font-medium uppercase tracking-wide text-muted">
                  {r.label}
                </td>
                {gamesList.map((g) => {
                  const best = bestByRow[ri];
                  const v = r.best ? r.best(g) : null;
                  const isBest =
                    best !== null && v !== null && v === best && gamesList.length > 1;
                  return (
                    <td
                      key={g.slug}
                      className={
                        'px-3 py-2.5 tabular ' + (isBest ? 'font-bold' : '')
                      }
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {r.render(g)}
                        {isBest && (
                          <span className="rounded bg-[rgb(var(--c-positive)/0.14)] px-1 text-[10px] font-semibold text-positive">
                            best
                          </span>
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted">
        Up to four games. “Best” marks the leading value in each numeric row.
      </p>
    </div>
  );
}
