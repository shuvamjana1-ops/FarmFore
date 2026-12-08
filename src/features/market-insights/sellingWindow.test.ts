import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSellingWindow } from './sellingWindow';

test('returns unavailable state when no market price records exist', () => {
  const estimate = computeSellingWindow({
    observedPrices: [],
    history: [],
  });

  assert.equal(estimate.available, false);
  assert.equal(estimate.provenance, 'UNAVAILABLE');
  assert.equal(estimate.suggestedWindowKey, 'unavailable');
});

test('recommends waiting 3-5 days when observed 7-day trend is steadily rising', () => {
  const estimate = computeSellingWindow({
    observedPrices: [
      {
        id: 'mp-1',
        cropName: 'Tomato',
        marketName: 'Kalna Krishi Mandi',
        district: 'Purba Bardhaman',
        state: 'West Bengal',
        price: 2450,
        unit: 'INR / quintal',
        observedAt: '2026-12-08T06:00:00Z',
        source: 'Sample AGMARKNET Reference',
        provenance: 'DEMO',
      },
    ],
    history: [
      { date: '2026-12-02', price: 2100 },
      { date: '2026-12-03', price: 2150 },
      { date: '2026-12-04', price: 2220 },
      { date: '2026-12-05', price: 2300 },
      { date: '2026-12-06', price: 2380 },
      { date: '2026-12-07', price: 2450 },
    ],
  });

  assert.equal(estimate.available, true);
  assert.equal(estimate.trendDirection, 'RISING');
  assert.equal(estimate.suggestedWindowKey, 'wait_3_5_days');
  assert.ok(estimate.percentChange7d > 15);
  assert.equal(estimate.confidence, 'MEDIUM');
});

test('recommends selling sooner when observed prices are declining', () => {
  const estimate = computeSellingWindow({
    observedPrices: [
      {
        id: 'mp-2',
        cropName: 'Onion',
        marketName: 'Lasalgaon APMC',
        district: 'Nashik',
        state: 'Maharashtra',
        price: 1800,
        unit: 'INR / quintal',
        observedAt: '2026-12-08T06:00:00Z',
        source: 'AGMARKNET Live Feed',
        provenance: 'LIVE',
      },
    ],
    history: [
      { date: '2026-12-02', price: 2200 },
      { date: '2026-12-03', price: 2120 },
      { date: '2026-12-04', price: 2050 },
      { date: '2026-12-05', price: 1960 },
      { date: '2026-12-06', price: 1880 },
      { date: '2026-12-07', price: 1800 },
    ],
  });

  assert.equal(estimate.available, true);
  assert.equal(estimate.trendDirection, 'FALLING');
  assert.equal(estimate.suggestedWindowKey, 'sell_now');
  assert.equal(estimate.confidence, 'HIGH');
});
