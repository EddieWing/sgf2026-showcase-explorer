import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDataset } from '../data/useDataset';
import { usePageTitle } from '../lib/usePageTitle';
import {
  byTier,
  byPlatform,
  byPublisher,
  firstAppearances,
  byAnnouncementType,
  bySlot,
  byGenre,
  byShowCount,
  afterglow,
  showMedianLift,
} from '../lib/derive';
import { SliceTable, CorrelationNote, InfoTip } from '../components/SliceTable';
import { AccessBadge } from '../components/AccessBadge';
import { TIPS } from '../lib/labels';
import { Card, SectionHeading } from '../components/ui';
import { VBarChart } from '../components/charts/VBarChart';
import { BarRowChart } from '../components/charts/BarRowChart';
import { MomentumScatter } from '../components/charts/MomentumScatter';
import { fmtInt, fmtDelta } from '../lib/format';

const TIER_COLORS: Record<string, string> = {
  Indie: '#6B7280',
  III: '#8b5cf6',
  AA: '#3b82f6',
  AAA: '#1F2A44',
};

export default function Insights() {
  const { games, raw, byId } = useDataset();
  const navigate = useNavigate();
  usePageTitle('Insights');

  const tiers = useMemo(() => byTier(games), [games]);
  const platforms = useMemo(() => byPlatform(games), [games]);
  const publishers = useMemo(() => byPublisher(games, 15), [games]);

  const showcaseRanking = useMemo(() => {
    return [...(raw?.showcases ?? [])]
      .sort((a, b) => b.totalDWL - a.totalDWL)
      .map((s) => ({ ...s, medianLift: showMedianLift(s, byId) }));
  }, [raw, byId]);

  const apps = useMemo(() => (raw ? firstAppearances(raw, byId) : []), [raw, byId]);
  const typeRows = useMemo(() => byAnnouncementType(apps), [apps]);
  const slotRows = useMemo(() => bySlot(apps), [apps]);
  const genreRows = useMemo(() => byGenre(games), [games]);
  const showCountRows = useMemo(() => byShowCount(games), [games]);
  const glow = useMemo(() => afterglow(games), [games]);
  const exactShows = raw?.showcases.filter((s) => s.orderConf === 'exact').length ?? 0;

  const tierTotalDWL = tiers.map((t) => ({
    label: t.tier,
    value: t.totalDWL,
    color: TIER_COLORS[t.tier],
  }));
  const tierAvg = tiers.map((t) => ({
    label: t.tier,
    value: t.avgDWL,
    color: TIER_COLORS[t.tier],
  }));
  const tierGames = tiers.map((t) => ({
    label: t.tier,
    value: t.games,
    color: TIER_COLORS[t.tier],
  }));

  const indie = tiers.find((t) => t.tier === 'Indie');
  const aaa = tiers.find((t) => t.tier === 'AAA');
  const indieBeatsAAA = indie && aaa && indie.totalDWL > aaa.totalDWL;

  return (
    <div className="animate-fade-in space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Insights</h1>
        <p className="mt-1 text-muted">
          Slices of the {games.length.toLocaleString('en-US')}-game field, computed live in
          your browser.
        </p>
      </header>

      <CorrelationNote />

      {/* What to bring */}
      <Card>
        <SectionHeading title="What to bring to a show" />
        <p className="mb-3 text-sm text-muted">
          Lift by what the game showed in its first showcase. Reveals sit on top partly because a
          fresh page has no trend to subtract, so its whole gain counts as lift.
        </p>
        <SliceTable rows={typeRows} rowHeader="Segment" />
      </Card>

      {/* Slot */}
      <Card>
        <SectionHeading title="Where in the running order" />
        <p className="mb-3 text-sm text-muted">
          Lift by slot in the game’s first showcase. Only the {exactShows} shows with an exact
          running order (6+ segments) are counted. Opening and closing slots are also inside the
          first and last thirds.
        </p>
        <SliceTable
          rows={slotRows}
          rowHeader="Slot"
          footnote="Organisers place their strongest games deliberately, so slot and game strength are tangled."
        />
      </Card>

      {/* Genres */}
      <Card>
        <SectionHeading title="By Steam genre" />
        <SliceTable
          rows={genreRows}
          rowHeader="Genre"
          footnote="Steam genres from Gamalytic; a game can have several, so rows overlap."
        />
      </Card>

      {/* Show count */}
      <Card>
        <SectionHeading title="One show or several" />
        <SliceTable
          rows={showCountRows}
          rowHeader="Shows"
          footnote="Games that get into several shows are usually the stronger ones to begin with, so this is not the payoff of booking more slots."
        />
      </Card>

      {/* Afterglow */}
      <Card>
        <SectionHeading title="Afterglow: what is left a month and a quarter later" />
        <p className="mb-3 text-sm text-muted">
          Medians per game against T−7. Games that launched within 90 days of their show are left
          out, because launch turns wishlists into sales.
        </p>
        <div className="overflow-x-auto rounded border border-border bg-bg">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-3 py-2">Tier</th>
                <th className="px-3 py-2 text-right">Games</th>
                <th className="px-3 py-2 text-right" title={TIPS.dWL}>dWL ±7d</th>
                <th className="px-3 py-2 text-right" title={TIPS.dWL30}>+30d</th>
                <th className="px-3 py-2 text-right" title={TIPS.dWL90}>+90d</th>
                <th className="px-3 py-2 text-right" title={TIPS.paceRatio}>
                  Pace after <InfoTip tip={TIPS.paceRatio} />
                </th>
                <th className="px-3 py-2 text-right">Kept a faster pace</th>
              </tr>
            </thead>
            <tbody>
              {glow.map((r) => (
                <tr key={r.group} className={r.group === 'All' ? 'bg-surface font-semibold' : 'border-b border-border'}>
                  <td className="px-3 py-2 font-medium">{r.group}</td>
                  <td className="px-3 py-2 text-right tabular text-muted">{fmtInt(r.n)}</td>
                  <td className="px-3 py-2 text-right tabular">{fmtDelta(r.dWL)}</td>
                  <td className="px-3 py-2 text-right tabular">{fmtDelta(r.dWL30)}</td>
                  <td className="px-3 py-2 text-right tabular">{fmtDelta(r.dWL90)}</td>
                  <td className="px-3 py-2 text-right tabular">
                    {r.paceRatio === null ? '—' : `${r.paceRatio.toFixed(1)}×`}
                  </td>
                  <td className="px-3 py-2 text-right tabular">
                    {r.keptPace === null ? '—' : `${Math.round(r.keptPace * 100)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* By tier */}
      <Card>
        <SectionHeading title="By tier" />
        {indieBeatsAAA && (
          <p className="mb-4 rounded-lg bg-[rgb(var(--tier-iii)/0.08)] px-3 py-2 text-sm">
            Indie titles add up to{' '}
            <strong>{fmtInt(indie!.totalDWL)}</strong> wishlists across {indie!.games}{' '}
            games — more total volume than AAA ({fmtInt(aaa!.totalDWL)}).
          </p>
        )}
        <div className="grid gap-6 md:grid-cols-3">
          <ChartBlock title="Games">
            <VBarChart rows={tierGames} valueName="Games" />
          </ChartBlock>
          <ChartBlock title="Σ dWL">
            <VBarChart rows={tierTotalDWL} valueName="Σ dWL" />
          </ChartBlock>
          <ChartBlock title="Avg dWL">
            <VBarChart rows={tierAvg} valueName="Avg dWL" />
          </ChartBlock>
        </div>
      </Card>

      {/* By platform */}
      <Card>
        <SectionHeading title="By platform" />
        <div className="grid gap-6 md:grid-cols-2">
          <ChartBlock title="Games per platform">
            <VBarChart
              rows={platforms.map((p) => ({ label: p.platform, value: p.games }))}
              valueName="Games"
              barColor="#8b5cf6"
            />
          </ChartBlock>
          <ChartBlock title="Σ dWL per platform">
            <VBarChart
              rows={platforms.map((p) => ({ label: p.platform, value: p.totalDWL }))}
              valueName="Σ dWL"
              barColor="#10b981"
            />
          </ChartBlock>
        </div>
        <p className="mt-3 text-xs text-muted">
          Games count toward every platform they ship on, so totals overlap. “Console (any)”
          = PS5, Xbox, or Switch / Switch 2.
        </p>
      </Card>

      {/* Publisher leaders */}
      <Card>
        <SectionHeading title="Publisher leaders · Σ dWL" />
        <BarRowChart
          rows={publishers.map((p) => ({
            label: p.publisher.length > 22 ? p.publisher.slice(0, 21) + '…' : p.publisher,
            value: p.totalDWL,
            tooltip: `Σ dWL · top: ${p.topTitle}`,
            onClick: () => navigate(`/games?q=${encodeURIComponent(p.publisher)}`),
          }))}
          barColor="#3b82f6"
          valueFormatter={fmtDelta}
          height={publishers.length * 30 + 10}
        />
      </Card>

      {/* Showcase ranking */}
      <Card>
        <SectionHeading title="Showcase ranking · Σ dWL" />
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface text-left text-xs uppercase tracking-wide text-muted">
                <th className="w-10 px-3 py-2 text-right">#</th>
                <th className="px-3 py-2">Showcase</th>
                <th className="px-3 py-2 text-right">Games</th>
                <th className="px-3 py-2 text-right">Σ dWL</th>
                <th className="px-3 py-2 text-right">Avg dWL</th>
                <th className="px-3 py-2 text-right" title={TIPS.medianLift}>
                  Median lift <InfoTip tip={TIPS.medianLift} />
                </th>
                <th className="px-3 py-2 text-right" title={TIPS.hitRate}>
                  Hit rate <InfoTip tip={TIPS.hitRate} />
                </th>
                <th className="px-3 py-2">Access</th>
              </tr>
            </thead>
            <tbody>
              {showcaseRanking.map((s, i) => (
                <tr
                  key={s.id}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-surface"
                  onClick={() => navigate(`/showcases/${s.id}`)}
                >
                  <td className="px-3 py-2 text-right tabular text-muted">{i + 1}</td>
                  <td className="px-3 py-2 font-medium">{s.name}</td>
                  <td className="px-3 py-2 text-right tabular">{fmtInt(s.games)}</td>
                  <td className="px-3 py-2 text-right tabular font-semibold text-positive">
                    {fmtDelta(s.totalDWL)}
                  </td>
                  <td className="px-3 py-2 text-right tabular">{fmtInt(s.avgDWL)}</td>
                  <td className="px-3 py-2 text-right tabular">{fmtDelta(s.medianLift)}</td>
                  <td className="px-3 py-2 text-right tabular">
                    {Math.round(s.hitRate * 100)}%
                  </td>
                  <td className="px-3 py-2">
                    <AccessBadge terms={s.terms} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Momentum scatter */}
      <Card>
        <SectionHeading title="Momentum scatter" />
        <p className="mb-2 text-sm text-muted">
          Wishlists at buildup / T−7d (log scale) vs. relative growth across the window.
          Bubble size = absolute wishlist gain. Only established pages (base ≥ 5,000) qualify.
          Click a point to open the game.
        </p>
        <MomentumScatter games={games} />
      </Card>
    </div>
  );
}

function ChartBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold text-muted">{title}</h3>
      {children}
    </div>
  );
}
