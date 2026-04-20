'use client';

import { Card } from '@/components/ui/card';
import { Users, TrendingUp, AlertCircle, BarChart2, Activity, Scale, MapPin } from 'lucide-react';
import type { Stats, StateView } from '@/lib/api';

function MetricCard({
  title, value, icon, description, small, loading,
}: {
  title: string; value: string | number; icon: React.ReactNode;
  description?: string; small?: boolean; loading?: boolean;
}) {
  return (
    <Card className="p-5 bg-card border border-border hover-lift group relative overflow-hidden hover:border-accent/50 transition-all duration-300">
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <div className="absolute inset-0 gradient-accent opacity-5 blur-xl" />
      </div>
      <div className="space-y-2 relative z-10">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
          <div className="text-accent transition-transform duration-300 group-hover:scale-110">{icon}</div>
        </div>
        {loading
          ? <div className="h-8 w-24 bg-muted animate-pulse rounded" />
          : <p className={`${small ? 'text-2xl' : 'text-3xl'} font-bold text-foreground`}>{value}</p>
        }
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-0.5 gradient-accent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </Card>
  );
}

interface MetricsCardsProps {
  stats: Stats;
  stateView: StateView;
  isStateMode: boolean;
  loading: boolean;
}

export default function MetricsCards({ stats, stateView, isStateMode, loading }: MetricsCardsProps) {
  const f = (n: number, d = 2) => loading ? '—' : Number(n).toFixed(d);
  const n = (v: number) => loading ? '—' : v.toLocaleString();

  if (isStateMode) {
    const s = stateView.summary;
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard title="Total Districts" value={n(s.district_count)}
          icon={<MapPin className="w-6 h-6" />} description="In selected state" loading={loading} />
        <MetricCard title="Total Villages" value={n(s.village_count)}
          icon={<Users className="w-6 h-6" />} description="Across all districts" loading={loading} />
        <MetricCard title="Total Population" value={loading ? '—' : (s.total_population / 1000).toFixed(1) + 'k'}
          icon={<Users className="w-6 h-6" />} description="State population" loading={loading} />
        <MetricCard title="Pop-Weighted Friction" value={f(s.pop_weighted_friction)}
          icon={<TrendingUp className="w-6 h-6" />} description="State-level weighted avg" loading={loading} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Total Villages" value={n(stats.village_count)}
          icon={<Users className="w-6 h-6" />} description="In selected district" loading={loading} />
        <MetricCard title="Total Population" value={loading ? '—' : (stats.total_population / 1000).toFixed(1) + 'k'}
          icon={<Users className="w-6 h-6" />} description="District population" loading={loading} />
        <MetricCard title="Avg. Friction" value={f(stats.friction_mean)}
          icon={<TrendingUp className="w-6 h-6" />} description="Lower is better" loading={loading} />
        <MetricCard title="Pop-Weighted Friction" value={f(stats.pop_weighted_friction)}
          icon={<Scale className="w-6 h-6" />} description="Weighted by village population" loading={loading} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard title="Std. Deviation" value={f(stats.friction_std)}
          icon={<Activity className="w-5 h-5" />} description="Score spread" small loading={loading} />
        <MetricCard title="P75 Friction" value={f(stats.friction_p75)}
          icon={<BarChart2 className="w-5 h-5" />} description="75th percentile" small loading={loading} />
        <MetricCard title="P90 Friction" value={f(stats.friction_p90)}
          icon={<BarChart2 className="w-5 h-5" />} description="90th percentile" small loading={loading} />
        <MetricCard title="P95 Friction" value={f(stats.friction_p95)}
          icon={<AlertCircle className="w-5 h-5" />} description="Most underserved" small loading={loading} />
      </div>
    </div>
  );
}