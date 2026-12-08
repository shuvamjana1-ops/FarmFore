import type {
  CropRiskAssessment,
  CropThresholdProfile,
  DailyForecast,
  RiskFactor,
  RiskLevel,
} from '../../types';
import { resolveCropThreshold } from './cropThresholds';

export interface RiskEngineInput {
  cropName: string;
  currentTemperature: number;
  currentHumidity: number;
  currentRainfallMm: number;
  currentWindSpeedKmh: number;
  dailyForecast?: DailyForecast[];
  thresholdOverrides?: Partial<CropThresholdProfile>;
}

/**
 * Pure, transparent crop-risk scoring engine.
 * Evaluates peak forecast stress over the next 72 hours (or current observations)
 * against crop-specific rainfall, heat, cold, humidity, and wind thresholds.
 * Never claims guaranteed crop outcomes—provides transparent factor breakdown.
 */
export function calculateCropRisk(input: RiskEngineInput): CropRiskAssessment {
  const thresholds = resolveCropThreshold(input.cropName, input.thresholdOverrides);
  const next3Days = (input.dailyForecast || []).slice(0, 3);

  const peakRainMm = Math.max(
    input.currentRainfallMm,
    ...next3Days.map((d) => d.rainfallMm)
  );
  const peakTempC = Math.max(
    input.currentTemperature,
    ...next3Days.map((d) => d.tempMax)
  );
  const minTempC = Math.min(
    input.currentTemperature,
    ...next3Days.map((d) => d.tempMin)
  );
  const peakHumidity = Math.max(
    input.currentHumidity,
    ...next3Days.map((d) => d.humidityAvg)
  );
  const peakWindKmh = Math.max(
    input.currentWindSpeedKmh,
    ...next3Days.map((d) => d.windSpeedMaxKmh)
  );

  const factors: RiskFactor[] = [];
  const actionKeys: string[] = [];

  // 1. Rainfall assessment (waterlogging / fungal pressure)
  if (peakRainMm >= thresholds.maxDailyRainMmHigh) {
    factors.push({
      metric: 'rainfall',
      observedValue: Number(peakRainMm.toFixed(1)),
      thresholdValue: thresholds.maxDailyRainMmHigh,
      unit: 'mm',
      points: 45,
      severity: 'HIGH',
    });
    actionKeys.push('check_drainage', 'delay_fertilizer_spray');
  } else if (peakRainMm >= thresholds.maxDailyRainMmModerate) {
    factors.push({
      metric: 'rainfall',
      observedValue: Number(peakRainMm.toFixed(1)),
      thresholdValue: thresholds.maxDailyRainMmModerate,
      unit: 'mm',
      points: 24,
      severity: 'MODERATE',
    });
    actionKeys.push('clear_field_channels');
  }

  // 2. Heat stress assessment
  if (peakTempC >= thresholds.maxTempCHigh) {
    factors.push({
      metric: 'temperature_high',
      observedValue: Number(peakTempC.toFixed(1)),
      thresholdValue: thresholds.maxTempCHigh,
      unit: '°C',
      points: 35,
      severity: 'HIGH',
    });
    actionKeys.push('irrigate_early_morning', 'apply_mulch');
  } else if (peakTempC >= thresholds.maxTempCModerate) {
    factors.push({
      metric: 'temperature_high',
      observedValue: Number(peakTempC.toFixed(1)),
      thresholdValue: thresholds.maxTempCModerate,
      unit: '°C',
      points: 18,
      severity: 'MODERATE',
    });
    actionKeys.push('monitor_soil_moisture');
  }

  // 3. Cold / frost stress assessment
  if (minTempC <= thresholds.minTempCHigh) {
    factors.push({
      metric: 'temperature_low',
      observedValue: Number(minTempC.toFixed(1)),
      thresholdValue: thresholds.minTempCHigh,
      unit: '°C',
      points: 32,
      severity: 'HIGH',
    });
    actionKeys.push('protect_young_plants_night');
  } else if (minTempC <= thresholds.minTempCModerate) {
    factors.push({
      metric: 'temperature_low',
      observedValue: Number(minTempC.toFixed(1)),
      thresholdValue: thresholds.minTempCModerate,
      unit: '°C',
      points: 15,
      severity: 'MODERATE',
    });
  }

  // 4. High humidity / blight & pest risk
  if (peakHumidity >= thresholds.maxHumidityHigh) {
    factors.push({
      metric: 'humidity',
      observedValue: Math.round(peakHumidity),
      thresholdValue: thresholds.maxHumidityHigh,
      unit: '%',
      points: 22,
      severity: 'HIGH',
    });
    actionKeys.push('inspect_leaf_spots');
  } else if (peakHumidity >= thresholds.maxHumidityModerate) {
    factors.push({
      metric: 'humidity',
      observedValue: Math.round(peakHumidity),
      thresholdValue: thresholds.maxHumidityModerate,
      unit: '%',
      points: 12,
      severity: 'MODERATE',
    });
  }

  // 5. High wind / lodging risk
  if (peakWindKmh >= thresholds.maxWindKmhHigh) {
    factors.push({
      metric: 'wind',
      observedValue: Math.round(peakWindKmh),
      thresholdValue: thresholds.maxWindKmhHigh,
      unit: 'km/h',
      points: 25,
      severity: 'HIGH',
    });
    actionKeys.push('stake_tall_plants');
  } else if (peakWindKmh >= thresholds.maxWindKmhModerate) {
    factors.push({
      metric: 'wind',
      observedValue: Math.round(peakWindKmh),
      thresholdValue: thresholds.maxWindKmhModerate,
      unit: 'km/h',
      points: 12,
      severity: 'MODERATE',
    });
  }

  const rawScore = factors.reduce((sum, f) => sum + f.points, 0);
  const score = Math.min(100, Math.max(5, rawScore));

  let riskLevel: RiskLevel = 'LOW';
  const hasHighFactor = factors.some((f) => f.severity === 'HIGH');
  if (score >= 55 || (hasHighFactor && score >= 40)) {
    riskLevel = 'HIGH';
  } else if (score >= 22 || factors.length >= 2) {
    riskLevel = 'MODERATE';
  }

  // Primary explanation key based on strongest factor
  const sortedFactors = [...factors].sort((a, b) => b.points - a.points);
  const primary = sortedFactors[0];
  let summaryKey = 'risk_summary_low';
  if (primary) {
    if (primary.metric === 'rainfall') {
      summaryKey = primary.severity === 'HIGH' ? 'risk_summary_heavy_rain' : 'risk_summary_moderate_rain';
    } else if (primary.metric === 'temperature_high') {
      summaryKey = primary.severity === 'HIGH' ? 'risk_summary_high_heat' : 'risk_summary_warm_weather';
    } else if (primary.metric === 'temperature_low') {
      summaryKey = 'risk_summary_cold_stress';
    } else if (primary.metric === 'humidity') {
      summaryKey = 'risk_summary_high_humidity';
    } else if (primary.metric === 'wind') {
      summaryKey = 'risk_summary_strong_wind';
    }
  }

  if (actionKeys.length === 0) {
    actionKeys.push('continue_regular_care', 'check_forecast_daily');
  }

  return {
    score,
    riskLevel,
    cropKey: thresholds.cropKey,
    factors: sortedFactors,
    summaryKey,
    actionKeys: Array.from(new Set(actionKeys)).slice(0, 3),
    thresholdsUsed: thresholds,
    assessedAt: new Date().toISOString(),
  };
}
