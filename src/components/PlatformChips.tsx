import { cn } from '../lib/cn';

export function PlatformChips({
  platforms,
  className,
  max,
}: {
  platforms: string[];
  className?: string;
  max?: number;
}) {
  const shown = max ? platforms.slice(0, max) : platforms;
  const extra = max ? platforms.length - shown.length : 0;
  return (
    <span className={cn('inline-flex flex-wrap gap-1', className)}>
      {shown.map((p) => (
        <span
          key={p}
          className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-muted leading-none"
        >
          {p}
        </span>
      ))}
      {extra > 0 && (
        <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-muted leading-none">
          +{extra}
        </span>
      )}
    </span>
  );
}
