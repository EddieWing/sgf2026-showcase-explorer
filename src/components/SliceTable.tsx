import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { TIER_GROUPS, MIN_N, type Cell, type SliceRow } from '../lib/derive';
import { CORRELATION_NOTE } from '../lib/labels';
import { fmtDelta } from '../lib/format';
import { cn } from '../lib/cn';

/** Small ⓘ next to a label; the definition shows on hover and to screen readers. */
export function InfoTip({ tip, className }: { tip: string; className?: string }) {
  return (
    <span
      className={cn('inline-flex cursor-help align-middle text-muted', className)}
      title={tip}
      aria-label={tip}
      role="img"
    >
      <Info size={13} />
    </span>
  );
}

/** The standing "correlation is not causation" note. */
export function CorrelationNote({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        'rounded border-l-4 border-accent bg-surface px-3 py-2 text-sm leading-relaxed text-muted',
        className,
      )}
    >
      <strong className="text-text">Patterns, not proof.</strong> {CORRELATION_NOTE}
    </p>
  );
}

function CellView({ c, strong }: { c: Cell; strong?: boolean }) {
  if (c.median === null)
    return (
      <span className="text-muted" title={`Only ${c.n} games, fewer than ${MIN_N}`}>
        ·
      </span>
    );
  return (
    <span className="tabular">
      <span className={cn(strong && 'font-semibold', c.median >= 0 ? 'text-positive' : 'text-negative')}>
        {fmtDelta(c.median)}
      </span>{' '}
      <span className="text-xs text-muted">({c.n})</span>
    </span>
  );
}

/** Rows × tier groups, each cell the median lift with its game count. */
export function SliceTable({
  rows,
  rowHeader,
  footnote,
}: {
  rows: SliceRow[];
  rowHeader: string;
  footnote?: ReactNode;
}) {
  return (
    <div>
      <div className="overflow-x-auto rounded border border-border bg-bg">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-3 py-2">{rowHeader}</th>
              <th className="px-3 py-2 text-right">All</th>
              {TIER_GROUPS.map((g) => (
                <th key={g} className="px-3 py-2 text-right">
                  {g}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-border last:border-0">
                <td className="px-3 py-2 font-medium">{r.label}</td>
                <td className="px-3 py-2 text-right">
                  <CellView c={r.all} strong />
                </td>
                {TIER_GROUPS.map((g) => (
                  <td key={g} className="px-3 py-2 text-right">
                    <CellView c={r.groups[g]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        Median lift per game, number of games in brackets. A dot means fewer than {MIN_N} games.
        {footnote && <> {footnote}</>}
      </p>
    </div>
  );
}
