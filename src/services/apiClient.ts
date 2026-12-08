import { calculateCropRisk } from '../features/crop-risk/riskEngine';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
  formatFullIndianLocation,
  getDistrictByCode,
  getStateByCode,
  getSubdistrictByCode,
} from '../features/location/locationService';
import { isValidIndianPinCode } from '../features/location/locationValidation';
import { fetchLocationMarketIntelligence } from '../features/market/marketService';
import { buildGroundedDemoAdvice } from '../features/recommendations/locationAwareAI';
import { resolveIndianLocationCoordinates } from '../features/weather/geocodingService';
import { fetchOpenMeteoWeather } from '../features/weather/weatherService';
import {
  buildDemoNotifications,
  buildDemoWeatherFallback,
  DEMO_FARM,
  DEMO_FARMER,
} from './demoData';
import type {
  AIRecommendation,
  AuthSession,
  ChatHistoryTurn,
  CropRiskAssessment,
  Farm,
  Farmer,
  FarmNotification,
  Language,
  SellingWindowEstimate,
  WeatherSummary,
} from '../types';

// Keep auth Bearer token strictly in JS memory (never localStorage/sessionStorage)
let inMemoryToken: string | null = null;

// Client-side state used when running in Demo Mode or on static deployments (e.g., Cloudflare Workers static assets)
let clientActiveFarmer: Farmer = { ...DEMO_FARMER };
let clientActiveFarm: Farm | null = { ...DEMO_FARM };
let clientNotifications: FarmNotification[] = buildDemoNotifications(
  DEMO_FARMER.id,
  DEMO_FARM.cropName
);
let clientRecommendations: AIRecommendation[] = [];

const CLIENT_ACCOUNTS_STORAGE_KEY = 'farmfore_client_accounts_v1';

interface ClientStoredAccount {
  farmer: Farmer;
  farm: Farm | null;
  passwordSalt: string;
  passwordHash: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashClientPassword(
  password: string,
  saltHex?: string
): Promise<{ salt: string; hash: string }> {
  const cryptoApi = globalThis.crypto;
  const actualSalt =
    saltHex ||
    (cryptoApi?.getRandomValues
      ? bytesToHex(cryptoApi.getRandomValues(new Uint8Array(16)))
      : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);

  if (cryptoApi?.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await cryptoApi.subtle.importKey(
      'raw',
      enc.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await cryptoApi.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: enc.encode(actualSalt),
        iterations: 100_000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return { salt: actualSalt, hash: `pbkdf2:${bytesToHex(new Uint8Array(derivedBits))}` };
  }

  // Fallback only when WebCrypto SubtleCrypto is unavailable (e.g. non-secure HTTP context)
  let h1 = 0x811c9dc5;
  const input = `${actualSalt}:${password}`;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return { salt: actualSalt, hash: `fnv1a:${(h1 >>> 0).toString(16)}` };
}

function loadClientAccounts(): Record<string, ClientStoredAccount> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CLIENT_ACCOUNTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ClientStoredAccount>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveClientAccounts(accounts: Record<string, ClientStoredAccount>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CLIENT_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function isClientFallbackToken(token: string | null): boolean {
  if (!token) return false;
  return (
    token === 'offline-demo' ||
    token === 'client-demo-session' ||
    token.startsWith('client-user-')
  );
}

let backendMode: 'unknown' | 'live' | 'static' = 'unknown';

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
  if (token === null) {
    backendMode = 'unknown';
  }
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function isBackendUnavailableError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return (
      err.code === 'STATIC_HOST_FALLBACK' ||
      err.status === 405 ||
      err.status === 404 ||
      err.status === 502 ||
      err.status === 503 ||
      err.status === 504
    );
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return (
      err.name === 'AbortError' ||
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('load failed')
    );
  }
  return false;
}

async function probeStaticHostIfUnknown(): Promise<void> {
  if (backendMode !== 'unknown') return;
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      backendMode = 'live';
    } else {
      backendMode = 'static';
    }
  } catch {
    backendMode = 'static';
  }
}

