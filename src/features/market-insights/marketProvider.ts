import type { MarketPrice, PriceTrendPoint } from '../../types';
import { getDemoMarketDatasets } from '../../services/demoData';

export interface MarketQueryParams {
  cropName: string;
  district?: string;
  state?: string;
  mode?: 'auto' | 'demo' | 'unavailable';
}

export interface MarketProviderResult {
  providerName: string;
  observedPrices: MarketPrice[];
  history: PriceTrendPoint[];
}

/**
 * Clean abstraction so the market data source (AGMARKNET / data.gov.in / state APMC feeds)
 * can be swapped without modifying UI or selling-window business logic.
 */
export interface MarketDataProvider {
  name: string;
  fetchMarketPrices(params: MarketQueryParams): Promise<MarketProviderResult>;
}

interface DataGovRecord {
  commodity?: string;
  variety?: string;
  market?: string;
  district?: string;
  state?: string;
  min_price?: string;
  max_price?: string;
  modal_price?: string;
  arrival_date?: string;
}

function parseIndianDate(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString();
  // AGMARKNET often returns DD/MM/YYYY
  const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateStr.trim());
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`).toISOString();
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function sameLocationName(a?: string, b?: string): boolean {
  if (!a || !b) return false;
  const na = a.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const nb = b.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return na === nb || na.includes(nb) || nb.includes(na);
}

/**
 * Live AGMARKNET / data.gov.in provider (activated when DATA_GOV_API_KEY is configured on the server).
 * Uses strictly allowlisted data.gov.in HTTPS endpoint with strict district -> nearby state filtering.
 * Never silently replaces district-specific prices with unrelated national/other-state records.
 */
export class AgmarknetDataProvider implements MarketDataProvider {
  name = 'AGMARKNET (data.gov.in)';
  private apiKey: string;
  private static unreachableUntil = 0;
  private static readonly COOLDOWN_MS = 5 * 60 * 1000;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async queryDataGov(params: {
    commodity: string;
    state?: string;
    district?: string;
  }): Promise<DataGovRecord[] | null> {
    const url = new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
    url.searchParams.set('api-key', this.apiKey);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '25');
    url.searchParams.set('filters[commodity]', params.commodity);
    if (params.state) {
      url.searchParams.set('filters[state]', params.state);
    }
    if (params.district) {
      url.searchParams.set('filters[district]', params.district);
    }

    try {
      const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
      if (!res.ok) {
        if (res.status >= 500) {
          AgmarknetDataProvider.unreachableUntil = Date.now() + AgmarknetDataProvider.COOLDOWN_MS;
          return null;
        }
        return [];
      }

      const json = (await res.json()) as { records?: DataGovRecord[] };
      return json.records || [];
    } catch {
      AgmarknetDataProvider.unreachableUntil = Date.now() + AgmarknetDataProvider.COOLDOWN_MS;
      return null;
    }
  }

  async fetchMarketPrices(params: MarketQueryParams): Promise<MarketProviderResult> {
    if (!this.apiKey || Date.now() < AgmarknetDataProvider.unreachableUntil) {
      return { providerName: this.name, observedPrices: [], history: [] };
    }

    const rawBase = params.cropName.split('(')[0].trim();
    const commodityAliases: Record<string, string[]> = {
      rice: ['Paddy(Dhan)(Common)', 'Rice', 'Paddy(Dhan)(Basmati)'],
      paddy: ['Paddy(Dhan)(Common)', 'Rice'],
      tomato: ['Tomato'],
      potato: ['Potato'],
      onion: ['Onion'],
      wheat: ['Wheat'],
      mustard: ['Mustard'],
      maize: ['Maize'],
      grapes: ['Grapes'],
      cotton: ['Cotton'],
      groundnut: ['Groundnut'],
      soybean: ['Soyabean', 'Soybean'],
      vegetables: ['Tomato', 'Potato', 'Brinjal', 'Cabbage'],
    };
    const candidates = commodityAliases[rawBase.toLowerCase()] || [rawBase];
    const state = params.state?.trim() || undefined;
    const district = params.district?.trim() || undefined;

    let records: DataGovRecord[] = [];
    for (const commodity of candidates) {
      // 1. Exact district + state query first
      const exactDist = await this.queryDataGov({ commodity, state, district });
      if (exactDist === null) break;
      records = exactDist;

      // 2. If district has no arrivals today, check same-state nearby mandis (explicitly flagged isNearbyMarket)
      if (records.length === 0 && district && state) {
        const nearbyInState = await this.queryDataGov({ commodity, state });
        if (nearbyInState === null) break;
        records = nearbyInState;
      }
      // Never silently query unrelated other states when a specific state was selected
      if (records.length === 0 && !state && !district) {
        const openQuery = await this.queryDataGov({ commodity });
        if (openQuery === null) break;
        records = openQuery;
      }
      if (records.length > 0) break;
    }

    const validRecords = records.filter((r) => r.market && Number(r.modal_price) > 0);

    const byMarket = new Map<string, MarketPrice>();
    const historyByDate = new Map<string, number[]>();

    for (let idx = 0; idx < validRecords.length; idx++) {
      const r = validRecords[idx];
      const modalPrice = Number(r.modal_price);
      const minPrice = Number(r.min_price) > 0 ? Number(r.min_price) : undefined;
      const maxPrice = Number(r.max_price) > 0 ? Number(r.max_price) : undefined;
      const observedIso = parseIndianDate(r.arrival_date);
      const dateKey = observedIso.slice(0, 10);

      const pricesForDay = historyByDate.get(dateKey) || [];
      pricesForDay.push(modalPrice);
      historyByDate.set(dateKey, pricesForDay);

      const recordDistrict = r.district || district || '';
      const isNearbyMarket = Boolean(
        district && recordDistrict && !sameLocationName(recordDistrict, district)
      );

      const marketKey = `${r.market}-${recordDistrict}`.toLowerCase();
      if (!byMarket.has(marketKey)) {
        byMarket.set(marketKey, {
          id: `agmarknet-${idx}-${r.market}`,
          cropName: r.commodity || params.cropName,
          variety: r.variety?.trim() || 'Standard',
          marketName: r.market || 'Regional Mandi',
          district: recordDistrict,
          state: r.state || state || '',
          price: modalPrice,
          modalPrice,
          minPrice,
          maxPrice,
          unit: 'INR / quintal',
          observedAt: observedIso,
          source: 'AGMARKNET (data.gov.in)',
          provenance: 'LIVE',
          isNearbyMarket,
        });
      }
    }

    const observedPrices = Array.from(byMarket.values()).slice(0, 10);
    const history: PriceTrendPoint[] = Array.from(historyByDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, vals]) => ({
        date,
        price: Math.round(vals.reduce((sum, n) => sum + n, 0) / vals.length),
      }));

    return {
      providerName: this.name,
      observedPrices,
      history,
    };
  }
}

/**
 * Clearly labelled Demo Market Provider for local development & preview.
 * Strictly respects selected state/district filters:
 * - Returns in-district sample mandis when matching.
 * - Returns same-state nearby mandis clearly marked isNearbyMarket: true when district has no demo mandi.
 * - Never silently substitutes an unrelated state's prices when a specific state is selected.
 */
export class DemoMarketDataProvider implements MarketDataProvider {
  name = 'Sample AGMARKNET Reference (Demo)';

  async fetchMarketPrices(params: MarketQueryParams): Promise<MarketProviderResult> {
    if (params.mode === 'unavailable') {
      return { providerName: this.name, observedPrices: [], history: [] };
    }

    const datasets = getDemoMarketDatasets();
    const normCrop = params.cropName.trim().toLowerCase();

    const matchedList = datasets.filter(
      (ds) =>
        normCrop.includes(ds.cropKey) ||
        ds.cropName.toLowerCase() === normCrop ||
        ds.cropName.toLowerCase().includes(normCrop)
    );

    if (matchedList.length === 0) {
      return { providerName: this.name, observedPrices: [], history: [] };
    }

    const reqState = params.state?.trim() || '';
    const reqDistrict = params.district?.trim() || '';

    // Combine matching crop markets across reference datasets
    const allCropMarkets = matchedList.flatMap((ds) => ds.markets);
    let filteredMarkets = allCropMarkets;

    if (reqState) {
      filteredMarkets = filteredMarkets.filter((m) => sameLocationName(m.state, reqState));
      // Do NOT silently substitute unrelated states' prices when a state was explicitly selected
      if (filteredMarkets.length === 0) {
        return { providerName: this.name, observedPrices: [], history: [] };
      }
    }

    if (reqDistrict) {
      const exactDistrictMarkets = filteredMarkets.filter((m) =>
        sameLocationName(m.district, reqDistrict)
      );
      if (exactDistrictMarkets.length > 0) {
        filteredMarkets = exactDistrictMarkets.map((m) => ({ ...m, isNearbyMarket: false }));
      } else {
        // Clearly label same-state mandis outside the selected district as nearby markets
        filteredMarkets = filteredMarkets.map((m) => ({ ...m, isNearbyMarket: true }));
      }
    } else {
      filteredMarkets = filteredMarkets.map((m) => ({ ...m, isNearbyMarket: false }));
    }

    // Choose history from the dataset matching the selected market's state if available
    const primaryMarket = filteredMarkets[0];
    const historyDataset =
      matchedList.find((ds) => primaryMarket && sameLocationName(ds.state, primaryMarket.state)) ||
      matchedList[0];

    return {
      providerName: this.name,
      observedPrices: filteredMarkets,
      history: historyDataset.history,
    };
  }
}
