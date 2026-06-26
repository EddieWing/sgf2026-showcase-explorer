import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmtCompact, fmtInt } from '../../lib/format';

export interface BarRow {
  label: string;
  value: number;
  color?: string;
  onClick?: () => void;
  tooltip?: string;
}

const AXIS = '#94a3b8';

/** Horizontal bar list — good for "top movers", rankings. */
export function BarRowChart({
  rows,
  height,
  valueFormatter = fmtInt,
  barColor = '#3b82f6',
}: {
  rows: BarRow[];
  height?: number;
  valueFormatter?: (n: number) => string;
  barColor?: string;
}) {
  const h = height ?? Math.max(120, rows.length * 30 + 16);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart
        layout="vertical"
        data={rows}
        margin={{ top: 0, right: 16, bottom: 0, left: 8 }}
        barCategoryGap={6}
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="label"
          width={150}
          tick={{ fill: AXIS, fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <Tooltip
          cursor={{ fill: 'rgba(148,163,184,0.12)' }}
          contentStyle={tooltipStyle}
          formatter={(v: number, _n, p) => [
            valueFormatter(v),
            (p?.payload as BarRow)?.tooltip ?? 'Value',
          ]}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} cursor="pointer">
          {rows.map((r, i) => (
            <Cell
              key={i}
              fill={r.color ?? barColor}
              onClick={r.onClick}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export const tooltipStyle = {
  background: 'rgb(var(--c-bg))',
  border: '1px solid rgb(var(--c-border))',
  borderRadius: 10,
  fontSize: 12,
  color: 'rgb(var(--c-text))',
  boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
} as const;

export { fmtCompact };
