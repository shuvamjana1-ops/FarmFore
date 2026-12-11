import { defineFunction } from '@aws-amplify/backend';

/**
 * Free-Tier optimized AWS Lambda triggered by Amazon EventBridge Scheduler (every 12 hours).
 * Uses 128 MB RAM (minimum Lambda tier) and 60 invocations/month — stays deep inside
 * AWS Lambda Always Free (1M requests + 400,000 GB-s/mo) and EventBridge Always Free (14M/mo).
 * Fetches free Open-Meteo forecasts and runs FarmFore's transparent crop-risk engine.
 */
export const weatherRiskScheduler = defineFunction({
  name: 'farmfore-weather-risk-scheduler',
  entry: './handler.ts',
  schedule: 'every 12h',
  timeoutSeconds: 45,
  memoryMB: 128,
});
