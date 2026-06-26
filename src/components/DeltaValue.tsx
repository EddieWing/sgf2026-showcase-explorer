import { cn } from '../lib/cn';
import { fmtDelta, fmtPct } from '../lib/format';

/** Colored, signed delta. Null -> muted em-dash. Zero -> neutral. */
export function DeltaValue({
  value,
  className,
  pct = false,
}: {
  value: number | null | undefined;
  className?: string;
  pct?: boolean;
}) {
  if (value === null || value === undefined) {
    return <span className={cn('tabular text-muted', className)}>—</span>;
  }
  const tone =
    value > 0 ? 'text-positive' : value < 0 ? 'text-negative' : 'text-muted';
  return (
    <span className={cn('tabular font-medium', tone, className)}>
      {pct ? fmtPct(value) : fmtDelta(value)}
    </span>
  );
}
