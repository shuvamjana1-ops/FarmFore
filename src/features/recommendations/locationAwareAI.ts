import type {
  CropRiskAssessment,
  Farm,
  Farmer,
  Language,
  SellingWindowEstimate,
  WeatherSummary,
} from '../../types';
import { getLanguagePromptLabel } from '../../locales';

export type IndianAgriculturalSeason = 'Kharif' | 'Rabi' | 'Zaid';

/**
 * Determines the primary Indian agricultural cropping season from sowing date (or current date).
 * - Kharif (Monsoon): June – October
 * - Rabi (Winter): November – February
 * - Zaid (Summer): March – May
 */
export function detectIndianSeason(sowingDate?: string, referenceDate = new Date()): IndianAgriculturalSeason {
  let month = referenceDate.getMonth() + 1; // 1..12
  if (sowingDate) {
    const parsed = new Date(sowingDate);
    if (!Number.isNaN(parsed.getTime())) {
      month = parsed.getMonth() + 1;
    }
  }
  if (month >= 6 && month <= 10) return 'Kharif';
  if (month >= 11 || month <= 2) return 'Rabi';
  return 'Zaid';
}

export interface LocationAwareFarmContext {
  farmerName: string;
  location: {
    country: string;
    stateCode: string;
    stateName: string;
    districtCode: string;
    districtName: string;
    subdistrictName?: string;
    village?: string;
    pinCode?: string;
    latitude: number;
    longitude: number;
    locationSource: string;
  };
  crop: {
    cropName: string;
    landSizeAcres: number;
    sowingDate?: string;
    season: IndianAgriculturalSeason;
  };
  weatherSummary: Record<string, unknown> | string;
  cropRisk: Record<string, unknown> | string;
  marketPrices: Record<string, unknown> | string;
}

export function buildLocationAwareFarmContext(params: {
  farmer: Farmer;
  farm: Farm;
  weather: WeatherSummary | null;
  risk: CropRiskAssessment | null;
  market: SellingWindowEstimate | null;
}): LocationAwareFarmContext {
  const { farmer, farm, weather, risk, market } = params;
  const season = detectIndianSeason(farm.sowingDate);

  return {
    farmerName: farmer.name,
    location: {
      country: farmer.country || 'India',
      stateCode: farmer.stateCode || '',
      stateName: farmer.stateName || farmer.state,
      districtCode: farmer.districtCode || '',
      districtName: farmer.districtName || farmer.district,
      subdistrictName: farmer.subdistrictName || undefined,
      village: farmer.village || undefined,
      pinCode: farmer.pinCode || undefined,
      latitude: farm.latitude,
      longitude: farm.longitude,
      locationSource: farm.locationSource || 'district-geocoded',
    },
    crop: {
      cropName: farm.cropName,
      landSizeAcres: farm.landSize,
      sowingDate: farm.sowingDate || undefined,
      season,
    },
    weatherSummary: weather
      ? {
          temperatureC: weather.temperature,
          humidityPercent: weather.humidity,
          rainfallMm: weather.rainfall,
          rainfallProbabilityPercent: weather.rainfallProbability,
          windSpeedKmh: weather.windSpeed,
          recordedAt: weather.recordedAt,
          provenance: weather.provenance,
          next3Days: weather.dailyForecast.slice(0, 3),
        }
      : 'Weather unavailable',
    cropRisk: risk
      ? {
          riskLevel: risk.riskLevel,
          scoreOutOf100: risk.score,
          factors: risk.factors,
        }
      : 'Risk unavailable',
    marketPrices:
      market && market.available
        ? {
            marketName: market.marketName,
            district: market.district,
            state: market.state,
            isNearbyMarket: Boolean(market.isNearbyMarket),
            variety: market.variety,
            minPriceInrPerQuintal: market.minPrice,
            maxPriceInrPerQuintal: market.maxPrice,
            modalPriceInrPerQuintal: market.currentPrice,
            unit: market.unit,
            trendDirection: market.trendDirection,
            percentChange7d: market.percentChange7d,
            observedAt: market.observedAt,
            provenance: market.provenance,
          }
        : 'Market price information is currently unavailable for this location.',
  };
}

/**
 * Builds a strict location-aware agricultural prompt for Amazon Bedrock / Gemini.
 * Tailors advice specifically to the farmer's Indian district, state, season, crop,
 * coordinates, and supplied weather/market data without unsupported claims.
 */
export function buildLocationAwarePrompt(params: {
  question: string;
  language: Language;
  context: Record<string, unknown>;
}): string {
  const languageLabel = getLanguagePromptLabel(params.language);

  return [
    `Respond strictly in ${languageLabel}.`,
    'Tailor your advice specifically to the farmer’s exact Indian location (district, state, coordinates, season), crop, land size, sowing date, and the verified weather and market context supplied below.',
    'Do not give generic one-size-fits-all advice. Never make unsupported claims about crop suitability, guaranteed yields, or guaranteed future market prices.',
    'Keep the explanation simple, short (3 to 5 brief sentences or 3 clear numbered points), practical, and affordable for a small Indian farmer.',
    'If weather or market data is missing or marked unavailable in the JSON context, state that clearly instead of guessing.',
    `Supplied Verified Context (JSON): ${JSON.stringify(params.context)}`,
    `Farmer Question: ${params.question}`,
  ].join('\n\n');
}
