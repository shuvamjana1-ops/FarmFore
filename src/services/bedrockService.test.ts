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
