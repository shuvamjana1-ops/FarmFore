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
import { amplifyService } from './amplifyService';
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
let amplifySessionActive = false;

// Client-side state used when running in Demo Mode or on static deployments (e.g., Cloudflare Workers static assets)
let clientActiveFarmer: Farmer = { ...DEMO_FARMER };
let clientActiveFarm: Farm | null = { ...DEMO_FARM };
let clientNotifications: FarmNotification[] = buildDemoNotifications(
  DEMO_FARMER.id,
  DEMO_FARM.cropName
);
let clientRecommendations: AIRecommendation[] = [];

const CLIENT_ACCOUNTS_STORAGE_KEY = 'farmfore_client_accounts_v1';
const PBKDF2_ITERATIONS = 100_000;
const FALLBACK_HASH_ROUNDS = 1000;

type ClientPasswordAlgo = 'pbkdf2-sha256' | 'fallback-sha256';

interface ClientStoredAccount {
  farmer: Farmer;
  farm: Farm | null;
  passwordSalt: string;
  passwordHash: string;
  hashAlgo?: ClientPasswordAlgo;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function encodeUtf8Bytes(value: string): Uint8Array<ArrayBuffer> {
  if (typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(value);
    const copy = new Uint8Array(encoded.byteLength);
    copy.set(encoded);
    return copy;
  }
  const bytes = new Uint8Array(value.length);
  for (let i = 0; i < value.length; i += 1) {
    bytes[i] = value.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0;
    const codeB = i < b.length ? b.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256HexFallback(input: string): string {
  const bytes = encodeUtf8Bytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + s1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const s0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return Array.from(h, (word) => word.toString(16).padStart(8, '0')).join('');
}

function fallbackIteratedHash(password: string, salt: string): string {
  let digest = sha256HexFallback(`${salt}:${password}`);
  for (let i = 1; i < FALLBACK_HASH_ROUNDS; i += 1) {
    digest = sha256HexFallback(`${salt}:${digest}`);
  }
  return digest;
}

async function deriveClientPasswordHash(
  password: string,
  salt: string,
  preferredAlgo?: ClientPasswordAlgo
): Promise<{ hash: string; algo: ClientPasswordAlgo } | null> {
  const subtle = globalThis.crypto?.subtle;
  const wantPbkdf2 = preferredAlgo ? preferredAlgo === 'pbkdf2-sha256' : Boolean(subtle);

  if (wantPbkdf2) {
    if (!subtle || typeof subtle.importKey !== 'function' || typeof subtle.deriveBits !== 'function') {
      return null;
    }
    const keyMaterial = await subtle.importKey(
      'raw',
      encodeUtf8Bytes(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: encodeUtf8Bytes(salt),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return {
      hash: bytesToHex(new Uint8Array(derivedBits)),
      algo: 'pbkdf2-sha256',
    };
  }

  return {
    hash: fallbackIteratedHash(password, salt),
    algo: 'fallback-sha256',
  };
}

async function hashClientPassword(
  password: string
): Promise<{ salt: string; hash: string; algo: ClientPasswordAlgo }> {
  const salt = generateSaltHex(16);
  const derived = await deriveClientPasswordHash(password, salt);
  if (!derived) {
    return {
      salt,
      hash: fallbackIteratedHash(password, salt),
      algo: 'fallback-sha256',
    };
  }
  return { salt, hash: derived.hash, algo: derived.algo };
}

async function verifyClientPassword(
  password: string,
  stored: ClientStoredAccount
): Promise<boolean> {
  if (!stored.passwordSalt || !stored.passwordHash) {
    return false;
  }
  const algo: ClientPasswordAlgo = stored.hashAlgo || 'pbkdf2-sha256';
  const derived = await deriveClientPasswordHash(password, stored.passwordSalt, algo);
  if (!derived) {
    return false;
  }
  return timingSafeEqualStrings(derived.hash, stored.passwordHash);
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
    amplifySessionActive = false;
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
  getAmplifyStatus() {
    return amplifyService.getStatus();
  },

  async restoreSession(): Promise<AuthSession | null> {
    if (!amplifyService.isReadyForAuth()) return null;
    const restored = await amplifyService.restoreSession();
    if (restored) {
      amplifySessionActive = true;
      setAuthToken(restored.token);
      clientActiveFarmer = restored.farmer;
      clientActiveFarm = restored.farm;
      return restored;
    }
    return null;
  },

  async startDemoSession(preferredLanguage: Language = 'en'): Promise<AuthSession> {
    amplifySessionActive = false;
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
    if (amplifyService.isReadyForAuth()) {
      const outcome = await amplifyService.signUp(input);
      if (outcome.needsConfirmation) {
        throw new ApiError(
          'Please enter the 6-digit verification code sent to your email address.',
          202,
          'CONFIRM_SIGN_UP_REQUIRED'
        );
      }
      if (outcome.session) {
        amplifySessionActive = true;
        setAuthToken(outcome.session.token);
        clientActiveFarmer = outcome.session.farmer;
        clientActiveFarm = outcome.session.farm;
        return outcome.session;
      }
    }

    try {
      const data = await apiRequest<AuthSession>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      amplifySessionActive = false;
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
        input.password.length < 6 ||
        input.password.length > 128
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
      const { salt, hash, algo } = await hashClientPassword(input.password);
      accounts[cleanEmail] = {
        farmer,
        farm: null,
        passwordSalt: salt,
        passwordHash: hash,
        hashAlgo: algo,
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

  async confirmSignUp(input: {
    email: string;
    password: string;
    code: string;
  }): Promise<AuthSession> {
    const session = await amplifyService.confirmSignUpAndSignIn(input);
    amplifySessionActive = true;
    setAuthToken(session.token);
    clientActiveFarmer = session.farmer;
    clientActiveFarm = session.farm;
    return session;
  },

  async resendVerificationCode(email: string): Promise<void> {
    await amplifyService.resendVerificationCode(email);
  },

  async login(input: { email: string; password: string }): Promise<AuthSession> {
    if (amplifyService.isReadyForAuth()) {
      try {
        const session = await amplifyService.signIn(input);
        amplifySessionActive = true;
        setAuthToken(session.token);
        clientActiveFarmer = session.farmer;
        clientActiveFarm = session.farm;
        return session;
      } catch (err) {
        const code = (err as Error & { code?: string })?.code;
        if (code === 'CONFIRM_SIGN_UP_REQUIRED') {
          throw new ApiError(
            'Please verify your email address with the confirmation code sent to you.',
            202,
            'CONFIRM_SIGN_UP_REQUIRED'
          );
        }
        throw err;
      }
    }

    try {
      const data = await apiRequest<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      amplifySessionActive = false;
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
      if (!stored || !(await verifyClientPassword(input.password, stored))) {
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
    const wasAmplify = amplifySessionActive;
    setAuthToken(null);
    if (wasAmplify) {
      await amplifyService.signOut();
      return;
    }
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
    if (amplifySessionActive) {
      const saved = await amplifyService.saveProfileAndFarm({
        currentFarmer: clientActiveFarmer,
        currentFarm: clientActiveFarm,
        ...input,
      });
      clientActiveFarmer = saved.farmer;
      clientActiveFarm = saved.farm;
      return saved;
    }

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
    if (!amplifySessionActive && !isClientFallbackToken(inMemoryToken)) {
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

    if (amplifySessionActive && amplifyService.isReadyForData() && clientActiveFarm?.id && weather.provenance === 'LIVE') {
      void amplifyService.recordWeatherSnapshot(clientActiveFarm.id, weather, risk);
    }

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
    if (amplifySessionActive && amplifyService.isReadyForData()) {
      const list = await amplifyService.listNotifications();
      clientNotifications = list;
      return { notifications: list };
    }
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
    if (amplifySessionActive && amplifyService.isReadyForData()) {
      const updated = await amplifyService.markNotificationsRead(input);
      clientNotifications = updated;
      return { notifications: updated };
    }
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
    if (amplifySessionActive && amplifyService.isReadyForData()) {
      const list = await amplifyService.listRecommendations();
      clientRecommendations = list;
      return { recommendations: list };
    }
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
    if (amplifySessionActive && amplifyService.isReadyForData()) {
      try {
        const rec = await amplifyService.askBedrockViaAmplify({
          farmerId: clientActiveFarmer.id,
          farmId: clientActiveFarm?.id || 'farm-unknown',
          question: input.question,
          language: input.language,
          context: input.context,
          history: input.history,
        });
        clientRecommendations = [rec, ...clientRecommendations].slice(0, 25);
        return rec;
      } catch {
        // Fall through to Express server or grounded local advisor if Bedrock Lambda is unavailable
      }
    }

    if (!amplifySessionActive && !isClientFallbackToken(inMemoryToken)) {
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
