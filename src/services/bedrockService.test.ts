import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGroundedDemoAdvice,
  validateBedrockConfig,
} from './bedrockService';
import { validateServerEnv } from './envConfig';

test('validateBedrockConfig rejects missing or invalid region and model ID', () => {
  const missingRegion = validateBedrockConfig({ awsRegion: '', modelId: 'amazon.nova-micro-v1:0' });
  assert.equal(missingRegion.valid, false);

  const badRegion = validateBedrockConfig({ awsRegion: 'invalid_region', modelId: 'amazon.nova-micro-v1:0' });
  assert.equal(badRegion.valid, false);

  const missingModel = validateBedrockConfig({ awsRegion: 'ap-south-1', modelId: '' });
  assert.equal(missingModel.valid, false);
});

test('validateBedrockConfig preserves exact model ID or inference profile ARN verbatim without mutation', () => {
  const modelRes = validateBedrockConfig({
    awsRegion: 'ap-south-1',
    modelId: 'amazon.nova-micro-v1:0',
  });
  assert.equal(modelRes.valid, true);
  if (modelRes.valid) {
    assert.equal(modelRes.modelId, 'amazon.nova-micro-v1:0');
    assert.equal(modelRes.region, 'ap-south-1');
  }

  const profileArn =
    'arn:aws:bedrock:ap-south-1:123456789012:inference-profile/apac.anthropic.claude-3-5-sonnet-20241022-v2:0';
  const profileRes = validateBedrockConfig({
    awsRegion: 'ap-south-1',
    modelId: profileArn,
  });
  assert.equal(profileRes.valid, true);
  if (profileRes.valid) {
    assert.equal(profileRes.modelId, profileArn);
  }
});

test('validateServerEnv reports missing credentials safely and generates ephemeral session secret', () => {
  const envResult = validateServerEnv({});
  assert.equal(envResult.status.bedrockConfigured, false);
  assert.equal(envResult.status.marketLiveConfigured, false);
  assert.equal(envResult.sessionSecretIsEphemeral, true);
  assert.ok(envResult.sessionSecret.length >= 64);
  assert.ok(envResult.status.warnings.length >= 3);
});

test('buildGroundedDemoAdvice returns clearly labelled DEMO guidance in English, Bengali, and Hindi', () => {
  const ctx = {
    cropName: 'Maize',
    cropRisk: { riskLevel: 'HIGH' },
    marketPrices: { observedPriceInrPerQuintal: 2240, marketName: 'Bihta Krishi Bazar', trendDirection: 'RISING' },
  };

  const en = buildGroundedDemoAdvice({
    question: 'What should I do today with heavy rain?',
    language: 'en',
    context: ctx,
  });
  assert.equal(en.provenance, 'DEMO');
  assert.equal(en.provider, 'demo');
  assert.match(en.recommendation, /Maize/i);

  const bn = buildGroundedDemoAdvice({
    question: 'আমার ক্ষেতে পোকা লেগেছে কী করব?',
    language: 'bn',
    context: ctx,
  });
  assert.equal(bn.provenance, 'DEMO');
  assert.match(bn.recommendation, /কৃষি সম্প্রসারণ/);

  const hi = buildGroundedDemoAdvice({
    question: 'क्या मुझे फसल अभी बेचनी चाहिए?',
    language: 'hi',
    context: ctx,
  });
  assert.equal(hi.provenance, 'DEMO');
  assert.match(hi.recommendation, /2240/);
});

test('apiClient handles static SPA host responses (405 POST and 200 text/html GET) without crashing', async () => {
  const { apiClient, setAuthToken } = await import('./apiClient');
  const originalFetch = globalThis.fetch;

  try {
    // Simulate a static host like Cloudflare Workers Static Assets returning 405 on POST and 200 text/html on GET /api/*
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.startsWith('/api/')) {
        if (init?.method && init.method !== 'GET') {
          return new Response('Method Not Allowed', {
            status: 405,
            headers: { 'content-type': 'text/plain' },
          });
        }
        return new Response('<!doctype html><html><body>SPA Index</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      throw new Error('Offline in unit test');
    }) as typeof fetch;

    setAuthToken(null);
    const demoSession = await apiClient.startDemoSession('en');
    assert.equal(demoSession.isDemo, true);
    assert.ok(demoSession.farmer?.id);
    assert.ok(demoSession.farm?.cropName);

    const weatherRes = await apiClient.fetchWeather({
      lat: demoSession.farm!.latitude,
      lon: demoSession.farm!.longitude,
      crop: demoSession.farm!.cropName,
      mode: 'demo',
    });
    assert.ok(weatherRes.weather);
    assert.ok(Array.isArray(weatherRes.weather.dailyForecast));
    assert.ok(weatherRes.risk);

    const marketRes = await apiClient.fetchMarket({
      crop: 'Tomato',
      district: 'Purba Bardhaman',
      state: 'West Bengal',
      mode: 'auto',
    });
    assert.ok(marketRes.estimate);
    assert.equal(marketRes.estimate.available, true);

    const notifRes = await apiClient.fetchNotifications();
    assert.ok(Array.isArray(notifRes.notifications));
    assert.ok(notifRes.notifications.length > 0);

    const aiRes = await apiClient.askAssistant({
      question: 'When should I irrigate my tomato field?',
      language: 'en',
      context: { cropName: 'Tomato', district: 'Purba Bardhaman', state: 'West Bengal' },
    });
    assert.equal(aiRes.provenance, 'DEMO');
    assert.ok(aiRes.recommendation.length > 10);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
