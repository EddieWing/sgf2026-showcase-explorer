import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { InfoTip } from './SliceTable';

export function StatCard({
  label,
  value,
  sub,
  icon,
  tip,
  className,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  tip?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded border-[1.5px] border-text bg-bg p-4 sm:p-5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">
          {label}
          {tip && <InfoTip tip={tip} className="ml-1" />}
        </span>
        {icon && <span className="text-muted">{icon}</span>}
      </div>
      <div className="mt-2 text-2xl sm:text-3xl font-bold tabular leading-tight">
        {value}
      </div>
      {sub && <div className="mt-1 text-sm text-muted">{sub}</div>}
    </div>
  );
}
