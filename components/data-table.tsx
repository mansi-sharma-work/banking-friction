'use client';

import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronDown, Download } from 'lucide-react';
import { useState } from 'react';
import type { Stats, StateView } from '@/lib/api';

function StatusBadge({ score }: { score: number }) {
  const status = score >= 4 ? 'high' : score >= 2.5 ? 'medium' : 'low';
  const cfg = {
    'very-high': { bg: 'bg-[#bd0026]/10', text: 'text-[#bd0026]', label: 'Very High' },
    'high':      { bg: 'bg-[#f03b20]/10', text: 'text-[#f03b20]', label: 'High' },
    'medium':    { bg: 'bg-[#fd8d3c]/10', text: 'text-[#fd8d3c]', label: 'Medium' },
    'low':       { bg: 'bg-[#fecc5c]/10', text: 'text-[#fecc5c]', label: 'Low' },
    'very-low':  { bg: 'bg-[#ffffb2]/10', text: 'text-[#b8a000]', label: 'Very Low' },
  }[status];
  return <span className={`px-2.5 py-1 text-xs font-semibold rounded ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>;
}

interface DataTableProps {
  stats: Stats;
  stateView: StateView;
  isStateMode: boolean;
  district: string;
  loading: boolean;
}

export default function DataTable({ stats, stateView, isStateMode, district, loading }: DataTableProps) {
  const [expanded, setExpanded] = useState(false);

  const rows = stats.top_friction_villages ?? [];
  const stateRows = stateView.village_table ?? [];
  const display = expanded ? rows : rows.slice(0, 5);

  const downloadCSV = () => {
    const headers = ['Rank', 'Village', 'Population', 'Agg Friction', 'Motorised', 'Non-Motorised'];
    const csvRows = rows.map((v, i) => [
      i + 1, v.village_name, v.total_population,
      v.Aggregate_Banking_Friction.toFixed(2),
      v.friction_motorised.toFixed(2),
      v.friction_non_motorised.toFixed(2),
    ]);
    const csv = [headers, ...csvRows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${district || 'district'}_top_friction_villages.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadStateCSV = () => {
    const headers = ['Village', 'District', 'Population', 'Agg Friction', 'Motorised', 'Non-Motorised'];
    const csvRows = stateRows.map(v => [
      v.village_name, v.district_name, v.total_population,
      v.Aggregate_Banking_Friction.toFixed(2),
      v.friction_motorised.toFixed(2),
      v.friction_non_motorised.toFixed(2),
    ]);
    const csv = [headers, ...csvRows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'state_top_friction_villages.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── State mode ────────────────────────────────────────────────────────────
  if (isStateMode) {
    return (
      <Card className="p-6 bg-card border border-border hover-lift">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Top Friction Villages — State View</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {loading ? 'Loading…' : `${stateRows.length} villages across all districts`}
              </p>
            </div>
            <button onClick={downloadStateCSV} disabled={!stateRows.length}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-accent hover:bg-accent/10 rounded-md transition-all disabled:opacity-40">
              <Download className="w-4 h-4" /> Download CSV
            </button>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-10 bg-muted animate-pulse rounded" style={{ animationDelay: `${i * 60}ms` }} />
              ))}
            </div>
          ) : !stateRows.length ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Select a state and compute to see data.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-secondary border-border">
                  <TableRow className="border-border">
                    <TableHead className="text-foreground w-12">#</TableHead>
                    <TableHead className="text-foreground">Village</TableHead>
                    <TableHead className="text-foreground">District</TableHead>
                    <TableHead className="text-foreground text-right">Population</TableHead>
                    <TableHead className="text-foreground text-right">Agg. Friction</TableHead>
                    <TableHead className="text-foreground text-right">Motorised</TableHead>
                    <TableHead className="text-foreground text-right">Non-Motorised</TableHead>
<TableHead className="text-foreground">Friction Level</TableHead>                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stateRows.map((v, idx) => (
                    <TableRow key={`${v.village_lgd_code}-${idx}`}className="border-border hover:bg-secondary/50 transition-colors">
                      <TableCell className="text-muted-foreground text-sm font-medium">#{idx + 1}</TableCell>
                      <TableCell className="font-semibold text-foreground">{v.village_name}</TableCell>
                      <TableCell className="text-muted-foreground">{v.district_name}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{v.total_population?.toLocaleString() ?? '—'}</TableCell>
<TableCell className="text-right font-bold text-destructive">{v.Aggregate_Banking_Friction?.toFixed(2) ?? '—'}</TableCell>
<TableCell className="text-right text-amber-600 dark:text-amber-400 font-semibold">{v.friction_motorised?.toFixed(2) ?? '—'}</TableCell>
<TableCell className="text-right text-emerald-600 dark:text-emerald-400 font-semibold">{v.friction_non_motorised?.toFixed(2) ?? '—'}</TableCell>
                      <TableCell><StatusBadge score={v.Aggregate_Banking_Friction} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Card>
    );
  }

  // ── District mode ─────────────────────────────────────────────────────────
  return (
    <Card className="p-6 bg-card border border-border hover-lift">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">High Friction Villages</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {loading ? 'Loading…' : `Top ${rows.length} villages sorted by friction (highest first)`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={downloadCSV} disabled={!rows.length}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-accent hover:bg-accent/10 rounded-md transition-all disabled:opacity-40">
              <Download className="w-4 h-4" /> Download CSV
            </button>
            <button onClick={() => setExpanded(!expanded)} disabled={rows.length <= 5}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-accent hover:bg-accent/10 rounded-md transition-all disabled:opacity-40">
              {expanded ? 'Show less' : 'View all'}
              <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 bg-muted animate-pulse rounded" style={{ animationDelay: `${i * 60}ms` }} />
            ))}
          </div>
        ) : !rows.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Select a district and compute to see village data.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-secondary border-border">
                <TableRow className="border-border">
                  <TableHead className="text-foreground w-12">#</TableHead>
                  <TableHead className="text-foreground">Village</TableHead>
                  <TableHead className="text-foreground text-right">Population</TableHead>
                  <TableHead className="text-foreground text-right">Agg. Friction</TableHead>
                  <TableHead className="text-foreground text-right">Motorised</TableHead>
                  <TableHead className="text-foreground text-right">Non-Motorised</TableHead>
                  <TableHead className="text-foreground">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {display.map((v, idx) => (
                  <TableRow key={`${v.village_lgd_code}-${idx}`} className="border-border hover:bg-secondary/50 transition-colors group">
                    <TableCell className="text-muted-foreground text-sm font-medium">#{idx + 1}</TableCell>
                    <TableCell className="font-semibold text-foreground">{v.village_name}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{v.total_population?.toLocaleString() ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <span className="font-bold text-destructive">{v.Aggregate_Banking_Friction.toFixed(2)}</span>
                    </TableCell>
                    <TableCell className="text-right text-amber-600 dark:text-amber-400 font-semibold">
                      {v.friction_motorised.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                      {v.friction_non_motorised.toFixed(2)}
                    </TableCell>
                    <TableCell><StatusBadge score={v.Aggregate_Banking_Friction} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {!expanded && rows.length > 5 && !loading && (
          <p className="text-center text-xs text-muted-foreground">Showing 5 of {rows.length} villages</p>
        )}
      </div>
    </Card>
  );
}