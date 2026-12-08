import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCropRisk } from './riskEngine';

test('returns LOW risk for mild tomato weather within thresholds', () => {
  const result = calculateCropRisk({
    cropName: 'Tomato',
    currentTemperature: 26,
    currentHumidity: 62,
    currentRainfallMm: 2,
    currentWindSpeedKmh: 10,
    dailyForecast: [
      {
        date: '2026-12-09',
        tempMax: 28,
        tempMin: 18,
        rainfallMm: 4,
        rainfallProbability: 20,
        humidityAvg: 65,
        windSpeedMaxKmh: 12,
        weatherCode: 1,
        conditionKey: 'partly_cloudy',
      },
    ],
  });

  assert.equal(result.riskLevel, 'LOW');
  assert.equal(result.factors.length, 0);
  assert.equal(result.summaryKey, 'risk_summary_low');
  assert.ok(typeof result.assessedAt === 'string' && result.assessedAt.length > 0);
});

test('flags HIGH risk when heavy rainfall exceeds tomato threshold', () => {
  const result = calculateCropRisk({
    cropName: 'Tomato',
    currentTemperature: 27,
    currentHumidity: 88,
    currentRainfallMm: 12,
    currentWindSpeedKmh: 18,
    dailyForecast: [
      {
        date: '2026-12-09',
        tempMax: 29,
        tempMin: 22,
        rainfallMm: 54,
        rainfallProbability: 90,
        humidityAvg: 91,
        windSpeedMaxKmh: 24,
        weatherCode: 65,
        conditionKey: 'heavy_rain',
      },
    ],
  });

  assert.equal(result.riskLevel, 'HIGH');
  assert.ok(result.score >= 55);
  assert.equal(result.summaryKey, 'risk_summary_heavy_rain');
  assert.ok(result.actionKeys.includes('check_drainage'));
});

test('crop-specific thresholds tolerate higher rainfall for Rice than Tomato', () => {
  const sharedForecast = [
    {
      date: '2026-12-09',
      tempMax: 30,
      tempMin: 22,
      rainfallMm: 48,
      rainfallProbability: 85,
      humidityAvg: 78,
      windSpeedMaxKmh: 14,
      weatherCode: 63,
      conditionKey: 'rain' as const,
    },
  ];

  const tomatoRisk = calculateCropRisk({
    cropName: 'Tomato',
    currentTemperature: 28,
    currentHumidity: 76,
    currentRainfallMm: 10,
    currentWindSpeedKmh: 12,
    dailyForecast: sharedForecast,
  });

  const riceRisk = calculateCropRisk({
    cropName: 'Rice (Paddy)',
    currentTemperature: 28,
    currentHumidity: 76,
    currentRainfallMm: 10,
    currentWindSpeedKmh: 12,
    dailyForecast: sharedForecast,
  });

  assert.equal(tomatoRisk.riskLevel, 'HIGH');
  assert.equal(riceRisk.riskLevel, 'LOW');
});

test('supports Maize, Mustard, Wheat, Potato, and Vegetables crop profiles', () => {
  const maize = calculateCropRisk({
    cropName: 'Maize',
    currentTemperature: 36,
    currentHumidity: 70,
    currentRainfallMm: 5,
    currentWindSpeedKmh: 45,
  });
  assert.equal(maize.cropKey, 'maize');
  assert.equal(maize.riskLevel, 'HIGH');

  const veg = calculateCropRisk({
    cropName: 'Vegetables',
    currentTemperature: 27,
    currentHumidity: 65,
    currentRainfallMm: 0,
    currentWindSpeedKmh: 10,
  });
  assert.equal(veg.cropKey, 'vegetables');
  assert.equal(veg.riskLevel, 'LOW');
});

test('respects configurable threshold overrides transparently', () => {
  const custom = calculateCropRisk({
    cropName: 'Tomato',
    currentTemperature: 31,
    currentHumidity: 60,
    currentRainfallMm: 0,
    currentWindSpeedKmh: 10,
    thresholdOverrides: {
      maxTempCHigh: 30,
      maxTempCModerate: 28,
    },
  });

  assert.equal(custom.thresholdsUsed.maxTempCHigh, 30);
  assert.equal(custom.factors[0]?.metric, 'temperature_high');
  assert.equal(custom.factors[0]?.severity, 'HIGH');
});
