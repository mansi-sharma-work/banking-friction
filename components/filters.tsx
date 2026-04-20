'use client';

import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { MapPin, Building2, RefreshCw, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { useState } from 'react';
const FRICTION_METRICS = [
  { value: 'Aggregate_Banking_Friction',           label: 'Aggregate Friction' },
  { value: 'friction_motorised',                   label: 'Motorised Friction' },
  { value: 'friction_non_motorised',               label: 'Non-Motorised Friction' },
];

const COLOR_PALETTES = [
  { value: 'YlOrRd',   label: 'Yellow → Red',   stops: ['#ffffb2','#fecc5c','#fd8d3c','#f03b20','#bd0026'] },
  
];

interface FiltersProps {
  states: string[];
  districts: string[];
  selectedState: string;
  selectedDistrict: string;
  showChoropleth: boolean;
  showBanks: boolean;
  frictionMetric: string;
  colorScale: string;
  maxBanks: number;
  D: number;
  eta: number;
  T: number;
  simplifyTol: number;
  loadingMeta: boolean;
  loadingRecompute: boolean;
  onStateChange: (s: string) => void;
  onDistrictChange: (d: string) => void;
  onShowChoropethChange: (v: boolean) => void;
  onShowBanksChange: (v: boolean) => void;
  onFrictionMetricChange: (v: string) => void;
  onColorScaleChange: (v: string) => void;
  onMaxBanksChange: (v: number) => void;
  onDChange: (v: number) => void;
  onEtaChange: (v: number) => void;
  onTChange: (v: number) => void;
  onSimplifyTolChange: (v: number) => void;
  onRecompute: () => void;
}

function SectionLabel({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-3">
      <span>{icon}</span><span>{label}</span>
    </div>
  );
}

function ParamSlider({
  label, description, value, min, max, step, onChange,
}: {
  label: string; description?: string; value: number;
  min: number; max: number; step: number; onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1 mb-4">
      <div className="flex items-center justify-between">
        <div className="relative group/tip flex items-center gap-1">
          <label className="text-xs font-semibold text-foreground">{label}</label>
          {description && (
            <>
              <Info className="w-3 h-3 text-muted-foreground cursor-help" />
              <div className="absolute bottom-full left-0 mb-2 w-56 p-2.5 bg-popover border border-border rounded-lg shadow-lg text-xs text-muted-foreground leading-snug z-50 invisible group-hover/tip:visible opacity-0 group-hover/tip:opacity-100 transition-opacity duration-150 pointer-events-none">
                {description}
              </div>
            </>
          )}
        </div>
        <span className="text-xs font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full tabular-nums">{value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500"
      />
    </div>
  );
}

export default function Filters({
  states, districts, selectedState, selectedDistrict,
  showChoropleth, showBanks, frictionMetric, colorScale,
  maxBanks, D, eta, T, simplifyTol,
  loadingMeta, loadingRecompute,
  onStateChange, onDistrictChange, onShowChoropethChange, onShowBanksChange,
  onFrictionMetricChange, onColorScaleChange,
  onMaxBanksChange, onDChange, onEtaChange, onTChange, onSimplifyTolChange,
  onRecompute,
}: FiltersProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const activePalette = COLOR_PALETTES.find(p => p.value === colorScale) ?? COLOR_PALETTES[0];

  return (
    <div className="flex flex-col h-full text-sm">
<div className="border-b border-border">
  <button
    onClick={() => setIntroOpen(o => !o)}
    className="flex items-center justify-between w-full p-4 text-left"
  >
    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">About this Dashboard</span>
    {introOpen
      ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
      : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
  </button>

  {introOpen && (
    <div className="px-4 pb-4 space-y-4 text-xs text-muted-foreground leading-relaxed">
      <p>
        <b className="text-foreground">Banking Friction</b> measures how difficult it is for residents of a village to access formal banking services, accounting for the distance to the nearest branches and whether households have motorised transport or rely on walking and cycling.
      </p>
      <p>
        This dashboard maps friction scores across rural India to help identify underserved communities and support data-driven decisions on improving financial inclusion.
      </p>
      <p className="text-[10px] italic">
        Developed at C-MInDS, IIT Bombay in partnership with SBI Foundation.
      </p>

      <div className="border-t border-border pt-3">
        <p className="font-bold text-foreground text-[10px] uppercase tracking-widest mb-2">How to Use</p>
        <ol className="space-y-2 list-none">
          {[
            'Select a state and district from the dropdowns and click Recompute to load the map.',
            'Darker shades indicate villages with higher banking friction — meaning harder access to formal banking services.',
            'The table below the map lists villages ranked from highest to lowest friction, with a breakdown for motorised and non-motorised travel.',
            'To compare friction across an entire state, select — View entire state — from the district dropdown.',
            'To explore how different assumptions affect results, open the Parameters section.',
          ].map((step, i) => (
            <li key={i} className="flex gap-2">
              <span className="flex-shrink-0 w-4 h-4 rounded-full bg-accent/20 text-accent text-[10px] font-bold flex items-center justify-center">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )}
</div>
      {/* Location */}
      <div className="p-4 border-b border-border">
        <SectionLabel icon="📍" label="Location" />
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">State</label>
            <Select value={selectedState} onValueChange={onStateChange} disabled={loadingMeta}>
              <SelectTrigger className="h-8 text-xs bg-background border-border">
                <SelectValue placeholder={loadingMeta ? 'Loading…' : 'Select state'} />
              </SelectTrigger>
              <SelectContent>
                {states.map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">District</label>
            <Select value={selectedDistrict || '__state__'} onValueChange={v => onDistrictChange(v === '__state__' ? '' : v)} disabled={!selectedState || loadingMeta}>
              <SelectTrigger className="h-8 text-xs bg-background border-border">
                <SelectValue placeholder="Select district" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__state__" className="text-xs text-muted-foreground italic">— View entire state —</SelectItem>
                {districts.map(d => <SelectItem key={d} value={d} className="text-xs">{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Display */}
      <div className="p-4 border-b border-border">
        <SectionLabel icon="🗺️" label="Display" />
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Friction Metric</label>
            <Select value={frictionMetric} onValueChange={onFrictionMetricChange}>
              <SelectTrigger className="h-8 text-xs bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FRICTION_METRICS.map(m => <SelectItem key={m.value} value={m.value} className="text-xs">{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Colour Palette</label>
            <Select value={colorScale} onValueChange={onColorScaleChange}>
              <SelectTrigger className="h-8 text-xs bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COLOR_PALETTES.map(p => <SelectItem key={p.value} value={p.value} className="text-xs">{p.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex h-1.5 rounded overflow-hidden mt-1">
              {activePalette.stops.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}
            </div>
          </div>
        </div>
      </div>

      {/* Map Layers */}
      <div className="p-4 border-b border-border">
        <SectionLabel icon="🔲" label="Map Layers" />
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer group">
            <input type="checkbox" checked={showChoropleth} onChange={e => onShowChoropethChange(e.target.checked)}
              className="accent-blue-500 w-3.5 h-3.5" />
            <MapPin className="w-3.5 h-3.5 text-muted-foreground group-hover:text-accent transition-colors" />
            <span className="text-xs font-medium text-foreground">Village Boundaries</span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer group">
            <input type="checkbox" checked={showBanks} onChange={e => onShowBanksChange(e.target.checked)}
              className="accent-blue-500 w-3.5 h-3.5" />
            <Building2 className="w-3.5 h-3.5 text-muted-foreground group-hover:text-accent transition-colors" />
            <span className="text-xs font-medium text-foreground">Bank Branches</span>
          </label>
        </div>
      </div>

      {/* Advanced Friction Params */}
      <div className="p-4 border-b border-border">
        <button onClick={() => setAdvancedOpen(o => !o)}
          className="flex items-center justify-between w-full text-left mb-1">
          <SectionLabel icon="⚙️" label="Friction Parameters" />
          {advancedOpen
            ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground mb-3" />
            : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground mb-3" />}
        </button>

        {advancedOpen && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Search</p>
            <ParamSlider label="Branches to Consider" value={maxBanks} min={1} max={10} step={1}
              description="The number of nearest bank branches considered when computing accessibility for each village. A larger catchment captures more options but may include branches beyond realistic reach."
              onChange={onMaxBanksChange} />
            <ParamSlider label="Maximum Acceptable Distance" value={D} min={1} max={40} step={0.5}
              description="Represents the distance beyond which residents are unlikely to seek banking services. Acts as a soft upper bound on effective service range, reflecting real-world travel behaviour."
              onChange={onDChange} />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2 mt-3">Transport</p>
            <ParamSlider label="Motorised Mobility Factor (η)" value={eta} min={1} max={5} step={0.1}
              description="Captures the accessibility gain afforded by motor vehicle ownership relative to non-motorised travel. Higher values represent greater effective reach for motorised households, widening the gap in banking access between transport groups."
              onChange={onEtaChange} />
            <ParamSlider label="Closest Bank Preference (T)" value={T} min={1} max={10} step={0.1}
              description="Controls how strongly residents favour the nearest bank over slightly farther alternatives. Higher values reflect a sharper preference for the closest option; lower values indicate greater willingness to travel to any reachable branch."
              onChange={onTChange} />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2 mt-3">Output</p>
            <ParamSlider label="Boundary Resolution" value={simplifyTol} min={0} max={0.05} step={0.0001}
              description="Controls the geometric precision of rendered village boundaries on the map. Higher resolution produces more accurate outlines but increases rendering time and data transfer. Recommended to lower for state-level views."
              onChange={onSimplifyTolChange} />
          </div>
        )}
      </div>

      {/* Compute */}
      <div className="p-4 mt-auto">
        <button onClick={onRecompute}
          disabled={loadingRecompute || !selectedState}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
          <RefreshCw className={`w-4 h-4 ${loadingRecompute ? 'animate-spin' : ''}`} />
          {loadingRecompute ? 'Recomputing…' : 'Recompute Friction'}
        </button>
        <p className="text-center text-[10px] text-muted-foreground mt-3 font-medium">
          Supported by SBI Foundation
        </p>
      </div>
    </div>
  );
}