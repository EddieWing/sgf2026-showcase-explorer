import { CheckCircle2, Circle, Sparkles, Ban } from 'lucide-react';
import type { GameStatus } from '../data/types';
import { cn } from '../lib/cn';

export function StatusIcon({ status }: { status: GameStatus }) {
  if (status === 'Released')
    return (
      <span title="Released" className="inline-flex text-positive">
        <CheckCircle2 size={14} aria-label="Released" />
      </span>
    );
  if (status === 'Unreleased')
    return (
      <span title="Unreleased" className="inline-flex text-muted">
        <Circle size={14} aria-label="Unreleased" />
      </span>
    );
  return (
    <span title="Status unknown" className="inline-flex text-muted/60">
      <Circle size={14} aria-label="Status unknown" />
    </span>
  );
}

export function FreshBadge({ className }: { className?: string }) {
  return (
    <span
      title="Fresh reveal — Steam page went live inside the window; buildup baseline = 0"
      className={cn(
        'inline-flex items-center gap-1 rounded-md bg-[rgb(var(--tier-iii)/0.12)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[rgb(var(--tier-iii))]',
        className,
      )}
    >
      <Sparkles size={11} /> Fresh
    </span>
  );
}

export function NotOnSteamBadge({ className }: { className?: string }) {
  return (
    <span
      title="No Steam page — wishlist/follower metrics unavailable"
      className={cn(
        'inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium leading-none text-muted',
        className,
      )}
    >
      <Ban size={11} /> Not on Steam
    </span>
  );
}
