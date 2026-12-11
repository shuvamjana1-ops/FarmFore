import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useToast } from './context/ToastContext';
import { useI18n } from './hooks/useI18n';
import { AppShell } from './layouts/AppShell';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PublicInfoPage, type PublicPageType } from './pages/PublicInfoPage';
import { AuthPage } from './features/authentication/AuthPage';
import { DashboardView } from './features/dashboard/DashboardView';
import { calculateCropRisk } from './features/crop-risk/riskEngine';
import { DemoMarketDataProvider } from './features/market-insights/marketProvider';
import { computeSellingWindow } from './features/market-insights/sellingWindow';
import { buildLocationAwareFarmContext } from './features/recommendations/locationAwareAI';
import { apiClient } from './services/apiClient';
import { loadOfflineSnapshot, saveOfflineSnapshot } from './services/offlineCache';
import {
  buildDemoNotifications,
  buildDemoWeatherFallback,
  DEMO_FARM,
  DEMO_FARMER,
  getSampleDailyTip,
} from './services/demoData';
import {
  getPathForRoute,
  isPrivateOnlyRoute,
  resolveRouteFromPath,
} from './utils/routing';
import { applyRouteSeo } from './utils/seo';
import type {
  AIRecommendation,
  AppRoute,
  AuthSession,
  CropRiskAssessment,
  Farm,
  Farmer,
  FarmNotification,
  Language,
  SellingWindowEstimate,
  WeatherSummary,
} from './types';

