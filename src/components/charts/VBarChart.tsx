import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmtCompact, fmtInt } from '../../lib/format';
import { tooltipStyle } from './BarRowChart';

const AXIS = '#94a3b8';

export interface VBarRow {
  label: string;
  value: number;
  color?: string;
}

/** Vertical bar chart for categorical breakdowns (tier, platform). */
export function VBarChart({
  rows,
  height = 260,
  barColor = '#3b82f6',
  valueName = 'Value',
}: {
  rows: VBarRow[];
  height?: number;
  barColor?: string;
  valueName?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: AXIS, fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: 'rgba(148,163,184,0.3)' }}
          interval={0}
        />
        <YAxis
          tick={{ fill: AXIS, fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={fmtCompact}
          width={44}
        />
        <Tooltip
          cursor={{ fill: 'rgba(148,163,184,0.12)' }}
          contentStyle={tooltipStyle}
          formatter={(v: number) => [fmtInt(v), valueName]}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {rows.map((r, i) => (
            <Cell key={i} fill={r.color ?? barColor} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
