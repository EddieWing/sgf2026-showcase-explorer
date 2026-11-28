import type { ShowcaseTerms } from '../data/types';
import { cn } from '../lib/cn';

const LABEL: Record<string, string> = {
  'open-call': 'Open call',
  paid: 'Paid',
  invite: 'Invite',
  'first-party': 'First-party',
  unknown: 'Not public',
};

/** How a game gets into the show: open call, paid placement, first-party, or not public. */
export function AccessBadge({ terms, className }: { terms?: ShowcaseTerms | null; className?: string }) {
  const access = terms?.access ?? 'unknown';
  const tip = [terms?.fee, terms?.notes].filter(Boolean).join(' · ') || 'Terms not found in public sources';
  return (
    <span
      title={tip}
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
        access === 'unknown' ? 'border-border text-muted' : 'border-text text-text',
        access === 'paid' && 'border-negative text-negative',
        className,
      )}
    >
      {LABEL[access] ?? access}
    </span>
  );
}

/** Full terms block for a showcase page. */
export function TermsBlock({ terms }: { terms?: ShowcaseTerms | null }) {
  const access = terms?.access ?? 'unknown';
  return (
    <div className="space-y-1.5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <AccessBadge terms={terms} />
        {terms?.year && <span className="text-xs text-muted">as of {terms.year}</span>}
      </div>
      <p className={cn(terms?.fee ? 'text-text' : 'text-muted')}>
        {terms?.fee ??
          (access === 'first-party'
            ? 'Platform holder show. Partners are invited, there is no public submission.'
            : 'Fee not published.')}
      </p>
      {terms?.notes && <p className="text-muted">{terms.notes}</p>}
      {terms?.source && (
        <a href={terms.source} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
          Source ↗
        </a>
      )}
    </div>
  );
}
