import type {
  AIRecommendation,
  CropRiskAssessment,
  FarmNotification,
  SellingWindowEstimate,
  WeatherSummary,
} from '../types';

export interface CachedFarmSnapshot {
  farmerId: string;
  farmId: string;
  cachedAt: string;
  weather: WeatherSummary | null;
  risk: CropRiskAssessment | null;
  market: SellingWindowEstimate | null;
  notifications: FarmNotification[];
  dailyTip: AIRecommendation | null;
}

const CACHE_PREFIX = 'farmfore_offline_snapshot_v1_';

/**
 * Persists non-sensitive field intelligence snapshots in localStorage so farmers on
 * low-end Android phones with intermittent village connectivity can view previously loaded
 * weather, risk, and mandi data offline with a clear "last updated" timestamp.
 * Never stores authentication tokens, passwords, or secrets.
 */
export function saveOfflineSnapshot(snapshot: CachedFarmSnapshot): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const key = `${CACHE_PREFIX}${snapshot.farmerId}`;
    window.localStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadOfflineSnapshot(farmerId: string): CachedFarmSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${farmerId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedFarmSnapshot>;
    if (!parsed || typeof parsed.cachedAt !== 'string' || parsed.farmerId !== farmerId) {
      return null;
    }
    return {
      farmerId: parsed.farmerId,
      farmId: parsed.farmId || '',
      cachedAt: parsed.cachedAt,
      weather: parsed.weather ?? null,
      risk: parsed.risk ?? null,
      market: parsed.market ?? null,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      dailyTip: parsed.dailyTip ?? null,
    };
  } catch {
    return null;
  }
}

export function clearOfflineSnapshot(farmerId: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(`${CACHE_PREFIX}${farmerId}`);
  } catch {
    // Ignore storage errors
  }
}
