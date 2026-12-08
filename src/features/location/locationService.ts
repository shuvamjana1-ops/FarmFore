import statesRaw from '../../data/india/states.json';
import districtsRaw from '../../data/india/districts.json';
import metadataRaw from '../../data/india/metadata.json';
import type {
  IndiaDatasetMetadata,
  IndiaDistrict,
  IndiaState,
  IndiaSubdistrict,
} from '../../types';

const OFFLINE_CACHE_KEY = 'farmfore_india_locations_cache_v1';

const STATES_DATA = statesRaw as IndiaState[];
const DISTRICTS_DATA = districtsRaw as IndiaDistrict[];
const METADATA = metadataRaw as IndiaDatasetMetadata;

// Fast O(1) lookup maps built once at module load
const stateByCode = new Map<string, IndiaState>();
const districtByCode = new Map<string, IndiaDistrict>();
const districtsByStateCode = new Map<string, IndiaDistrict[]>();

for (const st of STATES_DATA) {
  stateByCode.set(st.code, st);
}

for (const d of DISTRICTS_DATA) {
  districtByCode.set(d.code, d);
  const list = districtsByStateCode.get(d.stateCode) || [];
  list.push(d);
  districtsByStateCode.set(d.stateCode, list);
}

// Lazy-loaded subdistrict index (7,112 records loaded only when needed)
let subdistrictsPromise: Promise<IndiaSubdistrict[]> | null = null;
let subdistrictsByDistrictCode: Map<string, IndiaSubdistrict[]> | null = null;
let subdistrictByCode: Map<string, IndiaSubdistrict> | null = null;

export function normalizeLocationQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getLocationDatasetMetadata(): IndiaDatasetMetadata {
  return METADATA;
}

export function getAllStatesAndUTs(): IndiaState[] {
  return STATES_DATA;
}

export function getStatesOnly(): IndiaState[] {
  return STATES_DATA.filter((s) => s.type === 'STATE');
}

export function getUnionTerritoriesOnly(): IndiaState[] {
  return STATES_DATA.filter((s) => s.type === 'UT');
}

export function getAllDistricts(): IndiaDistrict[] {
  return DISTRICTS_DATA;
}

export function getStateByCode(stateCode?: string): IndiaState | undefined {
  if (!stateCode) return undefined;
  return stateByCode.get(String(stateCode).trim());
}

export function getDistrictByCode(districtCode?: string): IndiaDistrict | undefined {
  if (!districtCode) return undefined;
  return districtByCode.get(String(districtCode).trim());
}

export function getDistrictsByStateCode(stateCode?: string): IndiaDistrict[] {
  if (!stateCode) return [];
  return districtsByStateCode.get(String(stateCode).trim()) || [];
}

export function getStatesCodeMap(): Map<string, IndiaState> {
  return stateByCode;
}

export function getDistrictsCodeMap(): Map<string, IndiaDistrict> {
  return districtByCode;
}

export function findStateByNameOrAlias(query?: string): IndiaState | undefined {
  if (!query || !query.trim()) return undefined;
  const q = normalizeLocationQuery(query);
  // Exact match on official name or alias first
  const exact = STATES_DATA.find(
    (s) =>
      normalizeLocationQuery(s.name) === q ||
      (s.aliases || []).some((a) => normalizeLocationQuery(a) === q)
  );
  if (exact) return exact;

  return STATES_DATA.find(
    (s) =>
      normalizeLocationQuery(s.name).includes(q) ||
      (s.aliases || []).some((a) => normalizeLocationQuery(a).includes(q))
  );
}

export function findDistrictByNameOrAlias(
  query?: string,
  stateCode?: string
): IndiaDistrict | undefined {
  if (!query || !query.trim()) return undefined;
  const q = normalizeLocationQuery(query);
  const pool = stateCode ? getDistrictsByStateCode(stateCode) : DISTRICTS_DATA;

  const exact = pool.find(
    (d) =>
      normalizeLocationQuery(d.name) === q ||
      (d.aliases || []).some((a) => normalizeLocationQuery(a) === q)
  );
  if (exact) return exact;

  if (q.length < 3) return undefined;
  return pool.find(
    (d) =>
      normalizeLocationQuery(d.name).includes(q) ||
      (d.aliases || []).some((a) => normalizeLocationQuery(a).includes(q))
  );
}

export function searchStates(query: string): IndiaState[] {
  const q = normalizeLocationQuery(query);
  if (!q) return STATES_DATA;
  return STATES_DATA.filter((s) => {
    if (normalizeLocationQuery(s.name).includes(q)) return true;
    if (s.code === q) return true;
    return (s.aliases || []).some((a) => normalizeLocationQuery(a).includes(q));
  });
}

