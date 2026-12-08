import { calculateCropRisk } from '../../../src/features/crop-risk/riskEngine';
import type { DailyForecast, RiskLevel } from '../../../src/types';

interface ScheduledFarmInput {
  farmId: string;
  farmerId: string;
  cropName: string;
  latitude: number;
  longitude: number;
}

interface WeatherSchedulerEvent {
  farms?: ScheduledFarmInput[];
}

interface WeatherPipelineResult {
  farmId: string;
  farmerId: string;
  cropName: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  rainfallProbability: number;
  windSpeed: number;
  riskLevel: RiskLevel;
  riskScore: number;
  summaryKey: string;
  shouldNotify: boolean;
  recordedAt: string;
}

function mapWeatherCode(code: number): DailyForecast['conditionKey'] {
  if (code >= 95) return 'storm';
  if (code >= 65 || code === 82) return 'heavy_rain';
  if ((code >= 51 && code <= 64) || (code >= 80 && code <= 81)) return 'rain';
  if (code >= 1 && code <= 3) return 'partly_cloudy';
  return 'clear';
}

async function fetchOpenMeteoForecast(lat: number, lon: number) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max'
  );
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Open-Meteo returned HTTP ${res.status}`);
  }
  return (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      precipitation?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_sum?: number[];
      precipitation_probability_max?: number[];
      relative_humidity_2m_mean?: number[];
      wind_speed_10m_max?: number[];
    };
  };
}

/**
 * AWS Lambda handler invoked by Amazon EventBridge Scheduler (every 6 hours).
 * Pipeline: EventBridge Scheduler -> Weather Lambda -> Open-Meteo API -> Crop Risk Engine -> Amplify Data.
 */
export const handler = async (
  event: WeatherSchedulerEvent = {}
): Promise<{ statusCode: number; processedAt: string; results: WeatherPipelineResult[] }> => {
  const processedAt = new Date().toISOString();
  const farms = Array.isArray(event.farms) ? event.farms : [];
  const results: WeatherPipelineResult[] = [];

  for (const farm of farms) {
    try {
      const data = await fetchOpenMeteoForecast(farm.latitude, farm.longitude);
      const times = data.daily?.time || [];
      const dailyForecast: DailyForecast[] = times.slice(0, 5).map((date, idx) => ({
        date,
        tempMax: Number((data.daily?.temperature_2m_max?.[idx] ?? 30).toFixed(1)),
        tempMin: Number((data.daily?.temperature_2m_min?.[idx] ?? 20).toFixed(1)),
        rainfallMm: Number((data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1)),
        rainfallProbability: Math.round(data.daily?.precipitation_probability_max?.[idx] ?? 0),
        humidityAvg: Math.round(data.daily?.relative_humidity_2m_mean?.[idx] ?? 65),
        windSpeedMaxKmh: Number((data.daily?.wind_speed_10m_max?.[idx] ?? 12).toFixed(1)),
        weatherCode: data.daily?.weather_code?.[idx] ?? 0,
        conditionKey: mapWeatherCode(data.daily?.weather_code?.[idx] ?? 0),
      }));

      const temperature = Number((data.current?.temperature_2m ?? dailyForecast[0]?.tempMax ?? 28).toFixed(1));
      const humidity = Math.round(data.current?.relative_humidity_2m ?? dailyForecast[0]?.humidityAvg ?? 65);
      const rainfall = Number((data.current?.precipitation ?? dailyForecast[0]?.rainfallMm ?? 0).toFixed(1));
      const windSpeed = Number((data.current?.wind_speed_10m ?? dailyForecast[0]?.windSpeedMaxKmh ?? 10).toFixed(1));

      const risk = calculateCropRisk({
        cropName: farm.cropName,
        currentTemperature: temperature,
        currentHumidity: humidity,
        currentRainfallMm: rainfall,
        currentWindSpeedKmh: windSpeed,
        dailyForecast,
      });

      results.push({
        farmId: farm.farmId,
        farmerId: farm.farmerId,
        cropName: farm.cropName,
        temperature,
        humidity,
        rainfall,
        rainfallProbability: dailyForecast[0]?.rainfallProbability ?? 0,
        windSpeed,
        riskLevel: risk.riskLevel,
        riskScore: risk.score,
        summaryKey: risk.summaryKey,
        shouldNotify: risk.riskLevel === 'MODERATE' || risk.riskLevel === 'HIGH',
        recordedAt: processedAt,
      });
    } catch (err) {
      console.error('[FarmFore WeatherScheduler] Failed processing farm', {
        farmId: farm.farmId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    statusCode: 200,
    processedAt,
    results,
  };
};