async function apiRequest<T>(path: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
  const method = (init?.method || 'GET').toUpperCase();
  if (method !== 'GET' && backendMode === 'unknown') {
    await probeStaticHostIfUnknown();
  }
  if (backendMode === 'static') {
    throw new ApiError(
      'Static SPA deployment detected; using client-side agricultural data engine.',
      503,
      'STATIC_HOST_FALLBACK'
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(path, {
      ...init,
      headers,
      signal: init?.signal ?? controller.signal,
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    // Static SPA hosts (e.g., Cloudflare Workers static assets) return 200 text/html for GET /api/* routes.
    // Treat any non-JSON response on /api/* as a static host fallback rather than returning `{}`.
    if (!isJson) {
      backendMode = 'static';
      throw new ApiError(
        `API endpoint returned non-JSON response (${res.status})`,
        res.ok ? 503 : res.status,
        'STATIC_HOST_FALLBACK'
      );
    }

    const payload = (await res.json().catch(() => null)) as
      | { error?: unknown; code?: unknown }
      | null;

    if (!res.ok || !payload || typeof payload !== 'object') {
      const message =
        typeof payload?.error === 'string'
          ? payload.error
          : `Request failed with status ${res.status}`;
      const code = typeof payload?.code === 'string' ? payload.code : undefined;
      throw new ApiError(message, res.status, code);
    }

    backendMode = 'live';
    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}

export const apiClient = {
  async startDemoSession(preferredLanguage: Language = 'en'): Promise<AuthSession> {
    try {
      const data = await apiRequest<AuthSession>('/api/auth/demo', { method: 'POST' });
      if (data && data.token && data.farmer) {
        setAuthToken(data.token);
        clientActiveFarmer = data.farmer;
        clientActiveFarm = data.farm ?? { ...DEMO_FARM };
        return data;
      }
      throw new ApiError('Invalid demo session response', 503, 'STATIC_HOST_FALLBACK');
    } catch {
      clientActiveFarmer = {
        ...DEMO_FARMER,
        preferredLanguage: preferredLanguage || DEMO_FARMER.preferredLanguage,
      };
      clientActiveFarm = { ...DEMO_FARM };
      clientNotifications = buildDemoNotifications(
        clientActiveFarmer.id,
        clientActiveFarm.cropName
      );
      const fallbackSession: AuthSession = {
        token: 'client-demo-session',
        farmer: clientActiveFarmer,
        farm: clientActiveFarm,
        isDemo: true,
      };
      setAuthToken(fallbackSession.token);
      return fallbackSession;
    }
  },

  async signUp(input: {
    name: string;
    email: string;
    password: string;
    preferredLanguage: Language;
  }): Promise<AuthSession> {
    try {
      const data = await apiRequest<AuthSession>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setAuthToken(data.token);
      clientActiveFarmer = data.farmer;
      clientActiveFarm = data.farm;
      return data;
    } catch (err) {
      if (!isBackendUnavailableError(err)) {
        throw err;
      }
      const cleanName = input.name.trim().slice(0, 80);
      const cleanEmail = input.email.trim().toLowerCase().slice(0, 120);
      if (
        !cleanName ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
        input.password.length < 6
      ) {
        throw new ApiError(
          'Valid name, email address, and password (6–128 chars) are required.',
          400
        );
      }
      const accounts = loadClientAccounts();
      if (accounts[cleanEmail]) {
        throw new ApiError(
          'An account with this email already exists. Please sign in.',
          409
        );
      }
      const farmer: Farmer = {
        id: `farmer-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        preferredLanguage: input.preferredLanguage || 'en',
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
      const { salt, hash } = await hashClientPassword(input.password);
      accounts[cleanEmail] = {
        farmer,
        farm: null,
        passwordSalt: salt,
        passwordHash: hash,
      };
      saveClientAccounts(accounts);
      clientActiveFarmer = farmer;
      clientActiveFarm = null;
      clientNotifications = [];
      const token = `client-user-${farmer.id}`;
      setAuthToken(token);
      return {
        token,
        farmer,
        farm: null,
        isDemo: false,
      };
    }
  },

  async login(input: { email: string; password: string }): Promise<AuthSession> {
    try {
      const data = await apiRequest<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setAuthToken(data.token);
      clientActiveFarmer = data.farmer;
      clientActiveFarm = data.farm;
      return data;
    } catch (err) {
      if (!isBackendUnavailableError(err)) {
        throw err;
      }
      const cleanEmail = input.email.trim().toLowerCase();
      const accounts = loadClientAccounts();
      const stored = accounts[cleanEmail];
      if (!stored || !stored.passwordSalt || !stored.passwordHash) {
        throw new ApiError('Invalid email or password.', 401);
      }
      const { hash: candidateHash } = await hashClientPassword(input.password, stored.passwordSalt);
      if (!timingSafeHexEqual(candidateHash, stored.passwordHash)) {
        throw new ApiError('Invalid email or password.', 401);
      }
      clientActiveFarmer = stored.farmer;
      clientActiveFarm = stored.farm;
      clientNotifications = stored.farm
        ? buildDemoNotifications(stored.farmer.id, stored.farm.cropName)
        : [];
      const token = `client-user-${stored.farmer.id}`;
      setAuthToken(token);
      return {
        token,
        farmer: stored.farmer,
        farm: stored.farm,
        isDemo: false,
      };
    }
  },

  async logout(): Promise<void> {
    const token = inMemoryToken;
    setAuthToken(null);
    if (token && !isClientFallbackToken(token)) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
      } catch {
        // Best-effort server token revocation when offline
      }
    }
  },

  async updateProfile(input: {
    name: string;
    preferredLanguage: Language;
    country?: string;
    stateCode: string;
    stateName: string;
    districtCode: string;
    districtName: string;
    subdistrictCode?: string;
    subdistrictName?: string;
    village?: string;
    district?: string;
    state?: string;
    pinCode?: string;
    cropName: string;
    landSize: number;
    sowingDate?: string;
  }): Promise<{ farmer: Farmer; farm: Farm }> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const res = await apiRequest<{ farmer: Farmer; farm: Farm }>('/api/profile', {
          method: 'PUT',
          body: JSON.stringify(input),
        });
        if (res && res.farmer && res.farm) {
          clientActiveFarmer = res.farmer;
          clientActiveFarm = res.farm;
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }

    // Client-side LGD location validation + Open-Meteo coordinate resolution
    const resolvedState =
      getStateByCode(input.stateCode) || findStateByNameOrAlias(input.stateName || input.state);
    const resolvedDistrict =
      getDistrictByCode(input.districtCode) ||
      findDistrictByNameOrAlias(input.districtName || input.district, resolvedState?.code);

    const cropName = input.cropName.trim().slice(0, 60);
    const landSize = Number(input.landSize);

    if (
      !resolvedState ||
      !resolvedDistrict ||
      resolvedDistrict.stateCode !== resolvedState.code ||
      !cropName ||
      !Number.isFinite(landSize) ||
      landSize <= 0 ||
      landSize > 500
    ) {
      throw new ApiError(
        'Please select a valid Indian State/UT, a District belonging to that State/UT, crop name, and valid land size in acres.',
        400
      );
    }

    if (input.pinCode && !isValidIndianPinCode(input.pinCode)) {
      throw new ApiError('PIN code must be a valid 6-digit Indian postal code.', 400);
    }

    let subdistrictCode = input.subdistrictCode || undefined;
    let subdistrictName = input.subdistrictName || undefined;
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
      village: input.village,
      pinCode: input.pinCode,
    });

    const fallbackLat =
      geocoded?.latitude ??
      (resolvedState.bounds
        ? Number(((resolvedState.bounds[0] + resolvedState.bounds[1]) / 2).toFixed(4))
        : DEMO_FARM.latitude);
    const fallbackLon =
      geocoded?.longitude ??
      (resolvedState.bounds
        ? Number(((resolvedState.bounds[2] + resolvedState.bounds[3]) / 2).toFixed(4))
        : DEMO_FARM.longitude);

    const updatedFarmer: Farmer = {
      ...clientActiveFarmer,
      name: input.name.trim() || clientActiveFarmer.name,
      preferredLanguage: input.preferredLanguage || clientActiveFarmer.preferredLanguage,
      country: input.country || 'India',
      stateCode: resolvedState.code,
      stateName: resolvedState.name,
      districtCode: resolvedDistrict.code,
      districtName: resolvedDistrict.name,
      subdistrictCode,
      subdistrictName,
      village: input.village?.trim() || '',
      district: resolvedDistrict.name,
      state: resolvedState.name,
      pinCode: input.pinCode?.trim() || '',
    };

    const updatedFarm: Farm = {
      id: clientActiveFarm?.id || `farm-${Date.now()}`,
      farmerId: updatedFarmer.id,
      cropName,
      landSize: Number(landSize.toFixed(2)),
      sowingDate: input.sowingDate || undefined,
      latitude: fallbackLat,
      longitude: fallbackLon,
      locationSource: geocoded?.locationSource || 'district-representative',
      createdAt: clientActiveFarm?.createdAt || new Date().toISOString(),
    };

    clientActiveFarmer = updatedFarmer;
    clientActiveFarm = updatedFarm;
    clientNotifications = buildDemoNotifications(updatedFarmer.id, updatedFarm.cropName);

    if (updatedFarmer.email && !updatedFarmer.isDemo) {
      const accounts = loadClientAccounts();
      const key = updatedFarmer.email.toLowerCase();
      if (accounts[key]) {
        accounts[key] = {
          ...accounts[key],
          farmer: updatedFarmer,
          farm: updatedFarm,
        };
        saveClientAccounts(accounts);
      }
    }

    return { farmer: updatedFarmer, farm: updatedFarm };
  },

  async fetchWeather(params: {
    lat: number;
    lon: number;
    crop: string;
    mode?: 'auto' | 'demo';
    rainLimit?: number;
  }): Promise<{ weather: WeatherSummary; risk: CropRiskAssessment }> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const qs = new URLSearchParams({
          lat: String(params.lat),
          lon: String(params.lon),
          crop: params.crop,
        });
        if (params.mode) qs.set('mode', params.mode);
        if (params.rainLimit) qs.set('rainLimit', String(params.rainLimit));
        const res = await apiRequest<{ weather: WeatherSummary; risk: CropRiskAssessment }>(
          `/api/weather?${qs.toString()}`
        );
        if (res && res.weather && res.risk && Array.isArray(res.weather.dailyForecast)) {
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }

    const locationLabel = formatFullIndianLocation({
      village: clientActiveFarmer.village,
      districtName: clientActiveFarmer.districtName || clientActiveFarmer.district,
      stateName: clientActiveFarmer.stateName || clientActiveFarmer.state,
      country: clientActiveFarmer.country || 'India',
    });

    let weather: WeatherSummary;
    if (params.mode === 'demo') {
      weather = {
        ...buildDemoWeatherFallback(),
        locationLabel,
        locationSource: clientActiveFarm?.locationSource,
        latitude: params.lat,
        longitude: params.lon,
      };
    } else {
      try {
        weather = await fetchOpenMeteoWeather({
          latitude: params.lat,
          longitude: params.lon,
          locationLabel,
          locationSource: clientActiveFarm?.locationSource,
        });
      } catch {
        weather = {
          ...buildDemoWeatherFallback(),
          locationLabel,
          locationSource: clientActiveFarm?.locationSource,
          latitude: params.lat,
          longitude: params.lon,
        };
      }
    }

    const thresholdOverrides =
      params.rainLimit &&
      Number.isFinite(params.rainLimit) &&
      params.rainLimit >= 5 &&
      params.rainLimit <= 150
        ? {
            maxDailyRainMmHigh: params.rainLimit,
            maxDailyRainMmModerate: Math.max(5, Math.round(params.rainLimit * 0.5)),
          }
        : undefined;

    const risk = calculateCropRisk({
      cropName: params.crop,
      currentTemperature: weather.temperature,
      currentHumidity: weather.humidity,
      currentRainfallMm: weather.rainfall,
      currentWindSpeedKmh: weather.windSpeed,
      dailyForecast: weather.dailyForecast,
      thresholdOverrides,
    });

    return { weather, risk };
  },

  async fetchMarket(params: {
    crop: string;
    district?: string;
    state?: string;
    market?: string;
    mode?: 'auto' | 'demo' | 'unavailable';
  }): Promise<{ estimate: SellingWindowEstimate; providerName: string; liveConfigured?: boolean }> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const qs = new URLSearchParams({ crop: params.crop });
        if (params.district !== undefined) qs.set('district', params.district);
        if (params.state !== undefined) qs.set('state', params.state);
        if (params.market) qs.set('market', params.market);
        if (params.mode) qs.set('mode', params.mode);
        const res = await apiRequest<{
          estimate: SellingWindowEstimate;
          providerName: string;
          liveConfigured?: boolean;
        }>(`/api/market?${qs.toString()}`);
        if (res && res.estimate && Array.isArray(res.estimate.history)) {
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }

    return fetchLocationMarketIntelligence({
      cropName: params.crop,
      stateName: params.state || undefined,
      districtName: params.district || undefined,
      selectedMarketName: params.market || undefined,
      mode: params.mode || 'auto',
      allowDemoFallback: true,
    });
  },

  async fetchNotifications(): Promise<{ notifications: FarmNotification[] }> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const res = await apiRequest<{ notifications: FarmNotification[] }>('/api/notifications');
        if (res && Array.isArray(res.notifications)) {
          clientNotifications = res.notifications;
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }
    return { notifications: [...clientNotifications] };
  },

  async markNotificationsRead(input: {
    id?: string;
    all?: boolean;
  }): Promise<{ notifications: FarmNotification[] }> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const res = await apiRequest<{ notifications: FarmNotification[] }>(
          '/api/notifications/read',
          {
            method: 'POST',
            body: JSON.stringify(input),
          }
        );
        if (res && Array.isArray(res.notifications)) {
          clientNotifications = res.notifications;
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }

    clientNotifications = clientNotifications.map((item) => {
      if (input.all || (input.id && item.id === input.id)) {
        return { ...item, readStatus: true };
      }
      return item;
    });
    return { notifications: [...clientNotifications] };
  },

  async fetchRecommendations(): Promise<{ recommendations: AIRecommendation[] }> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const res = await apiRequest<{ recommendations: AIRecommendation[] }>(
          '/api/recommendations'
        );
        if (res && Array.isArray(res.recommendations)) {
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }
    return { recommendations: [...clientRecommendations] };
  },

  async askAssistant(input: {
    question: string;
    language: Language;
    context: Record<string, unknown>;
    history?: ChatHistoryTurn[];
  }): Promise<AIRecommendation> {
    if (!isClientFallbackToken(inMemoryToken)) {
      try {
        const res = await apiRequest<AIRecommendation>(
          '/api/ai/chat',
          {
            method: 'POST',
            body: JSON.stringify(input),
          },
          25000
        );
        if (res && typeof res.recommendation === 'string') {
          return res;
        }
      } catch (err) {
        if (!isBackendUnavailableError(err)) {
          throw err;
        }
      }
    }

    const lowerQ = input.question.toLowerCase();
    const category: AIRecommendation['category'] =
      lowerQ.includes('sell') || lowerQ.includes('price') || lowerQ.includes('mandi')
        ? 'MARKET'
        : lowerQ.includes('rain') || lowerQ.includes('weather') || lowerQ.includes('heat')
          ? 'WEATHER'
          : lowerQ.includes('pest') || lowerQ.includes('leaf') || lowerQ.includes('fertilizer')
            ? 'CROP_CARE'
            : 'GENERAL';

    const fallback = buildGroundedDemoAdvice({
      question: input.question,
      language: input.language,
      context: input.context,
    });
    const demoRec: AIRecommendation = {
      id: `rec-demo-${Date.now()}`,
      farmerId: clientActiveFarmer.id,
      farmId: clientActiveFarm?.id || 'farm-demo-001',
      recommendation: fallback.recommendation,
      language: input.language,
      category,
      provider: 'demo',
      provenance: 'DEMO',
      modelUsed: fallback.modelUsed,
      createdAt: new Date().toISOString(),
    };
    clientRecommendations = [demoRec, ...clientRecommendations].slice(0, 25);
    return demoRec;
  },

  async transcribeAudio(input: {
    audioBase64: string;
    mimeType: string;
    language: Language;
  }): Promise<{ transcript: string; language: Language }> {
    return apiRequest<{ transcript: string; language: Language }>(
      '/api/ai/transcribe',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      25000
    );
  },
};
