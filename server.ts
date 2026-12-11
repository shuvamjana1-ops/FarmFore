import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { isKnownAppPath } from './src/utils/routing';
import type {
  AIRecommendation,
  ChatHistoryTurn,
  Farm,
  Farmer,
  FarmNotification,
  Language,
  WeatherRecord,
  WeatherSummary,
} from './src/types';
import { calculateCropRisk } from './src/features/crop-risk/riskEngine';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
  formatFullIndianLocation,
  getAllStatesAndUTs,
  getDistrictByCode,
  getDistrictsByStateCode,
  getLocationDatasetMetadata,
  getStateByCode,
  getSubdistrictByCode,
  getSubdistrictsByDistrictCode,
} from './src/features/location/locationService';
import { isValidIndianPinCode } from './src/features/location/locationValidation';
import { fetchLocationMarketIntelligence } from './src/features/market/marketService';
import { detectIndianSeason } from './src/features/recommendations/locationAwareAI';
import { resolveIndianLocationCoordinates } from './src/features/weather/geocodingService';
import { fetchOpenMeteoWeather } from './src/features/weather/weatherService';
import { isSupportedLanguage } from './src/locales';
import {
  buildGroundedDemoAdvice,
  buildGroundedFarmingPrompt,
  FARMFORE_AI_SYSTEM_PROMPT,
  invokeBedrockAdvisor,
} from './src/services/bedrockService';
import {
  buildDemoNotifications,
  buildDemoWeatherFallback,
  DEMO_FARM,
  DEMO_FARMER,
} from './src/services/demoData';
import { validateServerEnv } from './src/services/envConfig';
import { createRateLimiter } from './src/services/rateLimiter';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// In development, always bind to port 3000 (AI Studio preview proxy target) so container PORT=8080 never collides with nginx.
const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT || 3000)
    : Number(process.env.APP_PORT || 3000);

const serverEnv = validateServerEnv();
for (const warning of serverEnv.status.warnings) {
  console.warn(`[FarmFore Config] ${warning}`);
}

interface StoredUser {
  farmer: Farmer;
  passwordSalt: string;
  passwordHash: string;
}

// In-memory local development stores mirroring the 6 AWS Amplify Data models
const usersByEmail = new Map<string, StoredUser>();
const farmersById = new Map<string, Farmer>();
const farmsByFarmerId = new Map<string, Farm>();
const weatherRecordsByFarmId = new Map<string, WeatherRecord[]>();
const recommendationsByFarmerId = new Map<string, AIRecommendation[]>();
const notificationsByFarmerId = new Map<string, FarmNotification[]>();
const revokedTokens = new Map<string, number>();

