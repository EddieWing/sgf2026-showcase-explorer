import { cn } from '../lib/cn';

/**
 * Compact timeline explaining the per-game ±7-day metric window:
 *
 *   T−7d ─────────●───────── T+7d
 *   buildup     SHOW (T)    afterglow
 */
export function WindowExplainer({
  className,
  caption = true,
}: {
  className?: string;
  caption?: boolean;
}) {
  return (
    <div className={cn('rounded-xl border border-border bg-surface-2 p-4', className)}>
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between text-xs font-semibold text-muted">
          <span>T−7d</span>
          <span className="text-accent">SHOW · T</span>
          <span>T+7d</span>
        </div>
        <div className="relative my-2 h-1.5">
          <div className="absolute inset-y-0 left-0 right-1/2 rounded-l-full bg-gradient-to-r from-[rgb(var(--tier-aa)/0.35)] to-[rgb(var(--tier-aa)/0.7)]" />
          <div className="absolute inset-y-0 left-1/2 right-0 rounded-r-full bg-gradient-to-r from-positive/70 to-positive/35" />
          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-bg" />
        </div>
        <div className="flex items-center justify-between text-[11px] font-medium">
          <span className="text-[rgb(var(--tier-aa))]">buildup</span>
          <span className="text-positive">afterglow</span>
        </div>
      </div>
      {caption && (
        <p className="mt-3 text-center text-xs leading-relaxed text-muted">
          Each game is measured over its own 14-day window centred on its showcase date{' '}
          <strong className="text-text">T</strong>: 7 days of{' '}
          <strong className="text-text">buildup</strong> (T−7d) through 7 days of{' '}
          <strong className="text-text">afterglow</strong> (T+7d).{' '}
          <strong className="text-text">dWL / dFollowers</strong> = the change across that
          window.
        </p>
      )}
    </div>
  );
}
