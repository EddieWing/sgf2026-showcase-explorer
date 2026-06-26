import { useNavigate } from 'react-router-dom';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { IndexedGame } from '../../data/types';
import { fmtCompact, fmtDelta, fmtInt, fmtPct } from '../../lib/format';
import { tooltipStyle } from './BarRowChart';

const AXIS = '#94a3b8';

interface Pt {
  x: number;
  y: number;
  z: number;
  name: string;
  slug: string;
  dWL: number;
  growthPct: number;
  wl1: number;
}

export function MomentumScatter({ games }: { games: IndexedGame[] }) {
  const navigate = useNavigate();
  const data: Pt[] = games
    .filter((g) => g.growthPct !== null && (g.wl1 ?? 0) >= 5000 && (g.dWL ?? 0) > 0)
    .map((g) => ({
      x: g.wl1 ?? 0,
      y: (g.growthPct ?? 0) * 100,
      z: Math.max(20, g.dWL ?? 0),
      name: g.name,
      slug: g.slug,
      dWL: g.dWL ?? 0,
      growthPct: g.growthPct ?? 0,
      wl1: g.wl1 ?? 0,
    }));

  return (
    <ResponsiveContainer width="100%" height={380}>
      <ScatterChart margin={{ top: 10, right: 16, bottom: 24, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
        <XAxis
          type="number"
          dataKey="x"
          scale="log"
          domain={['auto', 'auto']}
          name="WL buildup"
          tick={{ fill: AXIS, fontSize: 11 }}
          tickFormatter={fmtCompact}
          tickLine={false}
          axisLine={{ stroke: 'rgba(148,163,184,0.3)' }}
          label={{
            value: 'Wishlists at buildup / T−7d (log)',
            position: 'insideBottom',
            offset: -12,
            fill: AXIS,
            fontSize: 12,
          }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name="Growth %"
          tick={{ fill: AXIS, fontSize: 11 }}
          tickFormatter={(v) => `${v}%`}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <ZAxis type="number" dataKey="z" range={[24, 480]} name="dWL" />
        <Tooltip
          cursor={{ strokeDasharray: '3 3' }}
          contentStyle={tooltipStyle}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as Pt;
            return (
              <div style={tooltipStyle} className="px-2.5 py-2">
                <div className="font-semibold">{p.name}</div>
                <div className="text-muted">
                  WL buildup: {fmtInt(p.wl1)} · {fmtPct(p.growthPct)} · {fmtDelta(p.dWL)} WL
                </div>
              </div>
            );
          }}
        />
        <Scatter
          data={data}
          fill="#3b82f6"
          fillOpacity={0.55}
          onClick={(e: { slug?: string }) => e?.slug && navigate(`/games/${e.slug}`)}
          cursor="pointer"
        />
      </ScatterChart>
    </ResponsiveContainer>
  );
}
