import { useMemo } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { useDataset } from '../data/useDataset';
import { usePageTitle } from '../lib/usePageTitle';
import { BOARDS, boardGames, type BoardKey } from '../lib/derive';
import { GameLink } from '../components/GameLink';
import { DeltaValue } from '../components/DeltaValue';
import { TIPS } from '../lib/labels';
import { fmtInt } from '../lib/format';
import { cn } from '../lib/cn';

const VALID = new Set<string>(BOARDS.map((b) => b.key));

export default function Leaderboards() {
  const { board } = useParams<{ board: string }>();
  const { games } = useDataset();
  const def = BOARDS.find((b) => b.key === board);
  usePageTitle(def ? `${def.title} · Leaderboards` : 'Leaderboards');

  const list = useMemo(
    () => (def ? boardGames(games, def.key as BoardKey) : []),
    [games, def],
  );

  if (!board || !VALID.has(board)) return <Navigate to="/leaderboards/movers" replace />;
  if (!def) return null;

  return (
    <div className="animate-fade-in space-y-5">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Leaderboards</h1>
        <p className="mt-1 text-muted">{def.blurb}</p>
      </header>

      <div className="-mx-4 overflow-x-auto px-4 scroll-thin">
        <div className="flex w-max gap-1.5">
          {BOARDS.map((b) => (
            <Link
              key={b.key}
              to={`/leaderboards/${b.key}`}
              className={cn(
                'whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                b.key === def.key
                  ? 'bg-accent text-white'
                  : 'border border-border bg-surface text-muted hover:text-text',
              )}
            >
              {b.title}
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded border-[1.5px] border-text bg-bg">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface text-left text-xs uppercase tracking-wide text-muted">
              <th className="w-12 px-3 py-2.5 text-right">#</th>
              <th className="px-3 py-2.5">Game</th>
              <th className="hidden px-3 py-2.5 sm:table-cell">Publisher</th>
              {primaryCols(def.key).map((c) => (
                <th key={c.key} className="px-3 py-2.5 text-right" title={c.tip}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((g, i) => (
              <tr
                key={g.slug}
                className="border-b border-border last:border-0 hover:bg-surface"
              >
                <td className="px-3 py-2.5 text-right tabular font-semibold text-muted">
                  {i + 1}
                </td>
                <td className="px-3 py-2.5">
                  <GameLink game={g} />
                </td>
                <td className="hidden max-w-[200px] truncate px-3 py-2.5 text-muted sm:table-cell">
                  {g.publisher && g.publisher !== '—' ? g.publisher : '—'}
                </td>
                {primaryCols(def.key).map((c) => (
                  <td key={c.key} className="px-3 py-2.5 text-right">
                    {c.render(g)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted">No qualifying games.</p>
        )}
      </div>
      <p className="text-xs text-muted">
        {list.length} {list.length === 1 ? 'game' : 'games'} shown.
      </p>
    </div>
  );
}

interface Col {
  key: string;
  label: string;
  tip?: string;
  render: (g: import('../data/types').IndexedGame) => React.ReactNode;
}

function primaryCols(board: BoardKey): Col[] {
  const dWL: Col = { key: 'dWL', label: 'dWL', tip: TIPS.dWL, render: (g) => <DeltaValue value={g.dWL} /> };
  const dF: Col = {
    key: 'dF',
    label: 'dFollowers',
    tip: TIPS.dFollowers,
    render: (g) => <DeltaValue value={g.dFollowers} />,
  };
  const wl13: Col = {
    key: 'wl13',
    label: 'WL afterglow',
    tip: TIPS.wlAfterglow,
    render: (g) => <span className="tabular">{fmtInt(g.wl13)}</span>,
  };
  const growth: Col = {
    key: 'growth',
    label: 'Growth',
    tip: TIPS.growthPct,
    render: (g) => <DeltaValue value={g.growthPct} pct />,
  };
  const shows: Col = {
    key: 'shows',
    label: '# shows',
    render: (g) => <span className="tabular">{g.numShows}</span>,
  };

  switch (board) {
    case 'movers':
      return [dWL, dF];
    case 'momentum':
      return [growth, wl13, dWL];
    case 'followers':
      return [dF, dWL];
    case 'wl':
      return [wl13, dWL];
    case 'shown':
      return [shows, dWL, dF];
    case 'decliners':
      return [dWL, dF];
    default:
      return [dWL];
  }
}
