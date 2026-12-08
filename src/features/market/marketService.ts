import type { MarketPrice, SellingWindowEstimate } from '../../types';
import {
  AgmarknetDataProvider,
  DemoMarketDataProvider,
  type MarketProviderResult,
} from '../market-insights/marketProvider';
import { computeSellingWindow } from '../market-insights/sellingWindow';
import { buildMarketComparison } from './marketComparison';

export interface LocationMarketQuery {
  cropName: string;
  stateName?: string;
  districtName?: string;
  selectedMarketName?: string;
  mode?: 'auto' | 'demo' | 'unavailable';
  apiKey?: string | null;
  allowDemoFallback?: boolean;
}

export interface LocationMarketResponse {
  estimate: SellingWindowEstimate;
  providerName: string;
  liveConfigured: boolean;
}

const marketCache = new Map<string, { value: MarketProviderResult; expiresAt: number }>();
const MARKET_TTL_MS = 30 * 60 * 1000;

/**
 * Location-strict Indian agricultural market data service.
 * - Queries AGMARKNET (data.gov.in) using DATA_GOV_API_KEY when configured.
 * - Never fabricates live prices.
 * - Clearly flags nearby markets outside the selected district (isNearbyMarket: true).
 * - Never silently replaces district-specific prices with unrelated state-level prices.
 */
export async function fetchLocationMarketIntelligence(
  query: LocationMarketQuery
): Promise<LocationMarketResponse> {
  const mode = query.mode || 'auto';
  const liveConfigured = Boolean(query.apiKey);

  if (mode === 'unavailable') {
    return {
      estimate: computeSellingWindow({
        observedPrices: [],
        history: [],
        requestedDistrict: query.districtName,
        requestedState: query.stateName,
      }),
      providerName: 'Unavailable',
      liveConfigured,
    };
  }

  let result: MarketProviderResult = {
    providerName: '',
    observedPrices: [],
    history: [],
  };

  if (query.apiKey && mode !== 'demo') {
    const cacheKey = `${query.cropName.toLowerCase()}|${(query.stateName || '').toLowerCase()}|${(query.districtName || '').toLowerCase()}`;
    const cached = marketCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      result = cached.value;
    } else {
      const liveProvider = new AgmarknetDataProvider(query.apiKey);
      result = await liveProvider.fetchMarketPrices({
        cropName: query.cropName,
        district: query.districtName,
        state: query.stateName,
        mode,
      });
      if (result.observedPrices.length > 0) {
        marketCache.set(cacheKey, { value: result, expiresAt: Date.now() + MARKET_TTL_MS });
      }
    }
  }

  // Fallback to clearly labelled DEMO DATA ONLY when demo mode is active or explicitly requested
  if (result.observedPrices.length === 0 && (mode === 'demo' || query.allowDemoFallback)) {
    const demoProvider = new DemoMarketDataProvider();
    result = await demoProvider.fetchMarketPrices({
      cropName: query.cropName,
      district: query.districtName,
      state: query.stateName,
      mode,
    });
  }

  const comparison = buildMarketComparison(result.observedPrices, query.districtName);
  const orderedPrices: MarketPrice[] = comparison.sortedMarkets;

  const estimate = computeSellingWindow({
    observedPrices: orderedPrices,
    history: result.history,
    selectedMarketName: query.selectedMarketName,
    requestedDistrict: query.districtName,
    requestedState: query.stateName,
  });

  return {
    estimate,
    providerName: result.providerName || 'Unavailable',
    liveConfigured,
  };
}