// Seed clearly labelled Demo Account
farmersById.set(DEMO_FARMER.id, { ...DEMO_FARMER });
farmsByFarmerId.set(DEMO_FARMER.id, { ...DEMO_FARM });
notificationsByFarmerId.set(
  DEMO_FARMER.id,
  buildDemoNotifications(DEMO_FARMER.id, DEMO_FARM.cropName)
);

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createSessionToken(farmerId: string, isDemo: boolean): string {
  const payload = Buffer.from(
    JSON.stringify({
      farmerId,
      isDemo,
      jti: crypto.randomUUID(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', serverEnv.sessionSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string | undefined
): { farmerId: string; isDemo: boolean; exp: number } | null {
  if (!token || typeof token !== 'string') return null;
  const revokedExp = revokedTokens.get(token);
  if (revokedExp !== undefined) {
    if (revokedExp <= Date.now()) {
      revokedTokens.delete(token);
    }
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', serverEnv.sessionSecret)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      farmerId?: string;
      isDemo?: boolean;
      exp?: number;
    };
    if (!parsed.farmerId || !parsed.exp || parsed.exp < Date.now()) return null;
    return { farmerId: parsed.farmerId, isDemo: Boolean(parsed.isDemo), exp: parsed.exp };
  } catch {
    return null;
  }
}

function sanitizeString(value: unknown, maxLen = 120): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidLanguage(lang: unknown): lang is Language {
  return isSupportedLanguage(lang);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getGeminiClient(): GoogleGenAI | null {
  if (!serverEnv.geminiApiKey) return null;
  return new GoogleGenAI({
    apiKey: serverEnv.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

type AuthedRequest = express.Request & {
  authSession: { farmerId: string; isDemo: boolean; exp: number; token: string };
};

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  const session = verifySessionToken(token);
  if (!session || !token) {
    res.status(401).json({ error: 'Authentication required. Please sign in or use Demo Mode.' });
    return;
  }
  (req as AuthedRequest).authSession = { ...session, token };
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  // Safe security headers (preserve iframe compatibility; do not send X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=(self)');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline'",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          "img-src 'self' data: blob:",
          "connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://*.open-meteo.com https://*.amazonaws.com https://*.amazoncognito.com",
          "media-src 'self' blob:",
          "worker-src 'self' blob:",
          "manifest-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ')
      );
    }
    next();
  });

  const authRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 30,
    keyPrefix: 'auth',
    message: 'Too many authentication attempts. Please wait a minute and try again.',
  });

  const aiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 15,
    keyPrefix: 'ai',
    message: 'You have asked several questions quickly. Please wait a moment before asking again.',
  });

  const apiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    keyPrefix: 'api',
  });

  app.use('/api', apiRateLimiter);

  // Health & safe non-secret configuration diagnostics
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'FarmFore API',
      config: {
        awsRegion: serverEnv.status.awsRegion,
        bedrockConfigured: serverEnv.status.bedrockConfigured,
        bedrockModelConfigured: serverEnv.status.bedrockModelConfigured,
        geminiConfigured: serverEnv.status.geminiConfigured,
        marketLiveConfigured: serverEnv.status.marketLiveConfigured,
        sessionSecretConfigured: serverEnv.status.sessionSecretConfigured,
      },
    });
  });

  // --- INDIA LGD LOCATION DATABASE API ---
  app.get('/api/locations/metadata', (_req, res) => {
    res.json(getLocationDatasetMetadata());
  });

  app.get('/api/locations/states', (_req, res) => {
    res.json({
      metadata: getLocationDatasetMetadata(),
      states: getAllStatesAndUTs(),
    });
  });

  app.get('/api/locations/districts', (req, res) => {
    const stateCode = sanitizeString(req.query.stateCode, 10);
    if (!stateCode || !getStateByCode(stateCode)) {
      res.status(400).json({ error: 'Valid official LGD stateCode is required.' });
      return;
    }
    res.json({
      stateCode,
      districts: getDistrictsByStateCode(stateCode),
    });
  });

  app.get('/api/locations/subdistricts', async (req, res) => {
    const districtCode = sanitizeString(req.query.districtCode, 12);
    if (!districtCode || !getDistrictByCode(districtCode)) {
      res.status(400).json({ error: 'Valid official LGD districtCode is required.' });
      return;
    }
    const subdistricts = await getSubdistrictsByDistrictCode(districtCode);
    res.json({ districtCode, subdistricts });
  });

  app.get('/api/locations/geocode', async (req, res) => {
    const stateCode = sanitizeString(req.query.stateCode, 10);
    const districtCode = sanitizeString(req.query.districtCode, 12);
    const subdistrictName = sanitizeString(req.query.subdistrict, 80);
    const village = sanitizeString(req.query.village, 80);
    const pinCode = sanitizeString(req.query.pinCode, 10);

    const coords = await resolveIndianLocationCoordinates({
      stateCode: stateCode || undefined,
      districtCode: districtCode || undefined,
      subdistrictName: subdistrictName || undefined,
      village: village || undefined,
      pinCode: pinCode || undefined,
    });
    if (!coords) {
      res.status(404).json({ error: 'Unable to resolve coordinates for the requested Indian location.' });
      return;
    }
    res.json(coords);
  });

  // --- AUTHENTICATION ---
  app.post('/api/auth/demo', authRateLimiter, (_req, res) => {
    const farmer = farmersById.get(DEMO_FARMER.id) || { ...DEMO_FARMER };
    const farm = farmsByFarmerId.get(DEMO_FARMER.id) || { ...DEMO_FARM };
    const token = createSessionToken(farmer.id, true);
    res.json({ token, farmer, farm, isDemo: true });
  });

  app.post('/api/auth/signup', authRateLimiter, (req, res) => {
    const name = sanitizeString(req.body?.name, 80);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const preferredLanguage: Language = isValidLanguage(req.body?.preferredLanguage)
      ? req.body.preferredLanguage
      : 'en';

    if (!name || !isValidEmail(email) || password.length < 6 || password.length > 128) {
      res
        .status(400)
        .json({ error: 'Valid name, email address, and password (6–128 chars) are required.' });
      return;
    }
    if (usersByEmail.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const id = `farmer-${crypto.randomUUID()}`;
    const farmer: Farmer = {
      id,
      name,
      email,
      preferredLanguage,
      country: 'India',
      stateCode: '',
      stateName: '',
      districtCode: '',
      districtName: '',
      subdistrictCode: '',
      subdistrictName: '',
      village: '',
      district: '',
      state: '',
      pinCode: '',
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    const { salt, hash } = hashPassword(password);
    usersByEmail.set(email, { farmer, passwordSalt: salt, passwordHash: hash });
    farmersById.set(id, farmer);
    notificationsByFarmerId.set(id, []);
    recommendationsByFarmerId.set(id, []);

    const token = createSessionToken(id, false);
    res.status(201).json({ token, farmer, farm: null, isDemo: false });
  });

  app.post('/api/auth/login', authRateLimiter, (req, res) => {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const stored = usersByEmail.get(email);
    if (!stored || !verifyPassword(password, stored.passwordSalt, stored.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const farmer = farmersById.get(stored.farmer.id) || stored.farmer;
    const farm = farmsByFarmerId.get(farmer.id) || null;
    const token = createSessionToken(farmer.id, false);
    res.json({ token, farmer, farm, isDemo: false });
  });

  app.post('/api/auth/logout', requireAuth, (req, res) => {
    const { token, exp } = (req as AuthedRequest).authSession;
    const now = Date.now();
    for (const [revokedToken, expiresAt] of revokedTokens.entries()) {
      if (expiresAt <= now) {
        revokedTokens.delete(revokedToken);
      }
    }
    revokedTokens.set(token, exp);
    res.json({ ok: true });
  });

  // --- FARMER PROFILE & FARM ONBOARDING (Owner-scoped) ---
  app.get('/api/profile', requireAuth, (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const farmer = farmersById.get(farmerId);
    if (!farmer) {
      res.status(404).json({ error: 'Farmer profile not found.' });
      return;
    }
    const farm = farmsByFarmerId.get(farmerId) || null;
    res.json({ farmer, farm });
  });

  app.put('/api/profile', requireAuth, async (req, res) => {
    const { farmerId, isDemo } = (req as AuthedRequest).authSession;
    const existingFarmer = farmersById.get(farmerId);
    if (!existingFarmer) {
      res.status(404).json({ error: 'Farmer profile not found.' });
      return;
    }

    const name = sanitizeString(req.body?.name, 80) || existingFarmer.name;
    const preferredLanguage: Language = isValidLanguage(req.body?.preferredLanguage)
      ? req.body.preferredLanguage
      : existingFarmer.preferredLanguage;
    const country = sanitizeString(req.body?.country, 40) || 'India';
    const rawStateCode = sanitizeString(req.body?.stateCode, 10);
    const rawStateName = sanitizeString(req.body?.stateName ?? req.body?.state, 80);
    const rawDistrictCode = sanitizeString(req.body?.districtCode, 12);
    const rawDistrictName = sanitizeString(req.body?.districtName ?? req.body?.district, 80);
    const rawSubdistrictCode = sanitizeString(req.body?.subdistrictCode, 16);
    const rawSubdistrictName = sanitizeString(req.body?.subdistrictName, 80);
    const village = sanitizeString(req.body?.village, 80);
    const pinCode = sanitizeString(req.body?.pinCode, 12);
    const cropName = sanitizeString(req.body?.cropName, 60);
    const landSize = Number(req.body?.landSize);
    const sowingDate = sanitizeString(req.body?.sowingDate, 20);

    // Resolve official LGD State/UT and District
    const resolvedState =
      getStateByCode(rawStateCode) || findStateByNameOrAlias(rawStateName);
    const resolvedDistrict =
      getDistrictByCode(rawDistrictCode) ||
      findDistrictByNameOrAlias(rawDistrictName, resolvedState?.code);

    if (
      !resolvedState ||
      !resolvedDistrict ||
      resolvedDistrict.stateCode !== resolvedState.code ||
      !cropName ||
      !Number.isFinite(landSize) ||
      landSize <= 0 ||
      landSize > 500
    ) {
      res.status(400).json({
        error:
          'Please select a valid Indian State/UT, a District belonging to that State/UT, crop name, and valid land size in acres.',
      });
      return;
    }

    if (pinCode && !isValidIndianPinCode(pinCode)) {
      res.status(400).json({ error: 'PIN code must be a valid 6-digit Indian postal code.' });
      return;
    }

    let subdistrictCode = rawSubdistrictCode || undefined;
    let subdistrictName = rawSubdistrictName || undefined;
    if (subdistrictCode) {
      const sd = await getSubdistrictByCode(subdistrictCode);
      if (sd && sd.districtCode === resolvedDistrict.code) {
        subdistrictName = sd.name;
      } else {
        subdistrictCode = undefined;
        subdistrictName = undefined;
      }
    }

    const geocoded = await resolveIndianLocationCoordinates({
      stateCode: resolvedState.code,
      stateName: resolvedState.name,
      districtCode: resolvedDistrict.code,
      districtName: resolvedDistrict.name,
      subdistrictName,
      village,
      pinCode,
    });

    if (!geocoded) {
      res.status(422).json({
        error: `Unable to resolve verified weather coordinates for ${resolvedDistrict.name}, ${resolvedState.name}. Please check connectivity and retry.`,
      });
      return;
    }

    const updatedFarmer: Farmer = {
      ...existingFarmer,
      name,
      preferredLanguage,
      country,
      stateCode: resolvedState.code,
      stateName: resolvedState.name,
      districtCode: resolvedDistrict.code,
      districtName: resolvedDistrict.name,
      subdistrictCode,
      subdistrictName,
      village,
      district: resolvedDistrict.name,
      state: resolvedState.name,
      pinCode,
    };
    farmersById.set(farmerId, updatedFarmer);

    const existingFarm = farmsByFarmerId.get(farmerId);
    const updatedFarm: Farm = {
      id: existingFarm?.id || `farm-${crypto.randomUUID()}`,
      farmerId,
      cropName,
      landSize: Number(landSize.toFixed(2)),
      sowingDate: sowingDate || undefined,
      latitude: geocoded.latitude,
      longitude: geocoded.longitude,
      locationSource: geocoded.locationSource,
      createdAt: existingFarm?.createdAt || new Date().toISOString(),
    };
    farmsByFarmerId.set(farmerId, updatedFarm);

    if (!notificationsByFarmerId.get(farmerId)?.length) {
      notificationsByFarmerId.set(
        farmerId,
        buildDemoNotifications(farmerId, updatedFarm.cropName).map((n) => ({
          ...n,
          provenance: isDemo ? 'DEMO' : 'LIVE',
        }))
      );
    }

    res.json({ farmer: updatedFarmer, farm: updatedFarm, geocoded });
  });

  // --- WEATHER & TRANSPARENT CROP RISK ---
  app.get('/api/weather', requireAuth, async (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const farmer = farmersById.get(farmerId);
    const farm = farmsByFarmerId.get(farmerId);
    const lat = Number(req.query.lat ?? farm?.latitude ?? DEMO_FARM.latitude);
    const lon = Number(req.query.lon ?? farm?.longitude ?? DEMO_FARM.longitude);
    const cropName = sanitizeString(req.query.crop, 60) || farm?.cropName || DEMO_FARM.cropName;
    const forceDemo = req.query.mode === 'demo';
    const customRainLimit = req.query.rainLimit ? Number(req.query.rainLimit) : undefined;

    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lon) ||
      lon < -180 ||
      lon > 180
    ) {
      res.status(400).json({ error: 'Invalid location coordinates.' });
      return;
    }

    const locationLabel = farmer
      ? formatFullIndianLocation({
          village: farmer.village,
          districtName: farmer.districtName || farmer.district,
          stateName: farmer.stateName || farmer.state,
          country: farmer.country,
        })
      : undefined;

    let weather: WeatherSummary;
    if (forceDemo) {
      weather = {
        ...buildDemoWeatherFallback(),
        locationLabel,
        locationSource: farm?.locationSource,
        latitude: lat,
        longitude: lon,
      };
    } else {
      try {
        weather = await fetchOpenMeteoWeather({
          latitude: lat,
          longitude: lon,
          locationLabel,
          locationSource: farm?.locationSource,
        });
      } catch (err) {
        console.info('[FarmFore Weather] Open-Meteo unreachable:', err instanceof Error ? err.message : err);
        res.status(503).json({
          error:
            'Live weather service (Open-Meteo) is currently unavailable. Please retry or switch to clearly labelled Demo Weather.',
          code: 'WEATHER_UNAVAILABLE',
        });
        return;
      }
    }

    const thresholdOverrides =
      customRainLimit &&
      Number.isFinite(customRainLimit) &&
      customRainLimit >= 5 &&
      customRainLimit <= 150
        ? {
            maxDailyRainMmHigh: customRainLimit,
            maxDailyRainMmModerate: Math.max(5, Math.round(customRainLimit * 0.5)),
          }
        : undefined;

    const risk = calculateCropRisk({
      cropName,
      currentTemperature: weather.temperature,
      currentHumidity: weather.humidity,
      currentRainfallMm: weather.rainfall,
      currentWindSpeedKmh: weather.windSpeed,
      dailyForecast: weather.dailyForecast,
      thresholdOverrides,
    });

    // Persist WeatherRecord snapshot strictly scoped to owner's farm
    if (farm && farm.farmerId === farmerId) {
      const records = weatherRecordsByFarmId.get(farm.id) || [];
      records.unshift({
        id: `wr-${crypto.randomUUID()}`,
        farmId: farm.id,
        temperature: weather.temperature,
        humidity: weather.humidity,
        rainfall: weather.rainfall,
        rainfallProbability: weather.rainfallProbability,
        windSpeed: weather.windSpeed,
        riskLevel: risk.riskLevel,
        riskExplanation: risk.summaryKey,
        recordedAt: weather.recordedAt,
      });
      weatherRecordsByFarmId.set(farm.id, records.slice(0, 20));

      // Emit a live HIGH weather alert if one was not already logged today
      if (weather.provenance === 'LIVE' && risk.riskLevel === 'HIGH') {
        const currentAlerts = notificationsByFarmerId.get(farmerId) || [];
        const todayKey = new Date().toISOString().slice(0, 10);
        const alreadySentToday = currentAlerts.some(
          (n) =>
            n.category === 'WEATHER' &&
            n.provenance === 'LIVE' &&
            n.createdAt.startsWith(todayKey)
        );
        if (!alreadySentToday) {
          currentAlerts.unshift({
            id: `notif-live-weather-${crypto.randomUUID()}`,
            farmerId,
            title: `High Weather Risk Alert for ${cropName}`,
            message: `Open-Meteo forecast triggered a High Risk score (${risk.score}/100) for ${cropName}. Review drainage and crop protection steps.`,
            severity: 'HIGH',
            category: 'WEATHER',
            createdAt: new Date().toISOString(),
            readStatus: false,
            provenance: 'LIVE',
          });
          notificationsByFarmerId.set(farmerId, currentAlerts.slice(0, 30));
        }
      }
    }

    res.json({ weather, risk });
  });

  app.get('/api/weather/history', requireAuth, (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const farm = farmsByFarmerId.get(farmerId);
    if (!farm || farm.farmerId !== farmerId) {
      res.json({ records: [] });
      return;
    }
    res.json({ records: weatherRecordsByFarmId.get(farm.id) || [] });
  });

  // --- SMART MARKET INTELLIGENCE (Location-Strict India-Wide) ---
  app.get('/api/market', requireAuth, async (req, res) => {
    const { farmerId, isDemo } = (req as AuthedRequest).authSession;
    const farm = farmsByFarmerId.get(farmerId);
    const farmer = farmersById.get(farmerId);

    const cropName = sanitizeString(req.query.crop, 60) || farm?.cropName || 'Tomato';
    const hasStateParam = Object.prototype.hasOwnProperty.call(req.query, 'state');
    const hasDistrictParam = Object.prototype.hasOwnProperty.call(req.query, 'district');

    const stateName = hasStateParam
      ? sanitizeString(req.query.state, 80)
      : farmer?.stateName || farmer?.state || 'West Bengal';
    const districtName = hasDistrictParam
      ? sanitizeString(req.query.district, 80)
      : farmer?.districtName || farmer?.district || 'Purba Bardhaman';
    const selectedMarketName = sanitizeString(req.query.market, 80) || undefined;
    const mode =
      req.query.mode === 'unavailable'
        ? 'unavailable'
        : req.query.mode === 'demo'
          ? 'demo'
          : 'auto';

    const marketResponse = await fetchLocationMarketIntelligence({
      cropName,
      stateName: stateName || undefined,
      districtName: districtName || undefined,
      selectedMarketName,
      mode,
      apiKey: serverEnv.dataGovApiKey,
      allowDemoFallback: !serverEnv.dataGovApiKey || isDemo || mode === 'demo',
    });

    res.json(marketResponse);
  });

  // --- NOTIFICATIONS (Owner-scoped) ---
  app.get('/api/notifications', requireAuth, (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const list = (notificationsByFarmerId.get(farmerId) || []).filter(
      (item) => item.farmerId === farmerId
    );
    res.json({ notifications: list });
  });

  app.post('/api/notifications/read', requireAuth, (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const notificationId = sanitizeString(req.body?.id, 100);
    const markAll = Boolean(req.body?.all);
    const list = notificationsByFarmerId.get(farmerId) || [];

    const updated = list.map((item) => {
      if (item.farmerId !== farmerId) return item;
      if (markAll || (notificationId && item.id === notificationId)) {
        return { ...item, readStatus: true };
      }
      return item;
    });
    notificationsByFarmerId.set(farmerId, updated);
    res.json({ notifications: updated });
  });

  // --- AI RECOMMENDATIONS HISTORY (Owner-scoped) ---
  app.get('/api/recommendations', requireAuth, (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const list = (recommendationsByFarmerId.get(farmerId) || []).filter(
      (item) => item.farmerId === farmerId
    );
    res.json({ recommendations: list });
  });

  // --- AI AUDIO SPEECH TRANSCRIPTION (Bengali, Hindi, English via gemini-3.5-transcribe) ---
  app.post('/api/ai/transcribe', requireAuth, aiRateLimiter, async (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const farmer = farmersById.get(farmerId);
    const rawBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const mimeType = sanitizeString(req.body?.mimeType, 60) || 'audio/webm';
    const language: Language = isValidLanguage(req.body?.language)
      ? req.body.language
      : farmer?.preferredLanguage || 'en';

    if (!rawBase64) {
      res.status(400).json({ error: 'Audio recording payload is required.' });
      return;
    }

    const cleanBase64 = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
    if (cleanBase64.length > 4_000_000) {
      res.status(413).json({ error: 'Audio recording is too long. Please keep voice questions under 30 seconds.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Server audio transcription is unavailable. Please use a browser with Web Speech API support or type your question.',
      });
      return;
    }

    const languageInstruction =
      language === 'bn'
        ? 'Transcribe this spoken Bengali (বাংলা) agricultural question accurately in Bengali script. Return only the transcribed text without quotes or commentary.'
        : language === 'hi'
          ? 'Transcribe this spoken Hindi (हिन्दी) agricultural question accurately in Devanagari script. Return only the transcribed text without quotes or commentary.'
          : 'Transcribe this spoken agricultural question accurately in the language spoken (English, Bengali, or Hindi). Return only the transcribed text without quotes or commentary.';

    try {
      const transcribeWithModel = async (
        model: 'gemini-3.5-transcribe' | 'gemini-3.1-flash-lite'
      ) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType.split(';')[0] || 'audio/webm',
                  data: cleanBase64,
                },
              },
              { text: languageInstruction },
            ],
          },
        });

      let response;
      try {
        response = await transcribeWithModel('gemini-3.5-transcribe');
      } catch {
        response = await transcribeWithModel('gemini-3.1-flash-lite');
      }

      const transcript = (response.text || '').trim();
      res.json({ transcript, language });
    } catch (err) {
      console.warn(
        '[FarmFore Speech] Audio transcription fallback:',
        err instanceof Error ? err.message : err
      );
      res.status(503).json({
        error:
          'Unable to transcribe audio right now. Please try speaking again or type your question.',
      });
    }
  });

  // Track temporary per-model quota exhaustion so subsequent turns immediately route to fallback models
  const exhaustedGeminiModels = new Map<string, number>();

  // --- AI AGRICULTURAL ASSISTANT (Amazon Bedrock primary -> Gemini local prototype -> Grounded Demo Fallback) ---
  app.post('/api/ai/chat', requireAuth, aiRateLimiter, async (req, res) => {
    const { farmerId } = (req as AuthedRequest).authSession;
    const farmer = farmersById.get(farmerId);
    const farm = farmsByFarmerId.get(farmerId);

    const question = sanitizeString(req.body?.question, 500);
    const language: Language = isValidLanguage(req.body?.language)
      ? req.body.language
      : farmer?.preferredLanguage || 'en';
    const rawContextObj =
      typeof req.body?.context === 'object' &&
      req.body.context !== null &&
      !Array.isArray(req.body.context)
        ? (req.body.context as Record<string, unknown>)
        : {};
    const allowedClientContextKeys = [
      'weatherSummary',
      'cropRisk',
      'marketPrices',
      'riskLevel',
    ] as const;
    const clientContext: Record<string, unknown> = {};
    for (const key of allowedClientContextKeys) {
      if (Object.prototype.hasOwnProperty.call(rawContextObj, key) && rawContextObj[key] !== undefined) {
        clientContext[key] = rawContextObj[key];
      }
    }
    const rawHistory: ChatHistoryTurn[] = Array.isArray(req.body?.history)
      ? req.body.history
          .filter(
            (item: unknown): item is ChatHistoryTurn =>
              typeof item === 'object' &&
              item !== null &&
              ((item as ChatHistoryTurn).role === 'user' ||
                (item as ChatHistoryTurn).role === 'assistant') &&
              typeof (item as ChatHistoryTurn).text === 'string' &&
              (item as ChatHistoryTurn).text.trim().length > 0
          )
          .slice(-6)
          .map((item: ChatHistoryTurn) => ({
            role: item.role,
            text: item.text.trim().slice(0, 500),
          }))
      : [];

    if (!question) {
      res.status(400).json({ error: 'Please enter a farming question.' });
      return;
    }

    const season = detectIndianSeason(farm?.sowingDate);
    const groundedContext = {
      ...clientContext,
      farmerName: farmer?.name || 'Farmer',
      cropName: farm?.cropName || 'Unknown',
      landSizeAcres: farm?.landSize || null,
      sowingDate: farm?.sowingDate || null,
      season,
      crop: {
        cropName: farm?.cropName || 'Unknown',
        landSizeAcres: farm?.landSize || null,
        sowingDate: farm?.sowingDate || undefined,
        season,
      },
      location: farmer
        ? {
            country: farmer.country || 'India',
            stateCode: farmer.stateCode || '',
            stateName: farmer.stateName || farmer.state,
            districtCode: farmer.districtCode || '',
            districtName: farmer.districtName || farmer.district,
            subdistrictName: farmer.subdistrictName || undefined,
            village: farmer.village || undefined,
            latitude: farm?.latitude,
            longitude: farm?.longitude,
            locationSource: farm?.locationSource,
          }
        : null,
    };

    const persistRecommendation = (rec: AIRecommendation) => {
      const existing = recommendationsByFarmerId.get(farmerId) || [];
      existing.unshift(rec);
      recommendationsByFarmerId.set(farmerId, existing.slice(0, 25));
    };

    const lowerQ = question.toLowerCase();
    const category: AIRecommendation['category'] =
      lowerQ.includes('sell') || lowerQ.includes('price') || lowerQ.includes('mandi')
        ? 'MARKET'
        : lowerQ.includes('rain') || lowerQ.includes('weather') || lowerQ.includes('heat')
          ? 'WEATHER'
          : lowerQ.includes('pest') || lowerQ.includes('leaf') || lowerQ.includes('fertilizer')
            ? 'CROP_CARE'
            : 'GENERAL';

    const freeTierOnly = (process.env.AI_FREE_TIER_ONLY || 'true').toLowerCase() !== 'false';

    // 1. Optional Amazon Bedrock (only invoked when AI_FREE_TIER_ONLY=false and Bedrock is explicitly configured)
    if (!freeTierOnly && serverEnv.status.bedrockConfigured) {
      try {
        const bedrockResult = await invokeBedrockAdvisor({
          question,
          language,
          context: groundedContext,
          history: rawHistory,
          awsRegion: serverEnv.awsRegion,
          modelId: serverEnv.bedrockModelId,
        });

        const rec: AIRecommendation = {
          id: `rec-${crypto.randomUUID()}`,
          farmerId,
          farmId: farm?.id || 'unknown',
          recommendation: bedrockResult.recommendation,
          language,
          category,
          provider: 'amazon-bedrock',
          provenance: 'LIVE',
          modelUsed: bedrockResult.modelUsed,
          createdAt: new Date().toISOString(),
        };
        persistRecommendation(rec);
        res.json(rec);
        return;
      } catch (bedrockErr) {
        console.warn(
          '[FarmFore Bedrock] Invocation fallback:',
          bedrockErr instanceof Error ? bedrockErr.message : bedrockErr
        );
      }
    }

    // 2. Gemini API (Local prototyping / AI Studio preview fallback)
    const ai = getGeminiClient();
    if (ai) {
      const historyBlock =
        rawHistory.length > 0
          ? `Recent Conversation History:\n${rawHistory
              .map((h) => `${h.role === 'user' ? 'Farmer' : 'FarmFore AI'}: ${h.text}`)
              .join('\n')}\n\n`
          : '';
      const prompt = `${historyBlock}${buildGroundedFarmingPrompt({
        question,
        language,
        context: groundedContext,
      })}`;

      const candidateModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      const callGeminiModel = async (model: (typeof candidateModels)[number]) => {
        return ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: FARMFORE_AI_SYSTEM_PROMPT,
            ...(model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });
      };

      for (const candidateModel of candidateModels) {
        const exhaustedUntil = exhaustedGeminiModels.get(candidateModel) || 0;
        if (Date.now() < exhaustedUntil) {
          continue;
        }

        try {
          const response = await callGeminiModel(candidateModel);
          const answer = (response.text || '').trim();
          if (answer) {
            const rec: AIRecommendation = {
              id: `rec-${crypto.randomUUID()}`,
              farmerId,
              farmId: farm?.id || 'unknown',
              recommendation: answer,
              language,
              category,
              provider: 'gemini',
              provenance: 'LIVE',
              modelUsed: candidateModel,
              createdAt: new Date().toISOString(),
            };
            persistRecommendation(rec);
            res.json(rec);
            return;
          }
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : String(err);
          const isQuotaExhausted =
            errMsg.includes('429') ||
            errMsg.includes('RESOURCE_EXHAUSTED') ||
            errMsg.includes('Quota exceeded') ||
            errMsg.includes('rate-limit');
          if (isQuotaExhausted) {
            // Put this model on a 1-hour cooldown and immediately try the next fallback model
            exhaustedGeminiModels.set(candidateModel, Date.now() + 60 * 60 * 1000);
          }
          console.warn(
            `[FarmFore AI] Model ${candidateModel} unavailable (${isQuotaExhausted ? 'quota limit reached' : 'transient error'}), falling back.`
          );
        }
      }
    }

    // 3. Clearly Labelled Grounded Demo Fallback (when neither AWS Bedrock nor Gemini is available or quota is reached)
    const fallback = buildGroundedDemoAdvice({
      question,
      language,
      context: groundedContext,
    });
    const demoRec: AIRecommendation = {
      id: `rec-${crypto.randomUUID()}`,
      farmerId,
      farmId: farm?.id || 'unknown',
      recommendation: fallback.recommendation,
      language,
      category,
      provider: 'demo',
      provenance: 'DEMO',
      modelUsed: fallback.modelUsed,
      createdAt: new Date().toISOString(),
    };
    persistRecommendation(demoRec);
    res.json(demoRec);
  });

  // Dynamic SEO endpoints (robots.txt and sitemap.xml)
  const getSiteOrigin = (_req: express.Request): string => {
    const envUrl = (process.env.APP_URL || 'https://farmfore.shuvamjana1.workers.dev')
      .trim()
      .replace(/\/+$/, '');
    return envUrl;
  };

  app.get('/robots.txt', (req, res) => {
    const origin = getSiteOrigin(req);
    res.type('text/plain; charset=utf-8').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /weather',
        'Allow: /market',
        'Allow: /ai-assistant',
        'Allow: /about',
        'Allow: /help',
        'Allow: /contact',
        'Allow: /privacy',
        'Allow: /terms',
        'Disallow: /dashboard',
        'Disallow: /profile',
        'Disallow: /onboarding',
        'Disallow: /notifications',
        'Disallow: /login',
        'Disallow: /register',
        'Disallow: /api/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = getSiteOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const publicPaths = [
      { path: '/', priority: '1.0', freq: 'weekly' },
      { path: '/weather', priority: '0.9', freq: 'daily' },
      { path: '/market', priority: '0.9', freq: 'daily' },
      { path: '/ai-assistant', priority: '0.9', freq: 'weekly' },
      { path: '/about', priority: '0.6', freq: 'monthly' },
      { path: '/help', priority: '0.6', freq: 'monthly' },
      { path: '/contact', priority: '0.5', freq: 'monthly' },
      { path: '/privacy', priority: '0.4', freq: 'yearly' },
      { path: '/terms', priority: '0.4', freq: 'yearly' },
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicPaths
      .map(
        (item) =>
          `  <url>\n    <loc>${origin}${item.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${item.freq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>\n`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // Unknown API endpoints return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isAssetOrInternalPath = (reqPath: string): boolean => {
    if (
      reqPath.startsWith('/@') ||
      reqPath.startsWith('/src/') ||
      reqPath.startsWith('/node_modules/') ||
      reqPath.startsWith('/assets/') ||
      reqPath.startsWith('/__vite') ||
      reqPath.startsWith('/dev-sw') ||
      reqPath.startsWith('/workbox-') ||
      reqPath === '/sw.js' ||
      reqPath === '/registerSW.js' ||
      reqPath === '/manifest.webmanifest'
    ) {
      return true;
    }
    return /\.[a-z0-9]{2,8}$/i.test(reqPath);
  };

  const httpServer = http.createServer(app);

  // Mount Vite middleware in development or serve production build in dist/
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      const status = isKnownAppPath(req.path) ? 200 : 404;
      res.status(status).sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });
    if (hmrDisabled) {
      // Vite 8 still injects /@vite/client with a WebSocket attempt even when hmr/ws are false;
      // serve a clean ES module shim that preserves dev CSS injection without opening a WebSocket.
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    // Serve real HTTP 404 status for unknown non-asset page routes while rendering the SPA 404 UI
    app.get('*', async (req, res, next) => {
      if (isAssetOrInternalPath(req.path) || isKnownAppPath(req.path)) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  // Catch-all Express error handler so unexpected route exceptions never crash the server
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error('[FarmFore] Unhandled server error:', err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Internal server error. Please try again.' });
      }
    }
  );

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[FarmFore] Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[FarmFore] Failed to start server:', err);
  process.exit(1);
});
