import type { CropThresholdProfile } from '../../types';

/**
 * Configurable crop-specific weather risk thresholds based on Indian smallholder agronomy.
 * Each profile makes risk scoring fully transparent and auditable.
 */
export const CROP_THRESHOLDS: Record<string, CropThresholdProfile> = {
  tomato: {
    cropKey: 'tomato',
    displayName: 'Tomato',
    maxDailyRainMmModerate: 20,
    maxDailyRainMmHigh: 45,
    maxTempCModerate: 34,
    maxTempCHigh: 38,
    minTempCModerate: 12,
    minTempCHigh: 8,
    maxHumidityModerate: 80,
    maxHumidityHigh: 90,
    maxWindKmhModerate: 28,
    maxWindKmhHigh: 42,
  },
  rice: {
    cropKey: 'rice',
    displayName: 'Rice (Paddy)',
    maxDailyRainMmModerate: 55,
    maxDailyRainMmHigh: 95,
    maxTempCModerate: 37,
    maxTempCHigh: 41,
    minTempCModerate: 15,
    minTempCHigh: 11,
    maxHumidityModerate: 88,
    maxHumidityHigh: 95,
    maxWindKmhModerate: 35,
    maxWindKmhHigh: 52,
  },
  potato: {
    cropKey: 'potato',
    displayName: 'Potato',
    maxDailyRainMmModerate: 18,
    maxDailyRainMmHigh: 40,
    maxTempCModerate: 30,
    maxTempCHigh: 35,
    minTempCModerate: 6,
    minTempCHigh: 2,
    maxHumidityModerate: 82,
    maxHumidityHigh: 90,
    maxWindKmhModerate: 30,
    maxWindKmhHigh: 45,
  },
  onion: {
    cropKey: 'onion',
    displayName: 'Onion',
    maxDailyRainMmModerate: 15,
    maxDailyRainMmHigh: 35,
    maxTempCModerate: 36,
    maxTempCHigh: 41,
    minTempCModerate: 10,
    minTempCHigh: 6,
    maxHumidityModerate: 78,
    maxHumidityHigh: 88,
    maxWindKmhModerate: 32,
    maxWindKmhHigh: 48,
  },
  wheat: {
    cropKey: 'wheat',
    displayName: 'Wheat',
    maxDailyRainMmModerate: 25,
    maxDailyRainMmHigh: 55,
    maxTempCModerate: 32,
    maxTempCHigh: 37,
    minTempCModerate: 5,
    minTempCHigh: 1,
    maxHumidityModerate: 82,
    maxHumidityHigh: 92,
    maxWindKmhModerate: 30,
    maxWindKmhHigh: 45,
  },
  mustard: {
    cropKey: 'mustard',
    displayName: 'Mustard',
    maxDailyRainMmModerate: 20,
    maxDailyRainMmHigh: 45,
    maxTempCModerate: 33,
    maxTempCHigh: 38,
    minTempCModerate: 6,
    minTempCHigh: 2,
    maxHumidityModerate: 80,
    maxHumidityHigh: 88,
    maxWindKmhModerate: 28,
    maxWindKmhHigh: 42,
  },
  maize: {
    cropKey: 'maize',
    displayName: 'Maize',
    maxDailyRainMmModerate: 30,
    maxDailyRainMmHigh: 65,
    maxTempCModerate: 35,
    maxTempCHigh: 39,
    minTempCModerate: 10,
    minTempCHigh: 5,
    maxHumidityModerate: 84,
    maxHumidityHigh: 92,
    maxWindKmhModerate: 28,
    maxWindKmhHigh: 42,
  },
  vegetables: {
    cropKey: 'vegetables',
    displayName: 'Vegetables',
    maxDailyRainMmModerate: 20,
    maxDailyRainMmHigh: 45,
    maxTempCModerate: 34,
    maxTempCHigh: 38,
    minTempCModerate: 11,
    minTempCHigh: 7,
    maxHumidityModerate: 82,
    maxHumidityHigh: 90,
    maxWindKmhModerate: 28,
    maxWindKmhHigh: 42,
  },
  brinjal: {
    cropKey: 'brinjal',
    displayName: 'Brinjal',
    maxDailyRainMmModerate: 25,
    maxDailyRainMmHigh: 50,
    maxTempCModerate: 36,
    maxTempCHigh: 40,
    minTempCModerate: 12,
    minTempCHigh: 8,
    maxHumidityModerate: 84,
    maxHumidityHigh: 92,
    maxWindKmhModerate: 30,
    maxWindKmhHigh: 45,
  },
  chilli: {
    cropKey: 'chilli',
    displayName: 'Chilli',
    maxDailyRainMmModerate: 20,
    maxDailyRainMmHigh: 45,
    maxTempCModerate: 36,
    maxTempCHigh: 40,
    minTempCModerate: 12,
    minTempCHigh: 8,
    maxHumidityModerate: 80,
    maxHumidityHigh: 89,
    maxWindKmhModerate: 28,
    maxWindKmhHigh: 42,
  },
};

