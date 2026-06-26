import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDataset } from '../data/useDataset';
import { usePageTitle } from '../lib/usePageTitle';
import { byTier, byPlatform, byPublisher } from '../lib/derive';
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
  const { games, raw } = useDataset();
  const navigate = useNavigate();
  usePageTitle('Insights');

  const tiers = useMemo(() => byTier(games), [games]);
  const platforms = useMemo(() => byPlatform(games), [games]);
  const publishers = useMemo(() => byPublisher(games, 15), [games]);

  const showcaseRanking = useMemo(() => {
    return [...(raw?.showcases ?? [])]
      .sort((a, b) => b.totalDWL - a.totalDWL)
      .map((s) => ({ ...s }));
  }, [raw]);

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
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface text-left text-xs uppercase tracking-wide text-muted">
                <th className="w-10 px-3 py-2 text-right">#</th>
                <th className="px-3 py-2">Showcase</th>
                <th className="px-3 py-2 text-right">Games</th>
                <th className="px-3 py-2 text-right">Σ dWL</th>
                <th className="px-3 py-2 text-right">Avg dWL</th>
                <th className="px-3 py-2 text-right">Hit rate</th>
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
                  <td className="px-3 py-2 text-right tabular">
                    {Math.round(s.hitRate * 100)}%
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
