'use client';

import { useState, useEffect, useCallback } from 'react';
import Header from '@/components/header';
import Sidebar from '@/components/filters';
import MetricsCards from '@/components/metrics-cards';
import MapView from '@/components/map-view';
import Charts from '@/components/charts';
import DataTable from '@/components/data-table';
import {
  fetchMetadata, fetchDistrictGeoJson, fetchBanks, recompute,
  fetchStateView, EMPTY_STATS, EMPTY_STATE_VIEW,
  type FrictionParams, type StateParams, type Stats,
  type BankFeature, type StateView,
} from '@/lib/api';

export default function Dashboard() {
  const [stateMap, setStateMap]   = useState<Record<string, string[]>>({});
  const [states, setStates]       = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedState, setSelectedState]       = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const [maxBanks, setMaxBanks]       = useState(3);
  const [D, setD]                     = useState(20.0);
  const [eta, setEta]                 = useState(2.0);
  const [T, setT]                     = useState(4.0);
  const [simplifyTol, setSimplifyTol] = useState(0.0001);

  const [frictionMetric, setFrictionMetric] = useState('Aggregate_Banking_Friction');
  const [colorScale, setColorScale]         = useState('YlOrRd');
  const [showChoropleth, setShowChoropleth] = useState(true);
  const [showBanks, setShowBanks]           = useState(true);

  const [geoJson, setGeoJson]     = useState<GeoJSON.FeatureCollection | null>(null);
  const [banks, setBanks]         = useState<BankFeature[]>([]);
  const [stats, setStats]         = useState<Stats>(EMPTY_STATS);
  const [stateView, setStateView] = useState<StateView>(EMPTY_STATE_VIEW);

  const [loadingMeta, setLoadingMeta]           = useState(true);
  const [loadingMap, setLoadingMap]             = useState(false);
  const [loadingRecompute, setLoadingRecompute] = useState(false);
  const [error, setError]                       = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<'map' | 'stats'>('map');

  const isStateMode: boolean = !!selectedState && !selectedDistrict;

  const buildDistrictParams = useCallback((state: string, district: string): FrictionParams => ({
    state, district, max_banks: maxBanks, D, eta, T, simplify_tolerance: simplifyTol,
  }), [maxBanks, D, eta, T, simplifyTol]);

  const buildStateParams = useCallback((state: string): StateParams => ({
    state, max_banks: maxBanks, D, eta, T, simplify_tolerance: simplifyTol,
  }), [maxBanks, D, eta, T, simplifyTol]);

  useEffect(() => {
    fetchMetadata()
      .then(({ states: map }) => {
        const stateList = Object.keys(map).sort();
        setStateMap(map);
        setStates(stateList);
        if (stateList.length > 0) {
          const first = stateList[0];
          setSelectedState(first);
          const dists = map[first] ?? [];
          setDistricts(dists);
          if (dists.length > 0) setSelectedDistrict(dists[0]);
        }
      })
      .catch(() => setError('Cannot reach API. Check NEXT_PUBLIC_API_BASE in .env.local.'))
      .finally(() => setLoadingMeta(false));
  }, []);

  const handleStateChange = useCallback((state: string) => {
    setSelectedState(state);
    const dists = stateMap[state] ?? [];
    setDistricts(dists);
    setSelectedDistrict(dists[0] ?? '');
    setGeoJson(null); setBanks([]); setStats(EMPTY_STATS); setStateView(EMPTY_STATE_VIEW);
  }, [stateMap]);

  // Step 3a — district view
  useEffect(() => {
    if (!selectedState || !selectedDistrict) return;
    const params = buildDistrictParams(selectedState, selectedDistrict);
    setLoadingMap(true); setError(null);
    Promise.all([
      fetchDistrictGeoJson(selectedState, selectedDistrict),
      fetchBanks(params),
      recompute(params),
    ])
      .then(([gj, bankList, computed]) => {
        setGeoJson(gj); setBanks(bankList); setStats(computed.stats);
        setStateView(EMPTY_STATE_VIEW);
      })
      .catch(() => setError('Failed to load district data. Is the Colab server running?'))
      .finally(() => setLoadingMap(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedState, selectedDistrict]);

  // Step 3b — state view (district is blank)
  useEffect(() => {
    if (!selectedState || selectedDistrict) return;
    const params = buildStateParams(selectedState);
    setLoadingMap(true); setError(null);
    fetchStateView(params)
      .then((sv) => {
        setStateView(sv);
        setGeoJson(null); setBanks([]); setStats(EMPTY_STATS);
      })
      .catch(() => setError('Failed to load state data. Is the Colab server running?'))
      .finally(() => setLoadingMap(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedState, selectedDistrict]);

  // Step 4 — recompute
  const handleRecompute = useCallback(async () => {
    if (!selectedState) return;
    setLoadingRecompute(true); setError(null);
    try {
      if (selectedDistrict) {
        const params = buildDistrictParams(selectedState, selectedDistrict);
        const { geojson, stats: newStats } = await recompute(params);
        setGeoJson(geojson); setStats(newStats);
      } else {
        const params = buildStateParams(selectedState);
        const sv = await fetchStateView(params);
        setStateView(sv);
      }
    } catch {
      setError('Recompute failed. Check that the Colab backend is running.');
    } finally {
      setLoadingRecompute(false);
    }
  }, [selectedState, selectedDistrict, buildDistrictParams, buildStateParams]);

  const handleDistrictClick = useCallback((districtName: string) => {
    setSelectedDistrict(districtName);
  }, []);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background text-foreground">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-[300px] flex-shrink-0 h-full overflow-y-auto border-r border-border bg-card">
          <Sidebar
            states={states} districts={districts}
            selectedState={selectedState} selectedDistrict={selectedDistrict}
            showChoropleth={showChoropleth} showBanks={showBanks}
            frictionMetric={frictionMetric} colorScale={colorScale}
            maxBanks={maxBanks} D={D} eta={eta} T={T} simplifyTol={simplifyTol}
            loadingMeta={loadingMeta} loadingRecompute={loadingRecompute}
            onStateChange={handleStateChange}
            onDistrictChange={(v) => setSelectedDistrict(v === '__state__' ? '' : v)}
            onShowChoropethChange={setShowChoropleth}
            onShowBanksChange={setShowBanks}
            onFrictionMetricChange={setFrictionMetric}
            onColorScaleChange={setColorScale}
            onMaxBanksChange={setMaxBanks}
            onDChange={setD} onEtaChange={setEta} onTChange={setT}
            onSimplifyTolChange={setSimplifyTol}
            onRecompute={handleRecompute}
          />
        </aside>
        <main className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            {error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 text-sm flex items-center justify-between">
                <span>⚠ {error}</span>
                <button onClick={() => setError(null)} className="ml-4 underline text-xs">Dismiss</button>
              </div>
            )}
            <MetricsCards
              stats={stats} stateView={stateView}
              isStateMode={isStateMode} loading={loadingMap}
            />
            <div className="bg-card border border-border rounded-xl overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
  {/* Tab bar */}
  <div className="flex border-b border-border">
    <button
      onClick={() => setActivePanel('map')}
      className={`px-6 py-3 text-sm font-semibold transition-colors ${activePanel === 'map' ? 'text-accent border-b-2 border-accent' : 'text-muted-foreground hover:text-foreground'}`}
    >
      🗺 Map
    </button>
    <button
      onClick={() => setActivePanel('stats')}
      className={`px-6 py-3 text-sm font-semibold transition-colors ${activePanel === 'stats' ? 'text-accent border-b-2 border-accent' : 'text-muted-foreground hover:text-foreground'}`}
    >
      📊 Statistics
    </button>
  </div>

  {/* Panels */}
  <div className="h-full">
    <div className={`h-full p-6 ${activePanel === 'map' ? 'block' : 'hidden'}`}>
      <MapView
        state={selectedState} district={selectedDistrict}
        geoJson={isStateMode ? stateView.district_geojson : geoJson}
        banks={banks}
        showChoropleth={showChoropleth}
        showBanks={isStateMode ? false : showBanks}
        frictionMetric={isStateMode ? 'pop_weighted_friction' : frictionMetric}
        colorScale={colorScale} D={D} loading={loadingMap}
        isStateMode={isStateMode}
        onDistrictClick={handleDistrictClick}
      />
    </div>
    <div className={`h-full p-6 ${activePanel === 'stats' ? 'flex gap-6' : 'hidden'}`}>
      <Charts
        frictionMetric={frictionMetric} stats={stats}
        stateView={stateView} isStateMode={isStateMode}
      />
    </div>
  </div>
</div>
            <DataTable
              stats={stats} stateView={stateView}
              isStateMode={isStateMode}
              district={selectedDistrict} loading={loadingMap}
            />
          </div>
        </main>
      </div>
    </div>
  );
}