// Lazy-load secondary modules so initial bundle stays fast on low-end Android phones
const OnboardingPage = lazy(() =>
  import('./features/onboarding/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const WeatherView = lazy(() =>
  import('./features/weather/WeatherView').then((m) => ({ default: m.WeatherView }))
);
const MarketInsightsView = lazy(() =>
  import('./features/market-insights/MarketInsightsView').then((m) => ({
    default: m.MarketInsightsView,
  }))
);
const AIAssistantView = lazy(() =>
  import('./features/ai-assistant/AIAssistantView').then((m) => ({
    default: m.AIAssistantView,
  }))
);
const NotificationsView = lazy(() =>
  import('./features/notifications/NotificationsView').then((m) => ({
    default: m.NotificationsView,
  }))
);

const localDemoMarketProvider = new DemoMarketDataProvider();

const RouteFallbackSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true">
    <div className="h-24 rounded-2xl bg-[#0E3B2E] border border-[#5EBE97]/15" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-44 rounded-2xl bg-[#174D38]/75 border border-[#5EBE97]/15" />
      <div className="h-44 rounded-2xl bg-[#174D38]/75 border border-[#5EBE97]/15" />
    </div>
  </div>
);

const PUBLIC_INFO_ROUTES: ReadonlySet<AppRoute> = new Set([
  'about',
  'help',
  'contact',
  'privacy',
  'terms',
]);

export default function App() {
  const { language, setLanguage, isInitialized } = useI18n();
  const toast = useToast();

  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? resolveRouteFromPath(window.location.pathname) : 'landing'
  );
  const [session, setSession] = useState<AuthSession | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const navigate = useCallback(
    (nextRoute: AppRoute, hash?: string, options?: { replace?: boolean }) => {
      setRoute(nextRoute);
      if (typeof window !== 'undefined') {
        const basePath = getPathForRoute(nextRoute);
        const targetUrl = hash ? `${basePath}#${hash}` : basePath;
        const currentUrl = `${window.location.pathname}${window.location.hash}`;
        if (nextRoute !== 'not-found' && currentUrl !== targetUrl) {
          if (options?.replace) {
            window.history.replaceState({ route: nextRoute }, '', targetUrl);
          } else {
            window.history.pushState({ route: nextRoute }, '', targetUrl);
          }
        }
        if (hash) {
          window.setTimeout(() => {
            const targetEl = document.getElementById(hash);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth' });
            }
          }, 60);
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    },
    []
  );

  // Sync with browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Redirect unauthenticated users who directly visit private-only routes
  useEffect(() => {
    if (!session && isPrivateOnlyRoute(route)) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return;
      navigate('login', undefined, { replace: true });
      toast.info('Please sign in or try Demo Mode to open your farm workspace.');
    }
  }, [navigate, route, session, toast]);

  // Dynamically update document title, meta description, robots, OG, Twitter, and canonical URL
  useEffect(() => {
    applyRouteSeo(route, Boolean(session));
  }, [route, session]);

  // Field Intelligence State
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [risk, setRisk] = useState<CropRiskAssessment | null>(null);
  const [weatherMode, setWeatherMode] = useState<'auto' | 'demo'>('auto');
  const [customRainLimit, setCustomRainLimit] = useState<number | null>(null);

  const [market, setMarket] = useState<SellingWindowEstimate | null>(null);
  const [marketCrop, setMarketCrop] = useState<string>('Tomato');
  const [marketState, setMarketState] = useState<string>('');
  const [marketStateCode, setMarketStateCode] = useState<string>('');
  const [marketDistrict, setMarketDistrict] = useState<string>('');
  const [marketDistrictCode, setMarketDistrictCode] = useState<string>('');
  const [marketName, setMarketName] = useState<string>('');
  const [marketMode, setMarketMode] = useState<'auto' | 'demo' | 'unavailable'>('auto');

  const [notifications, setNotifications] = useState<FarmNotification[]>([]);
  const [dailyTip, setDailyTip] = useState<AIRecommendation | null>(null);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingTip, setLoadingTip] = useState(false);
  const [tipError, setTipError] = useState<string | null>(null);

  const autostartHandledRef = useRef(false);

  const loadWeatherAndRisk = useCallback(
    async (
      farm: Farm,
      farmerId: string,
      mode: 'auto' | 'demo',
      rainLimit: number | null,
      isDemoSession = false
    ): Promise<{ weather: WeatherSummary | null; risk: CropRiskAssessment | null; usedCache: boolean }> => {
      setWeatherError(null);
      try {
        const res = await apiClient.fetchWeather({
          lat: farm.latitude,
          lon: farm.longitude,
          crop: farm.cropName,
          mode,
          rainLimit: rainLimit ?? undefined,
        });
        if (!res || !res.weather || !res.risk || !Array.isArray(res.weather.dailyForecast)) {
          throw new Error('Weather information is temporarily unavailable.');
        }
        setWeather(res.weather);
        setRisk(res.risk);
        return { weather: res.weather, risk: res.risk, usedCache: false };
      } catch (err) {
        if (mode === 'demo' || isDemoSession) {
          const fallbackWeather = buildDemoWeatherFallback();
          const fallbackRisk = calculateCropRisk({
            cropName: farm.cropName,
            currentTemperature: fallbackWeather.temperature,
            currentHumidity: fallbackWeather.humidity,
            currentRainfallMm: fallbackWeather.rainfall,
            currentWindSpeedKmh: fallbackWeather.windSpeed,
            dailyForecast: fallbackWeather.dailyForecast,
            thresholdOverrides:
              rainLimit && Number.isFinite(rainLimit)
                ? {
                    maxDailyRainMmHigh: rainLimit,
                    maxDailyRainMmModerate: Math.max(5, Math.round(rainLimit * 0.5)),
                  }
                : undefined,
          });
          setWeather(fallbackWeather);
          setRisk(fallbackRisk);
          return { weather: fallbackWeather, risk: fallbackRisk, usedCache: false };
        }

        // In live 'auto' mode: try previously cached real snapshot first, otherwise show honest error state
        const cached = loadOfflineSnapshot(farmerId);
        if (cached?.weather && cached?.risk) {
          setWeather(cached.weather);
          setRisk(cached.risk);
          setCachedAt(cached.cachedAt);
          return { weather: cached.weather, risk: cached.risk, usedCache: true };
        }

        setWeather(null);
        setRisk(null);
        setWeatherError(
          err instanceof Error
            ? err.message
            : 'Weather information is temporarily unavailable.'
        );
        toast.error('Weather information is temporarily unavailable.');
        return { weather: null, risk: null, usedCache: false };
      }
    },
    [toast]
  );

  const loadMarketData = useCallback(
    async (
      crop: string,
      district: string,
      state: string,
      selectedMarket: string,
      mode: 'auto' | 'demo' | 'unavailable',
      farmerId?: string
    ): Promise<SellingWindowEstimate | null> => {
      try {
        const res = await apiClient.fetchMarket({
          crop,
          district,
          state,
          market: selectedMarket || undefined,
          mode,
        });
        if (!res || !res.estimate || typeof res.estimate !== 'object') {
          throw new Error('Invalid market response payload.');
        }
        setMarket(res.estimate);
        if (res.estimate.marketName) {
          setMarketName(res.estimate.marketName);
        }
        return res.estimate;
      } catch (err) {
        if (mode === 'unavailable') {
          const empty = computeSellingWindow({ observedPrices: [], history: [] });
          setMarket(empty);
          return empty;
        }
        if (farmerId) {
          const cached = loadOfflineSnapshot(farmerId);
          if (cached?.market) {
            setMarket(cached.market);
            setCachedAt(cached.cachedAt);
            return cached.market;
          }
        }
        console.warn('[FarmFore] Market API unavailable, awaiting local DEMO DATA provider:', err);
        const providerResult = await localDemoMarketProvider.fetchMarketPrices({
          cropName: crop,
          district,
          state,
          mode,
        });
        const estimate = computeSellingWindow({
          observedPrices: providerResult.observedPrices,
          history: providerResult.history,
          selectedMarketName: selectedMarket || undefined,
        });
        setMarket(estimate);
        if (estimate.marketName) {
          setMarketName(estimate.marketName);
        }
        return estimate;
      }
    },
    []
  );

  const loadNotifications = useCallback(
    async (farmerId: string, cropName: string): Promise<FarmNotification[]> => {
      try {
        const res = await apiClient.fetchNotifications();
        if (!res || !Array.isArray(res.notifications)) {
          throw new Error('Invalid notifications response payload.');
        }
        setNotifications(res.notifications);
        return res.notifications;
      } catch (err) {
        const cached = loadOfflineSnapshot(farmerId);
        if (Array.isArray(cached?.notifications) && cached.notifications.length > 0) {
          setNotifications(cached.notifications);
          return cached.notifications;
        }
        console.warn('[FarmFore] Notifications API unavailable, using local DEMO DATA alerts:', err);
        const fallback = buildDemoNotifications(farmerId, cropName);
        setNotifications(fallback);
        return fallback;
      }
    },
    []
  );

  const hydrateDashboard = useCallback(
    async (activeSession: AuthSession, activeLanguage?: Language) => {
      if (!activeSession.farm) return;
      setLoadingData(true);
      setCachedAt(null);
      try {
        const currentFarm = activeSession.farm;
        const currentFarmer = activeSession.farmer;
        const resolvedLang = activeLanguage ?? currentFarmer.preferredLanguage ?? language;
        const activeStateName = currentFarmer.stateName || currentFarmer.state || '';
        const activeDistrictName = currentFarmer.districtName || currentFarmer.district || '';
        setMarketCrop(currentFarm.cropName);
        setMarketState(activeStateName);
        setMarketStateCode(currentFarmer.stateCode || '');
        setMarketDistrict(activeDistrictName);
        setMarketDistrictCode(currentFarmer.districtCode || '');
        setMarketName('');

        const [weatherRes, marketRes, notifRes] = await Promise.all([
          loadWeatherAndRisk(
            currentFarm,
            currentFarmer.id,
            weatherMode,
            customRainLimit,
            activeSession.isDemo
          ),
          loadMarketData(
            currentFarm.cropName,
            activeDistrictName,
            activeStateName,
            '',
            marketMode,
            currentFarmer.id
          ),
          loadNotifications(currentFarmer.id, currentFarm.cropName),
        ]);

        const initialTip: AIRecommendation = {
          id: 'sample-tip-initial',
          farmerId: currentFarmer.id,
          farmId: currentFarm.id,
          recommendation: getSampleDailyTip(resolvedLang, currentFarm.cropName),
          language: resolvedLang,
          category: 'WEATHER',
          provider: 'demo',
          provenance: 'DEMO',
          createdAt: new Date().toISOString(),
        };
        setDailyTip(initialTip);

        // Persist non-sensitive snapshot for offline viewing on low-end smartphones
        if (!weatherRes.usedCache && (weatherRes.weather || marketRes)) {
          saveOfflineSnapshot({
            farmerId: currentFarmer.id,
            farmId: currentFarm.id,
            cachedAt: new Date().toISOString(),
            weather: weatherRes.weather,
            risk: weatherRes.risk,
            market: marketRes,
            notifications: notifRes,
            dailyTip: initialTip,
          });
        }
      } finally {
        setLoadingData(false);
      }
    },
    [
      customRainLimit,
      language,
      loadMarketData,
      loadNotifications,
      loadWeatherAndRisk,
      marketMode,
      weatherMode,
    ]
  );

  // Update sample localized tip automatically when switching language if still showing sample tip
  useEffect(() => {
    if (session?.farm && dailyTip?.provenance === 'DEMO') {
      setDailyTip((prev) =>
        prev
          ? {
              ...prev,
              language,
              recommendation: getSampleDailyTip(language, session.farm!.cropName),
            }
          : prev
      );
    }
  }, [language, session?.farm?.cropName]);

  const handleAuthenticated = useCallback(
    async (newSession: AuthSession) => {
      const preferredLang = newSession.farmer.preferredLanguage || language;
      setSession(newSession);
      if (newSession.farmer.preferredLanguage) {
        setLanguage(newSession.farmer.preferredLanguage);
      }
      if (!newSession.farm) {
        navigate('onboarding');
      } else {
        navigate('dashboard');
        await hydrateDashboard(newSession, preferredLang);
      }
    },
    [hydrateDashboard, language, navigate, setLanguage]
  );

  const handleStartDemo = useCallback(async () => {
    setDemoLoading(true);
    try {
      const demoSession = await apiClient.startDemoSession(language);
      toast.info('Demo Mode active — viewing sample West Bengal farm.');
      await handleAuthenticated(demoSession);
    } finally {
      setDemoLoading(false);
    }
  }, [handleAuthenticated, language, toast]);

  // Restore active AWS Amplify Auth (Cognito) session or handle ?autostart=1 once I18nProvider is ready
  useEffect(() => {
    if (!isInitialized || autostartHandledRef.current) return;
    autostartHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void handleStartDemo();
      return;
    }
    void apiClient.restoreSession().then((restored) => {
      if (restored) {
        void handleAuthenticated(restored);
      }
    });
  }, [handleAuthenticated, handleStartDemo, isInitialized]);

  const handleProfileSaved = async (updatedFarmer: Farmer, updatedFarm: Farm) => {
    if (!session) return;
    const nextSession: AuthSession = {
      ...session,
      farmer: updatedFarmer,
      farm: updatedFarm,
    };
    setSession(nextSession);
    navigate('dashboard');
    await hydrateDashboard(nextSession, updatedFarmer.preferredLanguage);
  };

  const handleRefreshTip = async () => {
    if (!session?.farm || loadingTip) return;
    setLoadingTip(true);
    setTipError(null);
    try {
      const groundedContext = buildLocationAwareFarmContext({
        farmer: session.farmer,
        farm: session.farm,
        weather,
        risk,
        market,
      }) as unknown as Record<string, unknown>;

      const rec = await apiClient.askAssistant({
        question:
          'Give me one short, practical, non-technical daily farming tip for my field today based on my location, season, weather, and market information.',
        language,
        context: groundedContext,
      });
      setDailyTip(rec);
      toast.success('Your farming recommendation is ready.');
    } catch {
      const friendly = 'FarmFore AI is temporarily unavailable. Please try again.';
      setTipError(friendly);
      toast.error(friendly, {
        actionLabel: 'Retry',
        onAction: () => void handleRefreshTip(),
      });
    } finally {
      setLoadingTip(false);
    }
  };

  const handleWeatherModeChange = async (mode: 'auto' | 'demo') => {
    setWeatherMode(mode);
    if (session?.farm) {
      setLoadingData(true);
      try {
        const res = await loadWeatherAndRisk(
          session.farm,
          session.farmer.id,
          mode,
          customRainLimit,
          session.isDemo
        );
        if (res.weather) {
          toast.success(
            mode === 'demo'
              ? 'Demo weather forecast loaded.'
              : 'Weather forecast refreshed successfully.'
          );
        }
      } finally {
        setLoadingData(false);
      }
    }
  };

  const handleManualWeatherRefresh = async () => {
    if (!session?.farm || loadingData) return;
    setLoadingData(true);
    try {
      const res = await loadWeatherAndRisk(
        session.farm,
        session.farmer.id,
        weatherMode,
        customRainLimit,
        session.isDemo
      );
      if (res.weather && !res.usedCache) {
        toast.success('Weather forecast refreshed successfully.');
      }
    } finally {
      setLoadingData(false);
    }
  };

  const handleManualDashboardRefresh = async () => {
    if (!session?.farm || loadingData) return;
    await hydrateDashboard(session);
    toast.success('Farm dashboard refreshed successfully.');
  };

  const handleRainLimitChange = async (limit: number | null) => {
    setCustomRainLimit(limit);
    if (session?.farm) {
      await loadWeatherAndRisk(
        session.farm,
        session.farmer.id,
        weatherMode,
        limit,
        session.isDemo
      );
    }
  };

  const notifyMarketOutcome = useCallback(
    (estimate: SellingWindowEstimate | null) => {
      if (!estimate) return;
      if (!estimate.available || estimate.provenance === 'UNAVAILABLE') {
        toast.warning('No verified market price information is available for this location.');
      } else {
        toast.success('Market information refreshed successfully.');
      }
    },
    [toast]
  );

  const handleSelectMarketCrop = async (crop: string) => {
    setMarketCrop(crop);
    setMarketName('');
    if (session?.farmer) {
      setLoadingData(true);
      try {
        const estimate = await loadMarketData(
          crop,
          marketDistrict,
          marketState,
          '',
          marketMode,
          session.farmer.id
        );
        notifyMarketOutcome(estimate);
      } finally {
        setLoadingData(false);
      }
    }
  };

  const handleSelectMarketState = async (stateNameVal: string, stateCodeVal: string) => {
    setMarketState(stateNameVal);
    setMarketStateCode(stateCodeVal);
    // Reset dependent district and mandi when state changes
    setMarketDistrict('');
    setMarketDistrictCode('');
    setMarketName('');
    if (session?.farmer) {
      setLoadingData(true);
      try {
        const estimate = await loadMarketData(
          marketCrop,
          '',
          stateNameVal,
          '',
          marketMode,
          session.farmer.id
        );
        notifyMarketOutcome(estimate);
      } finally {
        setLoadingData(false);
      }
    }
  };

  const handleSelectMarketDistrict = async (districtNameVal: string, districtCodeVal: string) => {
    setMarketDistrict(districtNameVal);
    setMarketDistrictCode(districtCodeVal);
    setMarketName('');
    if (session?.farmer) {
      setLoadingData(true);
      try {
        const estimate = await loadMarketData(
          marketCrop,
          districtNameVal,
          marketState,
          '',
          marketMode,
          session.farmer.id
        );
        notifyMarketOutcome(estimate);
      } finally {
        setLoadingData(false);
      }
    }
  };

  const handleSelectMarketMandi = async (selected: string) => {
    setMarketName(selected);
    if (session?.farmer) {
      await loadMarketData(
        marketCrop,
        marketDistrict,
        marketState,
        selected,
        marketMode,
        session.farmer.id
      );
    }
  };

  const handleMarketModeChange = async (mode: 'auto' | 'demo' | 'unavailable') => {
    setMarketMode(mode);
    if (session?.farmer) {
      setLoadingData(true);
      try {
        const estimate = await loadMarketData(
          marketCrop,
          marketDistrict,
          marketState,
          marketName,
          mode,
          session.farmer.id
        );
        notifyMarketOutcome(estimate);
      } finally {
        setLoadingData(false);
      }
    }
  };

  const handleMarkRead = async (id: string) => {
    setNotifications((prev) =>
      (Array.isArray(prev) ? prev : []).map((item) =>
        item.id === id ? { ...item, readStatus: true } : item
      )
    );
    try {
      const res = await apiClient.markNotificationsRead({ id });
      if (Array.isArray(res?.notifications)) {
        setNotifications(res.notifications);
      }
    } catch (err) {
      console.warn('[FarmFore] Unable to sync read status with server:', err);
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) =>
      (Array.isArray(prev) ? prev : []).map((item) => ({ ...item, readStatus: true }))
    );
    try {
      const res = await apiClient.markNotificationsRead({ all: true });
      if (Array.isArray(res?.notifications)) {
        setNotifications(res.notifications);
      }
      toast.success('All alerts marked as read.');
    } catch (err) {
      console.warn('[FarmFore] Unable to sync mark-all-read with server:', err);
    }
  };

  const handleLogout = () => {
    void apiClient.logout();
    setSession(null);
    setWeather(null);
    setWeatherError(null);
    setRisk(null);
    setMarket(null);
    setNotifications([]);
    setDailyTip(null);
    setCachedAt(null);
    navigate('landing');
    toast.info('You have been signed out.');
  };

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount = safeNotifications.filter((n) => !n.readStatus).length;

  const isPublicFeaturePreview =
    !session && (route === 'weather' || route === 'market' || route === 'assistant');
  const isPublicInfoRoute = PUBLIC_INFO_ROUTES.has(route) || isPublicFeaturePreview;
  const isWorkspaceRoute =
    Boolean(session) &&
    (route === 'dashboard' ||
      route === 'weather' ||
      route === 'market' ||
      route === 'assistant' ||
      route === 'notifications' ||
      route === 'onboarding');

  return (
    <>
      <OfflineIndicator
        cachedAt={cachedAt}
        onRetry={session?.farm ? () => void handleManualDashboardRefresh() : undefined}
      />

      {route === 'landing' && (
        <LandingPage
          isAuthenticated={Boolean(session)}
          onNavigate={navigate}
          onStartDemo={handleStartDemo}
          demoLoading={demoLoading}
        />
      )}

      {(route === 'login' || route === 'register') && (
        <AuthPage
          initialMode={route === 'login' ? 'signin' : 'signup'}
          onModeChange={(nextMode) => navigate(nextMode === 'signin' ? 'login' : 'register')}
          onAuthenticated={handleAuthenticated}
          onBack={() => navigate('landing')}
        />
      )}

      {isPublicInfoRoute && (
        <PublicInfoPage
          page={route as PublicPageType}
          isAuthenticated={Boolean(session)}
          demoLoading={demoLoading}
          onNavigate={navigate}
          onStartDemo={handleStartDemo}
        />
      )}

      {route === 'not-found' && (
        <NotFoundPage isAuthenticated={Boolean(session)} onNavigate={navigate} />
      )}

      {isWorkspaceRoute && session && (
        <AppShell
          activeRoute={route}
          onNavigate={(next) => navigate(next)}
          farmer={session.farmer}
          farm={session.farm}
          unreadCount={unreadCount}
          isDemo={session.isDemo}
          onLogout={handleLogout}
        >
          <Suspense fallback={<RouteFallbackSkeleton />}>
            {route === 'onboarding' || !session.farm ? (
              <OnboardingPage
                farmer={session.farmer}
                farm={session.farm}
                isEditing={Boolean(session.farm)}
                onSaved={handleProfileSaved}
                onCancel={session.farm ? () => navigate('dashboard') : undefined}
              />
            ) : route === 'dashboard' ? (
              <DashboardView
                farmer={session.farmer}
                farm={session.farm}
                weather={weather}
                weatherError={weatherError}
                risk={risk}
                market={market}
                dailyTip={dailyTip}
                loadingData={loadingData}
                loadingTip={loadingTip}
                tipError={tipError}
                cachedAt={cachedAt}
                unreadCount={unreadCount}
                onRefreshAll={() => void handleManualDashboardRefresh()}
                onUseDemoWeather={() => void handleWeatherModeChange('demo')}
                onRefreshTip={handleRefreshTip}
                onNavigate={(next) => navigate(next)}
              />
            ) : route === 'weather' ? (
              <WeatherView
                farmer={session.farmer}
                farm={session.farm}
                weather={weather}
                weatherError={weatherError}
                risk={risk}
                loading={loadingData}
                weatherMode={weatherMode}
                customRainLimit={customRainLimit}
                onChangeMode={handleWeatherModeChange}
                onChangeRainLimit={handleRainLimitChange}
                onRefresh={() => void handleManualWeatherRefresh()}
              />
            ) : route === 'market' ? (
              <MarketInsightsView
                selectedCrop={marketCrop}
                selectedState={marketState}
                selectedStateCode={marketStateCode}
                selectedDistrict={marketDistrict}
                selectedDistrictCode={marketDistrictCode}
                selectedMarket={marketName}
                marketMode={marketMode}
                estimate={market}
                loading={loadingData}
                onSelectCrop={handleSelectMarketCrop}
                onSelectState={handleSelectMarketState}
                onSelectDistrict={handleSelectMarketDistrict}
                onSelectMarket={handleSelectMarketMandi}
                onChangeMode={handleMarketModeChange}
              />
            ) : route === 'assistant' ? (
              <AIAssistantView
                farmer={session.farmer}
                farm={session.farm}
                weather={weather}
                risk={risk}
                market={market}
              />
            ) : (
              <NotificationsView
                notifications={safeNotifications}
                onMarkRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
              />
            )}
          </Suspense>
        </AppShell>
      )}
    </>
  );
}
