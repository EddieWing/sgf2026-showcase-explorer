import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  title,
  action,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
      <p className="text-base font-semibold">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Pill({
  children,
  active,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
        active
          ? 'border-accent bg-accent text-white'
          : 'border-border bg-surface text-muted hover:text-text',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function TypeBadge({ type }: { type: string | null }) {
  if (!type) return null;
  const map: Record<string, string> = {
    reveal: 'text-[rgb(var(--tier-iii))] bg-[rgb(var(--tier-iii)/0.12)]',
    launch: 'text-positive bg-[rgb(var(--c-positive)/0.12)]',
    date: 'text-[rgb(var(--tier-aa))] bg-[rgb(var(--tier-aa)/0.12)]',
    demo: 'text-[rgb(var(--tier-aa))] bg-[rgb(var(--tier-aa)/0.10)]',
    trailer: 'text-muted bg-surface-2',
    update: 'text-muted bg-surface-2',
    dlc: 'text-muted bg-surface-2',
    hardware: 'text-[rgb(var(--tier-aaa))] bg-[rgb(var(--tier-aaa)/0.12)]',
    other: 'text-muted bg-surface-2',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold capitalize leading-none',
        map[type] ?? 'text-muted bg-surface-2',
      )}
    >
      {type}
    </span>
  );
}
