import { Download, ExternalLink } from 'lucide-react';
import { useDataset } from '../data/useDataset';
import { Card } from '../components/ui';
import { TierBadge } from '../components/TierBadge';
import { WindowExplainer } from '../components/WindowExplainer';
import { usePageTitle } from '../lib/usePageTitle';
import type { Tier } from '../data/types';
import { GLOSSARY } from '../lib/labels';
import { CorrelationNote } from '../components/SliceTable';

export default function About() {
  const { raw } = useDataset();
  usePageTitle('About & Methodology');
  if (!raw) return null;
  const { meta } = raw;

  return (
    <div className="animate-fade-in max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          About this dataset
        </h1>
        <p className="mt-2 text-muted">{meta.title}</p>
      </header>

      <Card>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <Meta label="Coverage" value={meta.coverageWindow} />
          <Meta label="Games" value={meta.totalGames.toLocaleString('en-US')} />
          <Meta label="On Steam" value={meta.onSteam.toLocaleString('en-US')} />
          <Meta label="Showcases" value={String(meta.showcaseCount)} />
        </dl>
      </Card>

      <section>
        <h2 className="mb-2 text-lg font-bold">How the window works</h2>
        <Card className="space-y-4">
          <WindowExplainer />
          <p className="text-sm leading-relaxed text-muted">{meta.windowDefinition}</p>
          <ul className="space-y-2 text-sm leading-relaxed">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                The window is <strong className="text-text">per game</strong>, centred on its
                first-show date <strong className="text-text">T</strong> — not a single fixed
                calendar window.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                <strong className="text-text">Buildup</strong> (T−7d) captures the pre-show
                hype and announcements; <strong className="text-text">afterglow</strong>{' '}
                (T+7d) captures the post-show tail.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                Established pages use real daily history; fresh reveals (page created inside
                the window) start from a baseline of 0.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                Every show ran Jun 1–9 and data runs through Jun 17, so each game’s T+7d
                (max Jun 16) is fully covered.
              </span>
            </li>
          </ul>
        </Card>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Metrics</h2>
        <Card>
          <dl className="space-y-3 text-sm leading-relaxed">
            {GLOSSARY.map((g) => (
              <div key={g.term} className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-4">
                <dt className="font-semibold">{g.term}</dt>
                <dd className="text-muted">{g.text}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Correlation is not causation</h2>
        <CorrelationNote />
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Methodology</h2>
        <Card>
          <ul className="space-y-2 text-sm leading-relaxed">
            {meta.methodology.map((m, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Tier legend</h2>
        <Card>
          <dl className="space-y-3">
            {Object.entries(meta.tierLegend).map(([tier, desc]) => (
              <div key={tier} className="flex items-center gap-3 text-sm">
                <TierBadge tier={tier as Tier} />
                <span className="text-muted">{desc}</span>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Reading the numbers</h2>
        <Card className="space-y-3 text-sm leading-relaxed text-muted">
          <p>
            <strong className="text-text">Fresh reveals.</strong> When a Steam page went live
            inside a game’s window, its buildup baseline is 0 — so the “change” equals the
            entire wishlist at afterglow (T+7d). These are flagged, not presented as steady
            growth.
          </p>
          <p>
            <strong className="text-text">Not on Steam.</strong> About 50 titles have no
            Steam page; wishlist and follower metrics are unavailable and excluded from
            sums and averages.
          </p>
          <p>
            <strong className="text-text">Campaign view.</strong> A game shown in several
            showcases counts fully in each of them. The numbers describe each game’s whole
            campaign around its first show, not a split of credit between shows.
          </p>
          <p>
            <strong className="text-text">Showcase access and fees</strong> come from public
            sources (submission forms, press reports) and may be from an earlier edition. Each
            show page links its source; “Not public” means nothing was found.
          </p>
          <p>
            <strong className="text-text">Negative deltas are real.</strong> Wishlists can
            fall (post-launch cleanups), and we keep those rather than hiding them.
          </p>
        </Card>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Source</h2>
        <Card className="space-y-3 text-sm">
          <p className="text-muted">{meta.source}</p>
          <p className="rounded-lg bg-surface-2 p-3 text-muted">
            Wishlist / follower figures are modeled Gamalytic estimates over{' '}
            {meta.coverageWindow} — directional, not official Valve numbers.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={`${import.meta.env.BASE_URL}data/SGF2026_Showcase_Database.xlsx`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-surface-2"
              download
            >
              <Download size={15} /> Source spreadsheet (.xlsx)
            </a>
            <a
              href={`${import.meta.env.BASE_URL}data/data.json`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-surface-2"
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={15} /> Raw data.json
            </a>
          </div>
          <p className="text-xs text-muted">
            Built {meta.builtDate}.{meta.enrichedDate && <> Baseline, afterglow and tags added {meta.enrichedDate}.</>}
          </p>
        </Card>
      </section>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 font-semibold tabular">{value}</dd>
    </div>
  );
}
