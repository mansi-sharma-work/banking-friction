'use client';

import {
  ScatterChart, Scatter, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import type { Stats, StateView } from '@/lib/api';

interface ChartsProps {
  frictionMetric: string;
  stats: Stats;
  stateView: StateView;
  isStateMode: boolean;
  D: number;
}

const tooltipStyle = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: '0.5rem',
  fontSize: 12,
};

export default function Charts({ stats, stateView, isStateMode, D }: ChartsProps) {

  const villages = isStateMode
    ? stateView.village_table
    : stats.top_friction_villages ?? [];

  console.log('📦 Raw villages:', villages.length);

  // ✅ Clean + safe mapping
  const scatterData = villages
    .map((v: any, i: number) => {
      const population = Number(v.total_population);
      let friction = Number(v.Aggregate_Banking_Friction);

      // 🚨 Catch bad friction (THIS fixes your 583M issue)
      if (!isFinite(friction) || friction < 0 || friction > 100) {
        console.error('🚨 Invalid friction:', i, v);
        return null;
      }

      // 🚨 Catch bad population (log scale issue)
      if (!isFinite(population) || population <= 0) {
        console.warn('⚠️ Invalid population (excluded from scatter):', i, v);
        return null;
      }

      return {
        population,
        friction,
        name: v.village_name,
      };
    })
    .filter(Boolean) as { population: number; friction: number; name: string }[];

  console.log('✅ scatter usable points:', scatterData.length);

  const hasScatter = scatterData.length > 0;

  // ✅ Dynamic Y-axis scaling
  const maxFriction = scatterData.length
    ? Math.max(...scatterData.map(d => d.friction))
    : 1;

  // ✅ Histogram (use ALL valid friction values, even if population missing)
  const histData = (() => {
    const vals = villages
      .map(v => Number(v.Aggregate_Banking_Friction))
      .filter(v => isFinite(v) && v >= 0 && v <= 100);

    if (!vals.length) return [];

    const min = Math.min(...vals);
    const max = Math.max(...vals);

    const bins = 8;
    const counts = Array(bins).fill(0);

    vals.forEach(v => {
      const idx = Math.min(
        bins - 1,
        Math.floor(((v - min) / (max - min || 1)) * bins)
      );
      counts[idx]++;
    });

    return counts.map((count, i) => ({
      range: (min + (i / bins) * (max - min)).toFixed(1),
      count,
    }));
  })();

  const hasHist = histData.length > 0;

  return (
    <div className="flex gap-6 w-full h-full flex-col lg:flex-row">

      {/* Scatter */}
      <div className="flex-1 flex flex-col">
        <p className="text-sm font-semibold mb-1">Population vs Friction</p>

        {!hasScatter ? (
          <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
            No valid population data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <ScatterChart key={scatterData.length}>
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis
  dataKey="population"
  type="number"
  scale = "log"
  domain={["auto", 'auto']}
  tickCount={6}
/>

<YAxis
  dataKey="friction"
  type="number"
  domain={[1, D]}
  tickCount={6}
/>

              <Tooltip
                content={({ payload }) => {
                  if (!payload?.length) return null;
                  const d = payload[0].payload;

                  return (
                    <div style={tooltipStyle} className="px-3 py-2">
                      <p className="font-semibold">{d.name}</p>
                      <p>Population: {d.population.toLocaleString()}</p>
                      <p>Friction: {d.friction.toFixed(2)}</p>
                    </div>
                  );
                }}
              />

              <Scatter
                data={scatterData}
                fill="var(--accent)"
                opacity={0.7}
              />
            </ScatterChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Histogram */}
      <div className="flex-1 flex flex-col">
        <p className="text-sm font-semibold mb-1">Friction Distribution</p>

        {!hasHist ? (
          <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
            No data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={histData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="range" />
              <YAxis />
              <Tooltip formatter={(v: number) => [v, 'Villages']} />

              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {histData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={`rgba(0,113,188,${0.25 + (i / histData.length) * 0.75})`}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

    </div>
  );
}