export const DEFAULT_CROP_THRESHOLD: CropThresholdProfile = {
  cropKey: 'general',
  displayName: 'General Crop',
  maxDailyRainMmModerate: 25,
  maxDailyRainMmHigh: 55,
  maxTempCModerate: 35,
  maxTempCHigh: 40,
  minTempCModerate: 10,
  minTempCHigh: 5,
  maxHumidityModerate: 82,
  maxHumidityHigh: 91,
  maxWindKmhModerate: 30,
  maxWindKmhHigh: 45,
};

export function resolveCropThreshold(
  cropName: string,
  overrides?: Partial<CropThresholdProfile>
): CropThresholdProfile {
  const normalized = cropName.trim().toLowerCase();
  let base = DEFAULT_CROP_THRESHOLD;

  if (normalized.includes('tomato') || normalized.includes('টমেটো') || normalized.includes('टमाटर')) {
    base = CROP_THRESHOLDS.tomato;
  } else if (
    normalized.includes('rice') ||
    normalized.includes('paddy') ||
    normalized.includes('ধান') ||
    normalized.includes('धान')
  ) {
    base = CROP_THRESHOLDS.rice;
  } else if (normalized.includes('potato') || normalized.includes('আলু') || normalized.includes('आलू')) {
    base = CROP_THRESHOLDS.potato;
  } else if (normalized.includes('onion') || normalized.includes('পেঁয়াজ') || normalized.includes('प्याज')) {
    base = CROP_THRESHOLDS.onion;
  } else if (normalized.includes('wheat') || normalized.includes('গম') || normalized.includes('गेहूं')) {
    base = CROP_THRESHOLDS.wheat;
  } else if (normalized.includes('mustard') || normalized.includes('সরিষা') || normalized.includes('सरसों')) {
    base = CROP_THRESHOLDS.mustard;
  } else if (
    normalized.includes('maize') ||
    normalized.includes('corn') ||
    normalized.includes('ভুট্টা') ||
    normalized.includes('मक्का')
  ) {
    base = CROP_THRESHOLDS.maize;
  } else if (
    normalized.includes('vegetable') ||
    normalized.includes('sabzi') ||
    normalized.includes('সবজি') ||
    normalized.includes('सब्ज')
  ) {
    base = CROP_THRESHOLDS.vegetables;
  } else if (normalized.includes('brinjal') || normalized.includes('eggplant') || normalized.includes('বেগুন')) {
    base = CROP_THRESHOLDS.brinjal;
  } else if (normalized.includes('chilli') || normalized.includes('chili') || normalized.includes('লঙ্কা')) {
    base = CROP_THRESHOLDS.chilli;
  }

  return {
    ...base,
    displayName: cropName.trim() || base.displayName,
    ...(overrides || {}),
  };
}
