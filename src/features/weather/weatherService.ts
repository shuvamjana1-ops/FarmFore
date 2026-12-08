import type { DailyForecast, LocationSource, WeatherSummary } from '../../types';

export function mapWmoToConditionKey(code: number): DailyForecast['conditionKey'] {
  if (code >= 95) return 'storm';
  if (code === 65 || code === 82) return 'heavy_rain';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 81)) return 'rain';
  if (code >= 1 && code <= 3) return 'partly_cloudy';
  return 'clear';
}

interface OpenMeteoForecastPayload {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    rain?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
    wind_speed_10m_max?: number[];
    weather_code?: number[];
    relative_humidity_2m_mean?: number[];
  };
}

const weatherCache = new Map<string, { value: WeatherSummary; expiresAt: number }>();
const WEATHER_TTL_MS = 15 * 60 * 1000;

/**
 * Fetches live current conditions + 5-day forecast from Open-Meteo using verified farm coordinates.
 * Includes automatic retry and 15-minute server-side TTL cache.
 */
export async function fetchOpenMeteoWeather(params: {
  latitude: number;
  longitude: number;
  locationLabel?: string;
  locationSource?: LocationSource;
}): Promise<WeatherSummary> {
  const { latitude, longitude, locationLabel, locationSource } = params;
  const cacheKey = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...cached.value,
      locationLabel: locationLabel || cached.value.locationLabel,
      locationSource: locationSource || cached.value.locationSource,
    };
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude.toFixed(4))}` +
    `&longitude=${encodeURIComponent(longitude.toFixed(4))}` +
    `&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code,relative_humidity_2m_mean` +
    `&forecast_days=5&timezone=Asia%2FKolkata`;

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) {
        throw new Error(`Open-Meteo returned HTTP ${response.status}`);
      }
      const data = (await response.json()) as OpenMeteoForecastPayload;
      const dates = data.daily?.time || [];
      const dailyForecast: DailyForecast[] = dates.slice(0, 5).map((date, idx) => {
        const wCode = Number(data.daily?.weather_code?.[idx] ?? 0);
        return {
          date,
          tempMax: Math.round(Number(data.daily?.temperature_2m_max?.[idx] ?? 30)),
          tempMin: Math.round(Number(data.daily?.temperature_2m_min?.[idx] ?? 21)),
          rainfallMm: Number(Number(data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1)),
          rainfallProbability: Math.round(
            Number(data.daily?.precipitation_probability_max?.[idx] ?? 0)
          ),
          humidityAvg: Math.round(
            Number(data.daily?.relative_humidity_2m_mean?.[idx] ?? data.current?.relative_humidity_2m ?? 70)
          ),
          windSpeedMaxKmh: Math.round(Number(data.daily?.wind_speed_10m_max?.[idx] ?? 10)),
          weatherCode: wCode,
          conditionKey: mapWmoToConditionKey(wCode),
        };
      });

      const summary: WeatherSummary = {
        temperature: Number(Number(data.current?.temperature_2m ?? 28).toFixed(1)),
        humidity: Math.round(Number(data.current?.relative_humidity_2m ?? 70)),
        rainfall: Number(
          Number(data.current?.rain ?? dailyForecast[0]?.rainfallMm ?? 0).toFixed(1)
        ),
        rainfallProbability: dailyForecast[0]?.rainfallProbability ?? 0,
        windSpeed: Number(Number(data.current?.wind_speed_10m ?? 10).toFixed(1)),
        forecastPeriod: 'Next 5 days',
        recordedAt: new Date().toISOString(),
        provenance: 'LIVE',
        sourceLabel: 'Open-Meteo Public Weather API',
        locationLabel,
        locationSource,
        latitude,
        longitude,
        dailyForecast,
      };

      weatherCache.set(cacheKey, { value: summary, expiresAt: Date.now() + WEATHER_TTL_MS });
      return summary;
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error('Unable to reach Open-Meteo weather service right now.');
}
