import axios from 'axios';

// Set NEXT_PUBLIC_API_BASE in .env.local to your ngrok URL
// e.g.  NEXT_PUBLIC_API_BASE=https://xxxx.ngrok-free.app
  const BASE = process.env.NEXT_PUBLIC_API_BASE_URL;
  const api = axios.create({
  baseURL: BASE,
  timeout: 60_000, // computation can be slow
  headers: {
    'Content-Type': 'application/json',
    // Required to skip ngrok's browser-warning interstitial page
    'ngrok-skip-browser-warning': '1',
  },
});

// ─── Types — mirroring backend Pydantic models exactly ───────────────────────

/** Matches backend FrictionParams */
export interface FrictionParams {
  state: string;
  district: string;
  max_banks: number;   // 1–10, default 3
  D: number;           // max willingness-to-travel km, default 20
  eta: number;         // motorised efficiency factor, default 2.0
  T: number;           // LogSumExp temperature, default 4.0
  simplify_tolerance: number; // geometry simplification, default 0.001
}

/** Matches backend /api/metadata response */
export interface MetadataResponse {
  states: Record<string, string[]>; // { "Karnataka": ["Bengaluru Urban", ...], ... }
}

/** Matches backend /api/compute/recompute → .stats */
export interface Stats {
  district: string;
  state: string;
  params_used: FrictionParams;
  village_count: number;
  friction_mean: number;
  friction_std: number;
  friction_min: number;
  friction_max: number;
  friction_p25: number;
  friction_p50: number;
  friction_p75: number;
  friction_p90: number;
  friction_p95: number;
  total_population: number;
  pop_weighted_friction: number;
  top_friction_villages: TopVillage[];
}

export interface TopVillage {
  village_lgd_code: string;
  village_name: string;
  total_population: number;
  Aggregate_Banking_Friction: number;
  friction_motorised: number;
  friction_non_motorised: number;
}

export interface BankFeature {
  lattitude: number;
  longitude: number;
  bank?: string;
  branch?: string;
}

// ─── Metadata (replaces /api/states + /api/districts — backend only has this) ─

export async function fetchMetadata(): Promise<MetadataResponse> {
  const { data } = await api.get<MetadataResponse>('/api/metadata');
  return data;
}

// ─── District GeoJSON (pre-computed, no params needed) ───────────────────────

export async function fetchDistrictGeoJson(
  state: string,
  district: string,
): Promise<GeoJSON.FeatureCollection> {
  const { data } = await api.get<GeoJSON.FeatureCollection>('/api/district-geojson', {
    params: { state, district },
  });
  return data;
}

// ─── Banks for a district ────────────────────────────────────────────────────

export async function fetchBanks(params: FrictionParams): Promise<BankFeature[]> {
  const { data } = await api.post<{ bank_count: number; banks: BankFeature[] }>(
    '/api/compute/banks',
    params,
  );
  return data.banks; // backend wraps in { bank_count, banks: [] }
}

// ─── Recompute — single endpoint returning geojson + stats together ───────────

export async function recompute(params: FrictionParams): Promise<{
  geojson: GeoJSON.FeatureCollection;
  stats: Stats;
}> {
  const { data } = await api.post<{ geojson: GeoJSON.FeatureCollection; stats: Stats }>(
    '/api/compute/recompute',
    params,
  );
  return data;
}

// ─── Default params factory ───────────────────────────────────────────────────

export function defaultParams(state: string, district: string): FrictionParams {
  return {
    state,
    district,
    max_banks: 3,
    D: 20.0,
    eta: 2.0,
    T: 4.0,
    simplify_tolerance: 0.0001,
  };
}

// ─── Empty stats (used before first compute) ──────────────────────────────────

export const EMPTY_STATS: Stats = {
  district: '',
  state: '',
  params_used: defaultParams('', ''),
  village_count: 0,
  friction_mean: 0,
  friction_std: 0,
  friction_min: 0,
  friction_max: 0,
  friction_p25: 0,
  friction_p50: 0,
  friction_p75: 0,
  friction_p90: 0,
  friction_p95: 0,
  total_population: 0,
  pop_weighted_friction: 0,
  top_friction_villages: [],
};

/** Matches backend StateParams */
export interface StateParams {
  state: string;
  max_banks: number;
  D: number;
  eta: number;
  T: number;
  simplify_tolerance: number;
}

/** Matches backend /api/compute/state response */
export interface StateView {
  summary: {
    state: string;
    district_count: number;
    village_count: number;
    total_population: number;
    pop_weighted_friction: number;
    friction_mean: number;
    friction_std: number;
    friction_p50: number;
    friction_p75: number;
    friction_p90: number;
  };
  district_geojson: GeoJSON.FeatureCollection;
  village_table: StateVillageRow[];
}

export interface StateVillageRow {
  village_lgd_code: string;
  village_name: string;
  district_name: string;
  total_population: number;
  Aggregate_Banking_Friction: number;
  friction_motorised: number;
  friction_non_motorised: number;
}

export async function fetchStateView(params: StateParams): Promise<StateView> {
  const { data } = await api.post<StateView>('/api/compute/state', params);
  return data;
}

export const EMPTY_STATE_VIEW: StateView = {
  summary: {
    state: '', district_count: 0, village_count: 0, total_population: 0,
    pop_weighted_friction: 0, friction_mean: 0, friction_std: 0,
    friction_p50: 0, friction_p75: 0, friction_p90: 0,
  },
  district_geojson: { type: 'FeatureCollection', features: [] },
  village_table: [],
};
