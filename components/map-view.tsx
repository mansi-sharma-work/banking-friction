'use client';

import { Card } from '@/components/ui/card';
import { useEffect, useRef, useMemo } from 'react';
import type { BankFeature } from '@/lib/api';

const COLOR_PALETTES: Record<string, string[]> = {
  YlOrRd:   ['#ffffb2','#fecc5c','#fd8d3c','#f03b20','#bd0026'],
  PuBuGn:   ['#f6eff7','#bdc9e1','#67a9cf','#1c9099','#016c59'],
  RdYlGn_r: ['#d73027','#fc8d59','#fee08b','#91cf60','#1a9850'],
};

function getColor(value: number, min: number, max: number, stops: string[]): string {
  if (max === min) return stops[Math.floor(stops.length / 2)];
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const idx = Math.min(stops.length - 1, Math.floor(t * stops.length));
  return stops[idx];
}

interface MapViewProps {
  state: string;
  district: string;
  geoJson: GeoJSON.FeatureCollection | null;
  banks: BankFeature[];
  showChoropleth: boolean;
  showBanks: boolean;
  frictionMetric: string;
  colorScale: string;
  D: number;
  loading: boolean;
  isStateMode: boolean;
  onDistrictClick: (district: string) => void;
}

export default function MapView({
  state, district, geoJson, banks,
  showChoropleth, showBanks, frictionMetric, colorScale, D, loading,
  isStateMode, onDistrictClick,
}: MapViewProps) {
  const mapRef        = useRef<any>(null);
  const leafletRef    = useRef<any>(null);
  const choroplethRef = useRef<any>(null);
  const bankLayerRef  = useRef<any>(null);
  const containerId   = 'friction-leaflet-map';

  const stops = COLOR_PALETTES[colorScale] ?? COLOR_PALETTES.YlOrRd;
  const { minVal, maxVal } = useMemo(() => ({ minVal: 0, maxVal: D }), [D]);
  const activePalette = { stops: COLOR_PALETTES[colorScale] ?? COLOR_PALETTES.YlOrRd };

  useEffect(() => {
  if (typeof window === 'undefined') return;
  if (!document.getElementById(containerId)) return;

  if (mapRef.current) return;

  import('leaflet').then((L) => {
    if (!document.getElementById(containerId)) return;
    if (mapRef.current) return; // double-check after async

    leafletRef.current = L;
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
    mapRef.current = L.map(containerId, { zoomControl: true }).setView([20.5937, 78.9629], 5);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CARTO', maxZoom: 19,
    }).addTo(mapRef.current);
  });

  return () => {
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
  };
}, []);

  useEffect(() => {
    const L = leafletRef.current, map = mapRef.current;
    if (!L || !map) return;

    if (choroplethRef.current) { map.removeLayer(choroplethRef.current); choroplethRef.current = null; }
    if (!geoJson || !showChoropleth) return;

    const layer = L.geoJSON(geoJson, {
      style: (f: any) => {
        const v = f.properties?.[frictionMetric];
        return {
          fillColor: v != null ? getColor(v, minVal, maxVal, stops) : '#ccc',
          fillOpacity: isStateMode ? 0.65 : 0.78,
          color: 'rgba(255,255,255,0.7)',
          weight: 0.8,
        };
      },
      onEachFeature: (f: any, lyr: any) => {
        const p = f.properties ?? {};
        const fmt = (n: any) => (n == null || isNaN(n)) ? '—' : Number(n).toFixed(2);

        const tooltipContent = isStateMode
          ? `<div style="font-size:12px;min-width:160px;padding:2px">
              <div style="font-weight:700;font-size:13px;margin-bottom:6px">${p.district_name ?? '—'}</div>
              <div style="display:flex;justify-content:space-between;margin-bottom:3px">
                <span style="color:#666">Pop. Weighted Friction</span><b style="color:#0071BC">${fmt(p.pop_weighted_friction)}</b>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:3px">
                <span style="color:#666">Villages</span><b>${p.village_count?.toLocaleString() ?? '—'}</b>
              </div>
              <div style="display:flex;justify-content:space-between">
                <span style="color:#666">Population</span><b>${p.total_population?.toLocaleString() ?? '—'}</b>
              </div>
              <div style="margin-top:6px;font-size:10px;color:#0071BC;font-style:italic">Click to drill down →</div>
            </div>`
          : `<div style="font-size:12px;min-width:180px;padding:2px">
              <div style="font-weight:700;font-size:13px;margin-bottom:6px">${p.village_name ?? '—'}</div>
              <div style="display:flex;justify-content:space-between;margin-bottom:3px">
                <span style="color:#666">Agg. Friction</span><b style="color:#0071BC">${fmt(p.Aggregate_Banking_Friction)}</b>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:3px">
                <span style="color:#666">Motorised</span><b style="color:#D97706">${fmt(p.friction_motorised)}</b>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:3px">
                <span style="color:#666">Non-Motorised</span><b style="color:#059669">${fmt(p.friction_non_motorised)}</b>
              </div>
              <div style="border-top:1px solid #eee;margin-top:5px;padding-top:5px;display:flex;justify-content:space-between">
                <span style="color:#666">Population</span><b>${p.total_population?.toLocaleString() ?? '—'}</b>
              </div>
            </div>`;

        lyr.bindTooltip(tooltipContent, { sticky: true });
        lyr.on('mouseover', function(this: any) { this.setStyle({ weight: 2, color: '#0071BC', fillOpacity: 0.9 }); });
        lyr.on('mouseout',  function(this: any) { layer.resetStyle(this); });

        if (isStateMode) {
          lyr.on('click', () => {
            if (p.district_name) onDistrictClick(p.district_name);
          });
        }
      },
    }).addTo(map);

    choroplethRef.current = layer;

    if (bankLayerRef.current) {
      map.removeLayer(bankLayerRef.current);
      map.addLayer(bankLayerRef.current);
    }

    try {
      const bounds = layer.getBounds();
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20] });
    } catch (_) {}
  }, [geoJson, frictionMetric, showChoropleth, colorScale, minVal, maxVal, isStateMode]);

  useEffect(() => {
    const L = leafletRef.current, map = mapRef.current;
    if (!L || !map) return;
    if (bankLayerRef.current) { map.removeLayer(bankLayerRef.current); bankLayerRef.current = null; }
    if (!banks.length || !showBanks) return;

    const group = L.layerGroup(
      banks.map(b =>
        L.circleMarker([b.lattitude, b.longitude], {
          radius: 4, color: '#280071', fillColor: '#0071BC', fillOpacity: 0.85, weight: 1.5,
        }).bindPopup(`<b>${b.bank ?? 'Bank'}</b><br/>${b.branch ?? ''}`)
      )
    ).addTo(map);
    bankLayerRef.current = group;
  }, [banks, showBanks]);

  return (
    <Card className="p-4 bg-card border border-border overflow-hidden hover-lift">
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            {isStateMode
              ? state || 'Select a state'
              : district ? `${district}, ${state}` : 'Select a district'}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {isStateMode ? 'Click a district to drill down' : 'Interactive geospatial visualisation'}
          </p>
        </div>

        <div className="relative rounded-lg overflow-hidden border border-border" style={{ height:360 }}>
          <style>{`@import url('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');`}</style>
          <div id={containerId} style={{ height: '100%', width: '100%' }} />

          {loading && (
            <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center z-[9999]">
              <div className="flex flex-col items-center gap-3">
                <div className="w-9 h-9 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                <span className="text-sm font-semibold text-foreground">Computing friction…</span>
              </div>
            </div>
          )}

          {!loading && !geoJson && (
            <div className="absolute inset-0 flex items-center justify-center flex-col gap-3 pointer-events-none z-10">
              <div className="text-5xl opacity-20">🇮🇳</div>
              <p className="text-sm text-muted-foreground font-medium">Select a state or district and compute</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border text-xs">
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground text-sm">Friction Level</p>
            {activePalette.stops.map((color, i) => {
              const stepSize = maxVal / activePalette.stops.length;
              const from = (i * stepSize).toFixed(1);
              const to = ((i + 1) * stepSize).toFixed(1);
              const labels = ['Very Low', 'Low', 'Moderate', 'High', 'Very High'];
              return (
                <div key={i} className="flex items-center gap-2 text-muted-foreground hover:translate-x-1 transition-transform">
                  <div className="w-3 h-3 rounded flex-shrink-0" style={{ background: color }} />
                  <span className="text-xs"><b>{labels[i]}</b> · {from}–{to}</span>
                </div>
              );
            })}
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground text-sm">Map Features</p>
            <div className="flex items-center gap-2 text-muted-foreground hover:translate-x-1 transition-transform">
              <div className="w-3 h-3 border-2 border-primary rounded" />
              <span>{isStateMode ? 'District Boundary' : 'Village Boundary'}</span>
            </div>
            {!isStateMode && (
              <div className="flex items-center gap-2 text-muted-foreground hover:translate-x-1 transition-transform">
                <div className="w-3 h-3 rounded-full" style={{ background: '#0071BC' }} />
                <span>Bank Branch</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}