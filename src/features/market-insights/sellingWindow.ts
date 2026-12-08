import type {
  ConfidenceLevel,
  DataProvenance,
  MarketPrice,
  PriceTrendPoint,
  SellingWindowEstimate,
} from '../../types';

export interface SellingWindowInput {
  observedPrices: MarketPrice[];
  history: PriceTrendPoint[];
  selectedMarketName?: string;
  requestedDistrict?: string;
  requestedState?: string;
}

function computeFreshnessDays(observedAt?: string): number | undefined {
  if (!observedAt) return undefined;
  const parsed = Date.parse(observedAt);
  if (Number.isNaN(parsed)) return undefined;
  const diffDays = Math.max(0, Math.floor((Date.now() - parsed) / 86_400_000));
  return diffDays;
}

/**
 * Computes a transparent selling-window estimate strictly from observed price history
 * and available market comparisons. Never fabricates prices: if observedPrices is empty,
 * returns available: false.
 */
export function computeSellingWindow(input: SellingWindowInput): SellingWindowEstimate {
  if (!input.observedPrices || input.observedPrices.length === 0) {
    return {
      available: false,
      provenance: 'UNAVAILABLE',
      requestedDistrict: input.requestedDistrict,
      requestedState: input.requestedState,
      trendDirection: 'UNAVAILABLE',
      percentChange7d: 0,
      suggestedWindowKey: 'unavailable',
      confidence: 'LOW',
      history: [],
      comparisons: [],
    };
  }

  const selected =
    input.observedPrices.find(
      (p) =>
        input.selectedMarketName &&
        p.marketName.toLowerCase() === input.selectedMarketName.toLowerCase()
    ) || input.observedPrices[0];

  const sortedHistory = [...(input.history || [])].sort((a, b) => a.date.localeCompare(b.date));
  const provenance: DataProvenance = selected.provenance;
  const dataFreshnessDays = computeFreshnessDays(selected.observedAt);

  let percentChange7d = 0;
  let trendDirection: SellingWindowEstimate['trendDirection'] = 'STABLE';
  let suggestedWindowKey: SellingWindowEstimate['suggestedWindowKey'] = 'monitor_closely';
  let confidence: ConfidenceLevel = 'LOW';

  if (sortedHistory.length >= 2) {
    const first = sortedHistory[0].price;
    const latest = sortedHistory[sortedHistory.length - 1].price;
    if (first > 0) {
      percentChange7d = Number((((latest - first) / first) * 100).toFixed(1));
    }

    if (percentChange7d >= 5) {
      trendDirection = 'RISING';
      suggestedWindowKey = 'wait_3_5_days';
    } else if (percentChange7d <= -5) {
      trendDirection = 'FALLING';
      suggestedWindowKey = 'sell_now';
    } else {
      trendDirection = 'STABLE';
      suggestedWindowKey = 'sell_now';
    }

    let consistentSteps = 0;
    for (let i = 1; i < sortedHistory.length; i++) {
      const diff = sortedHistory[i].price - sortedHistory[i - 1].price;
      if (
        (trendDirection === 'RISING' && diff >= 0) ||
        (trendDirection === 'FALLING' && diff <= 0) ||
        (trendDirection === 'STABLE' && Math.abs(diff) <= first * 0.04)
      ) {
        consistentSteps++;
      }
    }
    const consistencyRatio = consistentSteps / Math.max(1, sortedHistory.length - 1);
    const isStale = typeof dataFreshnessDays === 'number' && dataFreshnessDays > 5;

    if (!isStale && sortedHistory.length >= 6 && consistencyRatio >= 0.7) {
      confidence = provenance === 'LIVE' ? 'HIGH' : 'MEDIUM';
    } else if (!isStale && sortedHistory.length >= 4 && consistencyRatio >= 0.5) {
      confidence = 'MEDIUM';
    } else {
      confidence = 'LOW';
    }
  } else if (input.observedPrices.length >= 2) {
    trendDirection = 'STABLE';
    suggestedWindowKey = 'monitor_closely';
    confidence = 'LOW';
  }

  const comparisons = [...input.observedPrices].sort((a, b) => {
    if (Boolean(a.isNearbyMarket) !== Boolean(b.isNearbyMarket)) {
      return a.isNearbyMarket ? 1 : -1;
    }
    return b.price - a.price;
  });

  return {
    available: true,
    provenance,
    currentPrice: selected.modalPrice ?? selected.price,
    minPrice: selected.minPrice,
    maxPrice: selected.maxPrice,
    variety: selected.variety,
    unit: selected.unit,
    marketName: selected.marketName,
    district: selected.district,
    state: selected.state,
    isNearbyMarket: selected.isNearbyMarket,
    requestedDistrict: input.requestedDistrict,
    requestedState: input.requestedState,
    observedAt: selected.observedAt,
    source: selected.source,
    trendDirection,
    percentChange7d,
    suggestedWindowKey,
    confidence,
    dataFreshnessDays,
    history: sortedHistory,
    comparisons,
  };
}
