import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, ArrowUpDown } from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { usePageTitle } from '../lib/usePageTitle';
import { fmtDate, fmtInt, fmtDelta } from '../lib/format';
import { cn } from '../lib/cn';
import { TIPS } from '../lib/labels';
import { showMedianLift } from '../lib/derive';
import { AccessBadge } from '../components/AccessBadge';
import { InfoTip } from '../components/SliceTable';

type SortKey = 'date' | 'dwl' | 'lift';

export default function Showcases() {
  const { raw, byId } = useDataset();
  usePageTitle('Showcases');
  const [sort, setSort] = useState<SortKey>('date');

  const showcases = useMemo(() => {
    const list = (raw?.showcases ?? []).map((s) => ({ ...s, medianLift: showMedianLift(s, byId) }));
    if (sort === 'date') list.sort((a, b) => a.date.localeCompare(b.date));
    else if (sort === 'lift') list.sort((a, b) => (b.medianLift ?? -Infinity) - (a.medianLift ?? -Infinity));
    else list.sort((a, b) => b.totalDWL - a.totalDWL);
    return list;
  }, [raw, byId, sort]);

  return (
    <div className="animate-fade-in space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Showcases</h1>
          <p className="mt-1 text-muted">
            {showcases.length} shows across the June 2026 season, in broadcast order.
          </p>
        </div>
        <div className="inline-flex overflow-hidden rounded-lg border border-border text-sm">
          <SortTab active={sort === 'date'} onClick={() => setSort('date')}>
            By date
          </SortTab>
          <SortTab active={sort === 'dwl'} onClick={() => setSort('dwl')}>
            <ArrowUpDown size={13} /> Σ dWL
          </SortTab>
          <SortTab active={sort === 'lift'} onClick={() => setSort('lift')}>
            <ArrowUpDown size={13} /> Median lift
          </SortTab>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {showcases.map((s) => (
          <Link
            key={s.id}
            to={`/showcases/${s.id}`}
            className="group flex flex-col rounded border-[1.5px] border-text bg-bg p-4 transition-colors hover:border-accent"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-bold leading-tight group-hover:text-accent">{s.name}</h2>
              {s.recording && (
                <span
                  className="shrink-0 text-muted group-hover:text-accent"
                  title="Recording available"
                >
                  <Play size={15} />
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
              {fmtDate(s.date)}
              <AccessBadge terms={s.terms} />
            </p>

            <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
              <Stat label="Games" value={fmtInt(s.games)} />
              <Stat label="Σ dWL" value={fmtDelta(s.totalDWL)} positive={s.totalDWL >= 0} />
              <Stat label="Median lift" value={fmtDelta(s.medianLift)} />
            </dl>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
              <span>
                Hit rate <InfoTip tip={TIPS.hitRate} />{' '}
                <span className="font-semibold text-text">{Math.round(s.hitRate * 100)}%</span>
              </span>
              <span className="truncate pl-2" title={s.topMover}>
                Top: <span className="font-medium text-text">{s.topMover}</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function SortTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-1 px-3 py-1.5 font-medium transition-colors',
        active ? 'bg-accent text-white' : 'text-muted hover:text-text',
      )}
    >
      {children}
    </button>
  );
}

function Stat({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-muted">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 font-semibold tabular',
          positive === undefined ? '' : positive ? 'text-positive' : 'text-negative',
        )}
      >
        {value}
      </dd>
    </div>
  );
}