export function searchDistricts(stateCode: string, query: string): IndiaDistrict[] {
  const list = getDistrictsByStateCode(stateCode);
  const q = normalizeLocationQuery(query);
  if (!q) return list;
  return list.filter((d) => {
    if (normalizeLocationQuery(d.name).includes(q)) return true;
    if (d.code === q) return true;
    return (d.aliases || []).some((a) => normalizeLocationQuery(a).includes(q));
  });
}

/**
 * Lazily loads the official 7,112-row India subdistrict dataset only when requested,
 * keeping initial bundle size fast on low-end smartphones.
 */
async function ensureSubdistrictsLoaded(): Promise<void> {
  if (subdistrictsByDistrictCode) return;
  if (!subdistrictsPromise) {
    subdistrictsPromise = import('../../data/india/subdistricts.json').then(
      (mod) => (mod.default || mod) as IndiaSubdistrict[]
    );
  }
  const all = await subdistrictsPromise;
  const byDist = new Map<string, IndiaSubdistrict[]>();
  const byCode = new Map<string, IndiaSubdistrict>();
  for (const sd of all) {
    byCode.set(sd.code, sd);
    const list = byDist.get(sd.districtCode) || [];
    list.push(sd);
    byDist.set(sd.districtCode, list);
  }
  subdistrictsByDistrictCode = byDist;
  subdistrictByCode = byCode;
}

export async function getSubdistrictsByDistrictCode(
  districtCode?: string
): Promise<IndiaSubdistrict[]> {
  if (!districtCode) return [];
  const cleanCode = String(districtCode).trim();

  // Check offline cache first if browser environment
  const cached = readOfflineSubdistrictCache(cleanCode);
  if (cached && cached.length > 0 && typeof navigator !== 'undefined' && !navigator.onLine) {
    return cached;
  }

  try {
    await ensureSubdistrictsLoaded();
    const result = subdistrictsByDistrictCode?.get(cleanCode) || [];
    saveOfflineSubdistrictCache(cleanCode, result);
    return result;
  } catch {
    return cached || [];
  }
}

export async function getSubdistrictByCode(
  subdistrictCode?: string
): Promise<IndiaSubdistrict | undefined> {
  if (!subdistrictCode) return undefined;
  await ensureSubdistrictsLoaded();
  return subdistrictByCode?.get(String(subdistrictCode).trim());
}

export function searchSubdistricts(
  subdistricts: IndiaSubdistrict[],
  query: string
): IndiaSubdistrict[] {
  const q = normalizeLocationQuery(query);
  if (!q) return subdistricts;
  return subdistricts.filter(
    (sd) => normalizeLocationQuery(sd.name).includes(q) || sd.code === q
  );
}

interface OfflineLocationCache {
  version: string;
  cachedAt: string;
  subdistrictsByDistrict: Record<string, IndiaSubdistrict[]>;
}

function readOfflineCache(): OfflineLocationCache | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineLocationCache;
    if (parsed.version !== METADATA.datasetVersion) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readOfflineSubdistrictCache(districtCode: string): IndiaSubdistrict[] | null {
  const cache = readOfflineCache();
  return cache?.subdistrictsByDistrict?.[districtCode] || null;
}

function saveOfflineSubdistrictCache(districtCode: string, list: IndiaSubdistrict[]): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = readOfflineCache() || {
      version: METADATA.datasetVersion,
      cachedAt: new Date().toISOString(),
      subdistrictsByDistrict: {},
    };
    // Cap offline cache to last 20 districts so localStorage stays compact on low-end Android phones
    const keys = Object.keys(existing.subdistrictsByDistrict);
    if (keys.length >= 20 && !existing.subdistrictsByDistrict[districtCode]) {
      delete existing.subdistrictsByDistrict[keys[0]];
    }
    existing.subdistrictsByDistrict[districtCode] = list;
    existing.cachedAt = new Date().toISOString();
    window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStateMap(): Map<string, IndiaState> {
  return stateByCode;
}

export function getDistrictMap(): Map<string, IndiaDistrict> {
  return districtByCode;
}

export function formatFullIndianLocation(params: {
  village?: string;
  subdistrictName?: string;
  districtName?: string;
  stateName?: string;
  country?: string;
}): string {
  return [
    params.village,
    params.subdistrictName,
    params.districtName,
    params.stateName,
    params.country || 'India',
  ]
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .join(', ');
}
