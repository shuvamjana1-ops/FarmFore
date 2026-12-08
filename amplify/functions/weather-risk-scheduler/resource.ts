import { defineFunction } from '@aws-amplify/backend';

/**
 * Scheduled Lambda triggered by Amazon EventBridge Scheduler (every 6 hours)
 * to fetch Open-Meteo weather forecasts, run FarmFore's transparent crop-risk engine,
 * store WeatherRecord snapshots, and emit high-priority weather Notifications.
 */
export const weatherRiskScheduler = defineFunction({
  name: 'farmfore-weather-risk-scheduler',
  entry: './handler.ts',
  schedule: 'every 6h',
  timeoutSeconds: 60,
  memoryMB: 256,
});
