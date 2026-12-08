import type { MarketPrice } from '../../types';
import { normalizeLocationQuery } from '../location/locationService';

export interface MarketComparisonSummary {
  totalMarkets: number;
  inDistrictCount: number;
  nearbyDistrictCount: number;
  highestPriceMarket: MarketPrice | null;
  lowestPriceMarket: MarketPrice | null;
  priceSpreadInr: number;
  sortedMarkets: MarketPrice[];
}

/**
 * Compares observed mandi prices across available markets, preserving strict distinction
 * between markets inside the farmer's selected district vs nearby markets outside it.
 */
export function buildMarketComparison(
  markets: MarketPrice[],
  selectedDistrict?: string
): MarketComparisonSummary {
  if (!markets || markets.length === 0) {
    return {
      totalMarkets: 0,
      inDistrictCount: 0,
      nearbyDistrictCount: 0,
      highestPriceMarket: null,
      lowestPriceMarket: null,
      priceSpreadInr: 0,
      sortedMarkets: [],
    };
  }

  const normDist = selectedDistrict ? normalizeLocationQuery(selectedDistrict) : '';

  const tagged = markets.map((m) => {
    const isNearby =
      typeof m.isNearbyMarket === 'boolean'
        ? m.isNearbyMarket
        : Boolean(
            normDist &&
              m.district &&
              normalizeLocationQuery(m.district) !== normDist &&
              !normalizeLocationQuery(m.district).includes(normDist)
          );
    return { ...m, isNearbyMarket: isNearby };
  });

  // Sort: in-district markets first, then highest modal price first
  const sortedMarkets = [...tagged].sort((a, b) => {
    if (Boolean(a.isNearbyMarket) !== Boolean(b.isNearbyMarket)) {
      return a.isNearbyMarket ? 1 : -1;
    }
    return b.price - a.price;
  });

  const byPrice = [...tagged].sort((a, b) => b.price - a.price);
  const highestPriceMarket = byPrice[0] || null;
  const lowestPriceMarket = byPrice[byPrice.length - 1] || null;
  const priceSpreadInr =
    highestPriceMarket && lowestPriceMarket
      ? Math.max(0, highestPriceMarket.price - lowestPriceMarket.price)
      : 0;

  const inDistrictCount = tagged.filter((m) => !m.isNearbyMarket).length;
  const nearbyDistrictCount = tagged.filter((m) => m.isNearbyMarket).length;

  return {
    totalMarkets: tagged.length,
    inDistrictCount,
    nearbyDistrictCount,
    highestPriceMarket,
    lowestPriceMarket,
    priceSpreadInr,
    sortedMarkets,
  };
}
