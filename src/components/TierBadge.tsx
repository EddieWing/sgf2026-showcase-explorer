import type { Tier } from '../data/types';
import { cn } from '../lib/cn';

const STYLE: Record<Tier, string> = {
  Indie: 'text-[rgb(var(--tier-indie))] bg-[rgb(var(--tier-indie)/0.12)]',
  III: 'text-[rgb(var(--tier-iii))] bg-[rgb(var(--tier-iii)/0.12)]',
  AA: 'text-[rgb(var(--tier-aa))] bg-[rgb(var(--tier-aa)/0.12)]',
  AAA: 'text-[rgb(var(--tier-aaa))] bg-[rgb(var(--tier-aaa)/0.14)]',
};

export function TierBadge({ tier, className }: { tier: Tier; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-none',
        STYLE[tier],
        className,
      )}
    >
      {tier}
    </span>
  );
}
