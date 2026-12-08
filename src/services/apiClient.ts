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

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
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

async function apiRequest<T>(path: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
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
    const payload = contentType.includes('application/json')
      ? ((await res.json().catch(() => ({}))) as { error?: unknown; code?: unknown })
      : {};

    if (!res.ok) {
      const message =
        typeof payload?.error === 'string'
          ? payload.error
          : `Request failed with status ${res.status}`;
      const code = typeof payload?.code === 'string' ? payload.code : undefined;
      throw new ApiError(message, res.status, code);
    }

    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}

export const apiClient = {
  async startDemoSession(): Promise<AuthSession> {
    const data = await apiRequest<AuthSession>('/api/auth/demo', { method: 'POST' });
    setAuthToken(data.token);
    return data;
  },

  async signUp(input: {
    name: string;
    email: string;
    password: string;
    preferredLanguage: Language;
  }): Promise<AuthSession> {
    const data = await apiRequest<AuthSession>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setAuthToken(data.token);
    return data;
  },

  async login(input: { email: string; password: string }): Promise<AuthSession> {
    const data = await apiRequest<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setAuthToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    const token = inMemoryToken;
    setAuthToken(null);
    if (token && token !== 'offline-demo') {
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
    return apiRequest<{ farmer: Farmer; farm: Farm }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async fetchWeather(params: {
    lat: number;
    lon: number;
    crop: string;
    mode?: 'auto' | 'demo';
    rainLimit?: number;
  }): Promise<{ weather: WeatherSummary; risk: CropRiskAssessment }> {
    const qs = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      crop: params.crop,
    });
    if (params.mode) qs.set('mode', params.mode);
    if (params.rainLimit) qs.set('rainLimit', String(params.rainLimit));
    return apiRequest<{ weather: WeatherSummary; risk: CropRiskAssessment }>(
      `/api/weather?${qs.toString()}`
    );
  },

  async fetchMarket(params: {
    crop: string;
    district?: string;
    state?: string;
    market?: string;
    mode?: 'auto' | 'demo' | 'unavailable';
  }): Promise<{ estimate: SellingWindowEstimate; providerName: string; liveConfigured?: boolean }> {
    const qs = new URLSearchParams({ crop: params.crop });
    if (params.district !== undefined) qs.set('district', params.district);
    if (params.state !== undefined) qs.set('state', params.state);
    if (params.market) qs.set('market', params.market);
    if (params.mode) qs.set('mode', params.mode);
    return apiRequest<{
      estimate: SellingWindowEstimate;
      providerName: string;
      liveConfigured?: boolean;
    }>(`/api/market?${qs.toString()}`);
  },

  async fetchNotifications(): Promise<{ notifications: FarmNotification[] }> {
    return apiRequest<{ notifications: FarmNotification[] }>('/api/notifications');
  },

  async markNotificationsRead(input: {
    id?: string;
    all?: boolean;
  }): Promise<{ notifications: FarmNotification[] }> {
    return apiRequest<{ notifications: FarmNotification[] }>('/api/notifications/read', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async fetchRecommendations(): Promise<{ recommendations: AIRecommendation[] }> {
    return apiRequest<{ recommendations: AIRecommendation[] }>('/api/recommendations');
  },

  async askAssistant(input: {
    question: string;
    language: Language;
    context: Record<string, unknown>;
    history?: ChatHistoryTurn[];
  }): Promise<AIRecommendation> {
    return apiRequest<AIRecommendation>(
      '/api/ai/chat',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      25000
    );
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
