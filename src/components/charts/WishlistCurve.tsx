import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IndexedGame, SeriesFile } from '../../data/types';
import { fmtCompact, fmtInt } from '../../lib/format';
import { tooltipStyle } from './BarRowChart';

const AXIS = '#55586a';
const INK = '#1c1c22';
const PEN = '#2347e0';

let cache: Promise<SeriesFile> | null = null;
function loadSeries(): Promise<SeriesFile> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/series.json`).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
  return cache;
}

/**
 * Weekly wishlists from T−35 to T+119, with the pre-show trend projected forward
 * (dashed) so the gap between the two lines is the show's lift.
 */
export function WishlistCurve({ game }: { game: IndexedGame }) {
  const [points, setPoints] = useState<{ d: number; wl: number | null; trend: number | null }[] | null>(
    null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadSeries()
      .then((s) => {
        if (!alive || !game.id) return;
        const v = s.games[game.id];
        if (!v) return setPoints([]);
        const i7 = s.offsets.indexOf(-7);
        const anchor = v[i7];
        const rate = Math.max(game.baseRate ?? 0, 0);
        setPoints(
          s.offsets.map((d, i) => ({
            d,
            wl: v[i],
            trend: anchor !== null && d >= -7 && d <= 63 ? Math.round(anchor + rate * (d + 7)) : null,
          })),
        );
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [game]);

  if (failed) return <p className="text-sm text-muted">Couldn’t load the wishlist history.</p>;
  if (!points) return <div className="h-[260px] animate-pulse rounded bg-surface-2" />;
  if (!points.length) return <p className="text-sm text-muted">No daily history for this game.</p>;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(85,88,106,0.15)" vertical={false} />
        <ReferenceArea x1={-7} x2={7} fill={PEN} fillOpacity={0.06} />
        <XAxis
          dataKey="d"
          type="number"
          domain={['dataMin', 'dataMax']}
          ticks={[-35, -7, 0, 7, 30, 63, 91, 119]}
          tickFormatter={(d: number) => (d === 0 ? 'T' : d > 0 ? `T+${d}` : `T${d}`)}
          tick={{ fill: AXIS, fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: 'rgba(85,88,106,0.3)' }}
        />
        <YAxis
          tick={{ fill: AXIS, fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={fmtCompact}
          domain={['auto', 'auto']}
          width={48}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(d: number) => (d === 0 ? 'Show day (T)' : d > 0 ? `T+${d} days` : `T${d} days`)}
          formatter={(v: number, name: string) => [fmtInt(v), name === 'wl' ? 'Wishlists' : 'Pre-show trend']}
        />
        <Line type="monotone" dataKey="trend" stroke={AXIS} strokeDasharray="5 4" dot={false} strokeWidth={1.5} connectNulls={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="wl" stroke={INK} strokeWidth={2} dot={{ r: 2, fill: INK }} connectNulls isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
