export type Language =
  | 'en'
  | 'bn'
  | 'hi'
  | 'mr'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'gu'
  | 'pa'
  | 'or'
  | 'as';

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH';

export type ConfidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type DataProvenance = 'LIVE' | 'DEMO' | 'UNAVAILABLE';

export type LocationSource =
  | 'village-geocoded'
  | 'subdistrict-geocoded'
  | 'district-geocoded'
  | 'district-representative'
  | 'pin-geocoded';

export interface IndiaState {
  code: string;
  name: string;
  localName?: string;
  type: 'STATE' | 'UT';
  version: number;
  census2011Code?: string;
  aliases?: string[];
  bounds?: [number, number, number, number]; // [latMin, latMax, lonMin, lonMax]
}

export interface IndiaDistrict {
  code: string;
  name: string;
  stateCode: string;
  census2011Code?: string;
  aliases?: string[];
}

export interface IndiaSubdistrict {
  code: string;
  name: string;
  districtCode: string;
  stateCode: string;
}

export interface IndiaDatasetMetadata {
  country: string;
  countryCode: string;
  source: string;
  sourceUrl: string;
  archiveMirror?: string;
  datasetVersion: string;
  lastUpdated: string;
  importedAt: string;
  counts: {
    states: number;
    unionTerritories: number;
    totalStatesAndUTs: number;
    districts: number;
    subdistricts: number;
  };
  validation: {
    duplicateStateCodes: number;
    duplicateDistrictCodes: number;
    duplicateSubdistrictCodes: number;
    orphanDistricts: number;
    orphanSubdistricts: number;
  };
}

export interface LocationSelection {
  country: string;
  stateCode: string;
  stateName: string;
  districtCode: string;
  districtName: string;
  subdistrictCode?: string;
  subdistrictName?: string;
  village?: string;
  pinCode?: string;
}

export interface Farmer {
  id: string;
  name: string;
  email: string;
  preferredLanguage: Language;
  country: string;
  stateCode: string;
  stateName: string;
  districtCode: string;
  districtName: string;
  subdistrictCode?: string;
  subdistrictName?: string;
  village: string;
  pinCode?: string;
  /** Backward-compatible aliases kept in sync with stateName / districtName */
  state: string;
  district: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface Farm {
  id: string;
  farmerId: string;
  cropName: string;
  landSize: number;
  sowingDate?: string;
  latitude: number;
  longitude: number;
  locationSource: LocationSource;
  createdAt: string;
}

export interface DailyForecast {
  date: string;
  tempMax: number;
  tempMin: number;
  rainfallMm: number;
  rainfallProbability: number; // 0 to 100 (%)
  humidityAvg: number;
  windSpeedMaxKmh: number;
  weatherCode: number;
  conditionKey: 'clear' | 'partly_cloudy' | 'rain' | 'heavy_rain' | 'storm';
}

export interface WeatherSummary {
  temperature: number;
  humidity: number;
  rainfall: number;
  rainfallProbability: number; // 0 to 100 (%)
  windSpeed: number;
  forecastPeriod: string;
  recordedAt: string;
  provenance: DataProvenance;
  sourceLabel: string;
  locationLabel?: string;
  locationSource?: LocationSource;
  latitude?: number;
  longitude?: number;
  dailyForecast: DailyForecast[];
}

export interface RiskFactor {
  metric: 'rainfall' | 'temperature_high' | 'temperature_low' | 'humidity' | 'wind';
  observedValue: number;
  thresholdValue: number;
  unit: string;
  points: number;
  severity: RiskLevel;
}

export interface CropThresholdProfile {
  cropKey: string;
  displayName: string;
  maxDailyRainMmModerate: number;
  maxDailyRainMmHigh: number;
  maxTempCModerate: number;
  maxTempCHigh: number;
  minTempCModerate: number;
  minTempCHigh: number;
  maxHumidityModerate: number;
  maxHumidityHigh: number;
  maxWindKmhModerate: number;
  maxWindKmhHigh: number;
}

export interface CropRiskAssessment {
  score: number; // 0 to 100
  riskLevel: RiskLevel;
  cropKey: string;
  factors: RiskFactor[];
  summaryKey: string;
  actionKeys: string[];
  thresholdsUsed: CropThresholdProfile;
  assessedAt: string;
}

export interface WeatherRecord {
  id: string;
  farmId: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  rainfallProbability?: number;
  windSpeed: number;
  riskLevel: RiskLevel;
  riskExplanation: string;
  recordedAt: string;
}

export interface MarketPrice {
  id: string;
  cropName: string;
  variety?: string;
  marketName: string;
  district: string;
  state: string;
  price: number; // Modal price (INR per quintal)
  minPrice?: number;
  maxPrice?: number;
  modalPrice?: number;
  unit: string;
  observedAt: string;
  source: string;
  provenance: DataProvenance;
  /** True when the market belongs to a neighbouring district outside the farmer's selected district */
  isNearbyMarket?: boolean;
}

export interface PriceTrendPoint {
  date: string;
  price: number;
}

export interface SellingWindowEstimate {
  available: boolean;
  provenance: DataProvenance;
  currentPrice?: number;
  minPrice?: number;
  maxPrice?: number;
  variety?: string;
  unit?: string;
  marketName?: string;
  district?: string;
  state?: string;
  isNearbyMarket?: boolean;
  requestedDistrict?: string;
  requestedState?: string;
  observedAt?: string;
  source?: string;
  trendDirection: 'RISING' | 'STABLE' | 'FALLING' | 'UNAVAILABLE';
  percentChange7d: number;
  suggestedWindowKey: 'sell_now' | 'wait_3_5_days' | 'monitor_closely' | 'unavailable';
  confidence: ConfidenceLevel;
  dataFreshnessDays?: number;
  history: PriceTrendPoint[];
  comparisons: MarketPrice[];
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AIRecommendation {
  id: string;
  farmerId: string;
  farmId: string;
  recommendation: string;
  language: Language;
  category: 'WEATHER' | 'MARKET' | 'CROP_CARE' | 'GENERAL';
  provider: 'gemini' | 'amazon-bedrock' | 'demo';
  provenance: DataProvenance;
  modelUsed?: string;
  createdAt: string;
}

export interface FarmNotification {
  id: string;
  farmerId: string;
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'HIGH';
  category: 'WEATHER' | 'FORECAST_CHANGE' | 'CROP_REMINDER' | 'MARKET_UPDATE';
  createdAt: string;
  readStatus: boolean;
  provenance: DataProvenance;
}

export interface AuthSession {
  token: string;
  farmer: Farmer;
  farm: Farm | null;
  isDemo: boolean;
}

export interface ServerConfigStatus {
  awsRegion: string | null;
  bedrockConfigured: boolean;
  bedrockModelConfigured: boolean;
  geminiConfigured: boolean;
  marketLiveConfigured: boolean;
  sessionSecretConfigured: boolean;
  warnings: string[];
}

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'onboarding'
  | 'dashboard'
  | 'weather'
  | 'market'
  | 'assistant'
  | 'notifications'
  | 'about'
  | 'help'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'not-found';
