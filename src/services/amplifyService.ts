import {
  confirmSignUp,
  fetchAuthSession,
  fetchUserAttributes,
  getCurrentUser,
  resendSignUpCode,
  signIn,
  signOut,
  signUp,
  updateUserAttributes,
} from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
  getDistrictByCode,
  getStateByCode,
  getSubdistrictByCode,
} from '../features/location/locationService';
import { isValidIndianPinCode } from '../features/location/locationValidation';
import { resolveIndianLocationCoordinates } from '../features/weather/geocodingService';
import { isSupportedLanguage } from '../locales';
import { DEMO_FARM } from './demoData';
import { getAmplifyRuntimeStatus, isAmplifyAuthEnabled, isAmplifyDataEnabled } from './amplifyConfig';
import type {
  AIRecommendation,
  AuthSession,
  ChatHistoryTurn,
  CropRiskAssessment,
  Farm,
  Farmer,
  FarmNotification,
  Language,
  LocationSource,
  MarketPrice,
  WeatherSummary,
} from '../types';

export interface AmplifySignUpOutcome {
  needsConfirmation: boolean;
  email: string;
  session?: AuthSession;
}

interface GraphQLClient {
  graphql: (options: {
    query: string;
    variables?: Record<string, unknown>;
    authMode?: 'userPool';
  }) => Promise<unknown>;
}

let cachedDataClient: GraphQLClient | null = null;
const lastWeatherWriteByFarmId = new Map<string, number>();
const WEATHER_WRITE_MIN_INTERVAL_MS = 3 * 60 * 60 * 1000; // 3 hours — stays deep inside DynamoDB/AppSync Free Tier

function getDataClient(): GraphQLClient | null {
  if (!isAmplifyDataEnabled()) return null;
  if (!cachedDataClient) {
    cachedDataClient = generateClient({ authMode: 'userPool' }) as unknown as GraphQLClient;
  }
  return cachedDataClient;
}

// GraphQL operations matching amplify/data/resource.ts schema
const LIST_FARMERS_QUERY = /* GraphQL */ `
  query ListFarmers($limit: Int) {
    listFarmers(limit: $limit) {
      items {
        id
        name
        email
        preferredLanguage
        country
        stateCode
        stateName
        districtCode
        districtName
        subdistrictCode
        subdistrictName
        village
        pinCode
        createdAt
      }
    }
  }
`;

const CREATE_FARMER_MUTATION = /* GraphQL */ `
  mutation CreateFarmer($input: CreateFarmerInput!) {
    createFarmer(input: $input) {
      id
      name
      email
      preferredLanguage
      country
      stateCode
      stateName
      districtCode
      districtName
      subdistrictCode
      subdistrictName
      village
      pinCode
      createdAt
    }
  }
`;

const UPDATE_FARMER_MUTATION = /* GraphQL */ `
  mutation UpdateFarmer($input: UpdateFarmerInput!) {
    updateFarmer(input: $input) {
      id
      name
      email
      preferredLanguage
      country
      stateCode
      stateName
      districtCode
      districtName
      subdistrictCode
      subdistrictName
      village
      pinCode
      createdAt
    }
  }
`;

const LIST_FARMS_QUERY = /* GraphQL */ `
  query ListFarms($limit: Int) {
    listFarms(limit: $limit) {
      items {
        id
        farmerId
        cropName
        landSize
        sowingDate
        latitude
        longitude
        locationSource
        createdAt
      }
    }
  }
`;

const CREATE_FARM_MUTATION = /* GraphQL */ `
  mutation CreateFarm($input: CreateFarmInput!) {
    createFarm(input: $input) {
      id
      farmerId
      cropName
      landSize
      sowingDate
      latitude
      longitude
      locationSource
      createdAt
    }
  }
`;

const UPDATE_FARM_MUTATION = /* GraphQL */ `
  mutation UpdateFarm($input: UpdateFarmInput!) {
    updateFarm(input: $input) {
      id
      farmerId
      cropName
      landSize
      sowingDate
      latitude
      longitude
      locationSource
      createdAt
    }
  }
`;

const CREATE_WEATHER_RECORD_MUTATION = /* GraphQL */ `
  mutation CreateWeatherRecord($input: CreateWeatherRecordInput!) {
    createWeatherRecord(input: $input) {
      id
      farmId
      recordedAt
    }
  }
`;

const LIST_MARKET_PRICES_QUERY = /* GraphQL */ `
  query ListMarketPrices($limit: Int) {
    listMarketPrices(limit: $limit) {
      items {
        id
        cropName
        variety
        marketName
        district
        state
        price
        minPrice
        maxPrice
        unit
        observedAt
        source
      }
    }
  }
`;

const LIST_AI_RECOMMENDATIONS_QUERY = /* GraphQL */ `
  query ListAIRecommendations($limit: Int) {
    listAIRecommendations(limit: $limit) {
      items {
        id
        farmerId
        farmId
        recommendation
        language
        category
        createdAt
      }
    }
  }
`;

const CREATE_AI_RECOMMENDATION_MUTATION = /* GraphQL */ `
  mutation CreateAIRecommendation($input: CreateAIRecommendationInput!) {
    createAIRecommendation(input: $input) {
      id
      farmerId
      farmId
      recommendation
      language
      category
      createdAt
    }
  }
`;

const LIST_NOTIFICATIONS_QUERY = /* GraphQL */ `
  query ListNotifications($limit: Int) {
    listNotifications(limit: $limit) {
      items {
        id
        farmerId
        title
        message
        severity
        createdAt
        readStatus
      }
    }
  }
`;

const UPDATE_NOTIFICATION_MUTATION = /* GraphQL */ `
  mutation UpdateNotification($input: UpdateNotificationInput!) {
    updateNotification(input: $input) {
      id
      farmerId
      title
      message
      severity
      createdAt
      readStatus
    }
  }
`;

const ASK_FARMFORE_AI_QUERY = /* GraphQL */ `
  query AskFarmForeAI(
    $question: String!
    $language: AskFarmForeAILanguage
    $farmContextJson: String
    $historyJson: String
  ) {
    askFarmForeAI(
      question: $question
      language: $language
      farmContextJson: $farmContextJson
      historyJson: $historyJson
    ) {
      recommendation
      provider
      modelUsed
      createdAt
    }
  }
`;

function toValidLanguage(raw: unknown): Language {
  return isSupportedLanguage(raw) ? raw : 'en';
}

function toLocationSource(raw: unknown): LocationSource {
  const valid: LocationSource[] = [
    'village-geocoded',
    'subdistrict-geocoded',
    'district-geocoded',
    'district-representative',
    'pin-geocoded',
  ];
  return typeof raw === 'string' && valid.includes(raw as LocationSource)
    ? (raw as LocationSource)
    : 'district-geocoded';
}

function mapAmplifyFarmerRecord(raw: Record<string, unknown>, fallbackId: string, fallbackEmail: string): Farmer {
  const stateName = typeof raw.stateName === 'string' ? raw.stateName : '';
  const districtName = typeof raw.districtName === 'string' ? raw.districtName : '';
  return {
    id: typeof raw.id === 'string' ? raw.id : fallbackId,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : fallbackEmail.split('@')[0] || 'Farmer',
    email: typeof raw.email === 'string' ? raw.email : fallbackEmail,
    preferredLanguage: toValidLanguage(raw.preferredLanguage),
    country: typeof raw.country === 'string' && raw.country ? raw.country : 'India',
    stateCode: typeof raw.stateCode === 'string' ? raw.stateCode : '',
    stateName,
    districtCode: typeof raw.districtCode === 'string' ? raw.districtCode : '',
    districtName,
    subdistrictCode: typeof raw.subdistrictCode === 'string' ? raw.subdistrictCode : undefined,
    subdistrictName: typeof raw.subdistrictName === 'string' ? raw.subdistrictName : undefined,
    village: typeof raw.village === 'string' ? raw.village : '',
    district: districtName,
    state: stateName,
    pinCode: typeof raw.pinCode === 'string' ? raw.pinCode : undefined,
    isDemo: false,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

function mapAmplifyFarmRecord(raw: Record<string, unknown>, farmerId: string): Farm {
  return {
    id: typeof raw.id === 'string' ? raw.id : `farm-${farmerId}`,
    farmerId: typeof raw.farmerId === 'string' ? raw.farmerId : farmerId,
    cropName: typeof raw.cropName === 'string' ? raw.cropName : 'Tomato',
    landSize: typeof raw.landSize === 'number' && Number.isFinite(raw.landSize) ? raw.landSize : 1,
    sowingDate: typeof raw.sowingDate === 'string' ? raw.sowingDate : undefined,
    latitude: typeof raw.latitude === 'number' ? raw.latitude : DEMO_FARM.latitude,
    longitude: typeof raw.longitude === 'number' ? raw.longitude : DEMO_FARM.longitude,
    locationSource: toLocationSource(raw.locationSource),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  };
}

async function runGraphql<T>(query: string, variables?: Record<string, unknown>): Promise<T | null> {
  const client = getDataClient();
  if (!client) return null;
  const response = (await client.graphql({
    query,
    variables,
    authMode: 'userPool',
  })) as { data?: T; errors?: Array<{ message?: string }> };

  if (response.errors && response.errors.length > 0) {
    throw new Error(response.errors[0]?.message || 'Amplify Data GraphQL operation failed.');
  }
  return response.data ?? null;
}

async function fetchFarmerAndFarmFromAmplifyData(
  userId: string,
  fallbackName: string,
  fallbackEmail: string,
  fallbackLanguage: Language
): Promise<{ farmer: Farmer; farm: Farm | null }> {
  const fallbackFarmer: Farmer = {
    id: userId,
    name: fallbackName || fallbackEmail.split('@')[0] || 'Farmer',
    email: fallbackEmail,
    preferredLanguage: fallbackLanguage,
    country: 'India',
    stateCode: '',
    stateName: '',
    districtCode: '',
    districtName: '',
    village: '',
    district: '',
    state: '',
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  if (!isAmplifyDataEnabled()) {
    return { farmer: fallbackFarmer, farm: null };
  }

  try {
    const farmerData = await runGraphql<{ listFarmers?: { items?: Array<Record<string, unknown>> } }>(
      LIST_FARMERS_QUERY,
      { limit: 5 }
    );
    const firstFarmer = farmerData?.listFarmers?.items?.find((item) => item && typeof item.id === 'string');
    const farmer = firstFarmer
      ? mapAmplifyFarmerRecord(firstFarmer, userId, fallbackEmail)
      : fallbackFarmer;

    const farmData = await runGraphql<{ listFarms?: { items?: Array<Record<string, unknown>> } }>(
      LIST_FARMS_QUERY,
      { limit: 5 }
    );
    const firstFarm = farmData?.listFarms?.items?.find((item) => item && typeof item.id === 'string');
    const farm = firstFarm ? mapAmplifyFarmRecord(firstFarm, farmer.id) : null;

    return { farmer, farm };
  } catch {
    return { farmer: fallbackFarmer, farm: null };
  }
}

export const amplifyService = {
  getStatus: getAmplifyRuntimeStatus,

  isReadyForAuth(): boolean {
    return isAmplifyAuthEnabled();
  },

  isReadyForData(): boolean {
    return isAmplifyDataEnabled();
  },

  /**
   * Restores an active Amazon Cognito session via AWS Amplify Auth and loads the farmer's
   * Amplify Data (`Farmer` + `Farm`) profile if available.
   */
  async restoreSession(): Promise<AuthSession | null> {
    if (!isAmplifyAuthEnabled()) return null;
    try {
      const user = await getCurrentUser();
      const [authSession, attributes] = await Promise.all([
        fetchAuthSession(),
        fetchUserAttributes().catch(() => ({} as Record<string, string | undefined>)),
      ]);
      const idToken = authSession.tokens?.idToken?.toString();
      if (!idToken) return null;

      const email = attributes.email || user.signInDetails?.loginId || '';
      const name = attributes.preferred_username || email.split('@')[0] || 'Farmer';
      const preferredLanguage = toValidLanguage(attributes.locale);

      const { farmer, farm } = await fetchFarmerAndFarmFromAmplifyData(
        user.userId,
        name,
        email,
        preferredLanguage
      );

      return {
        token: idToken,
        farmer,
        farm,
        isDemo: false,
      };
    } catch {
      return null;
    }
  },

  /**
   * Registers a new farmer in Amazon Cognito via AWS Amplify Auth.
   * Returns `needsConfirmation: true` when Cognito requires email verification code confirmation.
   */
  async signUp(input: {
    name: string;
    email: string;
    password: string;
    preferredLanguage: Language;
  }): Promise<AmplifySignUpOutcome> {
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanName = input.name.trim().slice(0, 80);

    const result = await signUp({
      username: cleanEmail,
      password: input.password,
      options: {
        userAttributes: {
          email: cleanEmail,
          preferred_username: cleanName,
          locale: input.preferredLanguage || 'en',
        },
      },
    });

    if (result.nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
      return {
        needsConfirmation: true,
        email: cleanEmail,
      };
    }

    // If Cognito auto-confirmed the account, immediately sign in
    const session = await this.signIn({ email: cleanEmail, password: input.password });
    return {
      needsConfirmation: false,
      email: cleanEmail,
      session,
    };
  },

  async confirmSignUpAndSignIn(input: {
    email: string;
    password: string;
    code: string;
  }): Promise<AuthSession> {
    const cleanEmail = input.email.trim().toLowerCase();
    await confirmSignUp({
      username: cleanEmail,
      confirmationCode: input.code.trim(),
    });
    return this.signIn({ email: cleanEmail, password: input.password });
  },

  async resendVerificationCode(email: string): Promise<void> {
    await resendSignUpCode({ username: email.trim().toLowerCase() });
  },

  /**
   * Authenticates an existing farmer with Amazon Cognito via AWS Amplify Auth and hydrates
   * their Amplify Data records.
   */
  async signIn(input: { email: string; password: string }): Promise<AuthSession> {
    const cleanEmail = input.email.trim().toLowerCase();
    const result = await signIn({
      username: cleanEmail,
      password: input.password,
    });

    if (!result.isSignedIn) {
      if (result.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
        const err = new Error('Please verify your email address with the confirmation code sent to you.');
        (err as Error & { code?: string }).code = 'CONFIRM_SIGN_UP_REQUIRED';
        throw err;
      }
      throw new Error('Additional sign-in verification is required in AWS Cognito.');
    }

    const restored = await this.restoreSession();
    if (!restored) {
      throw new Error('Signed in with Cognito, but could not load session token.');
    }
    return restored;
  },

  async signOut(): Promise<void> {
    if (!isAmplifyAuthEnabled()) return;
    try {
      await signOut();
    } catch {
      // Ignore if no Cognito user is active
    }
  },

  /**
   * Saves validated LGD Indian location, crop, and preferences to AWS Amplify Data
   * (`Farmer` and `Farm` DynamoDB models) and updates Cognito `preferred_username`/`locale`.
   */
  async saveProfileAndFarm(input: {
    currentFarmer: Farmer;
    currentFarm: Farm | null;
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
      throw new Error(
        'Please select a valid Indian State/UT, a District belonging to that State/UT, crop name, and valid land size in acres.'
      );
    }

    if (input.pinCode && !isValidIndianPinCode(input.pinCode)) {
      throw new Error('PIN code must be a valid 6-digit Indian postal code.');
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

    const latitude =
      geocoded?.latitude ??
      (resolvedState.bounds
        ? Number(((resolvedState.bounds[0] + resolvedState.bounds[1]) / 2).toFixed(4))
        : DEMO_FARM.latitude);
    const longitude =
      geocoded?.longitude ??
      (resolvedState.bounds
        ? Number(((resolvedState.bounds[2] + resolvedState.bounds[3]) / 2).toFixed(4))
        : DEMO_FARM.longitude);
    const locationSource: LocationSource = geocoded?.locationSource ?? 'district-representative';

    const now = new Date().toISOString();
    const cleanName = input.name.trim().slice(0, 80) || input.currentFarmer.name;

    // Best-effort sync of Cognito profile attributes
    if (isAmplifyAuthEnabled()) {
      await updateUserAttributes({
        userAttributes: {
          preferred_username: cleanName,
          locale: input.preferredLanguage,
        },
      }).catch(() => undefined);
    }

    let savedFarmer: Farmer = {
      ...input.currentFarmer,
      name: cleanName,
      preferredLanguage: input.preferredLanguage,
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
      pinCode: input.pinCode?.trim() || undefined,
    };

    let savedFarm: Farm = {
      id: input.currentFarm?.id || `farm-${savedFarmer.id}`,
      farmerId: savedFarmer.id,
      cropName,
      landSize,
      sowingDate: input.sowingDate?.trim() || undefined,
      latitude,
      longitude,
      locationSource,
      createdAt: input.currentFarm?.createdAt || now,
    };

    if (isAmplifyDataEnabled()) {
      const existingFarmers = await runGraphql<{
        listFarmers?: { items?: Array<Record<string, unknown>> };
      }>(LIST_FARMERS_QUERY, { limit: 5 }).catch(() => null);
      const existingFarmerRecord = existingFarmers?.listFarmers?.items?.find(
        (item) => item && typeof item.id === 'string'
      );

      const farmerPayload = {
        name: savedFarmer.name,
        email: savedFarmer.email,
        preferredLanguage: savedFarmer.preferredLanguage,
        country: savedFarmer.country,
        stateCode: savedFarmer.stateCode,
        stateName: savedFarmer.stateName,
        districtCode: savedFarmer.districtCode,
        districtName: savedFarmer.districtName,
        subdistrictCode: savedFarmer.subdistrictCode ?? null,
        subdistrictName: savedFarmer.subdistrictName ?? null,
        village: savedFarmer.village || null,
        pinCode: savedFarmer.pinCode ?? null,
      };

      if (existingFarmerRecord?.id) {
        const updated = await runGraphql<{ updateFarmer?: Record<string, unknown> }>(
          UPDATE_FARMER_MUTATION,
          { input: { id: existingFarmerRecord.id, ...farmerPayload } }
        );
        if (updated?.updateFarmer) {
          savedFarmer = mapAmplifyFarmerRecord(
            updated.updateFarmer,
            savedFarmer.id,
            savedFarmer.email
          );
        }
      } else {
        const created = await runGraphql<{ createFarmer?: Record<string, unknown> }>(
          CREATE_FARMER_MUTATION,
          { input: { ...farmerPayload, createdAt: savedFarmer.createdAt } }
        );
        if (created?.createFarmer) {
          savedFarmer = mapAmplifyFarmerRecord(
            created.createFarmer,
            savedFarmer.id,
            savedFarmer.email
          );
        }
      }

      const existingFarms = await runGraphql<{
        listFarms?: { items?: Array<Record<string, unknown>> };
      }>(LIST_FARMS_QUERY, { limit: 5 }).catch(() => null);
      const existingFarmRecord = existingFarms?.listFarms?.items?.find(
        (item) => item && typeof item.id === 'string'
      );

      const farmPayload = {
        farmerId: savedFarmer.id,
        cropName: savedFarm.cropName,
        landSize: savedFarm.landSize,
        sowingDate: savedFarm.sowingDate ?? null,
        latitude: savedFarm.latitude,
        longitude: savedFarm.longitude,
        locationSource: savedFarm.locationSource,
      };

      if (existingFarmRecord?.id) {
        const updated = await runGraphql<{ updateFarm?: Record<string, unknown> }>(
          UPDATE_FARM_MUTATION,
          { input: { id: existingFarmRecord.id, ...farmPayload } }
        );
        if (updated?.updateFarm) {
          savedFarm = mapAmplifyFarmRecord(updated.updateFarm, savedFarmer.id);
        }
      } else {
        const created = await runGraphql<{ createFarm?: Record<string, unknown> }>(
          CREATE_FARM_MUTATION,
          { input: { ...farmPayload, createdAt: savedFarm.createdAt } }
        );
        if (created?.createFarm) {
          savedFarm = mapAmplifyFarmRecord(created.createFarm, savedFarmer.id);
        }
      }
    }

    return { farmer: savedFarmer, farm: savedFarm };
  },

  /**
   * Persists a live weather + crop risk snapshot to Amplify Data (`WeatherRecord`),
   * throttled to at most once every 3 hours per farm to preserve Free Tier write quotas.
   */
  async recordWeatherSnapshot(
    farmId: string,
    weather: WeatherSummary,
    risk: CropRiskAssessment
  ): Promise<void> {
    if (!isAmplifyDataEnabled() || !farmId) return;
    const now = Date.now();
    const lastWrite = lastWeatherWriteByFarmId.get(farmId) || 0;
    if (now - lastWrite < WEATHER_WRITE_MIN_INTERVAL_MS) {
      return;
    }
    lastWeatherWriteByFarmId.set(farmId, now);
    await runGraphql(CREATE_WEATHER_RECORD_MUTATION, {
      input: {
        farmId,
        temperature: weather.temperature,
        humidity: weather.humidity,
        rainfall: weather.rainfall,
        rainfallProbability: weather.rainfallProbability,
        windSpeed: weather.windSpeed,
        riskLevel: risk.riskLevel,
        riskExplanation: risk.summaryKey,
        recordedAt: weather.recordedAt,
      },
    }).catch(() => undefined);
  },

  /**
   * Reads shared `MarketPrice` entries stored in Amplify Data (populated by scheduled jobs).
   */
  async listMarketPrices(): Promise<MarketPrice[]> {
    if (!isAmplifyDataEnabled()) return [];
    const data = await runGraphql<{ listMarketPrices?: { items?: Array<Record<string, unknown>> } }>(
      LIST_MARKET_PRICES_QUERY,
      { limit: 100 }
    ).catch(() => null);
    const items = data?.listMarketPrices?.items || [];
    return items
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item.cropName === 'string'))
      .map((item) => ({
        id: String(item.id || `mp-${Date.now()}`),
        cropName: String(item.cropName),
        variety: typeof item.variety === 'string' ? item.variety : undefined,
        marketName: String(item.marketName || 'Local Mandi'),
        district: String(item.district || ''),
        state: String(item.state || ''),
        price: Number(item.price || 0),
        minPrice: typeof item.minPrice === 'number' ? item.minPrice : undefined,
        maxPrice: typeof item.maxPrice === 'number' ? item.maxPrice : undefined,
        unit: String(item.unit || 'INR/quintal'),
        observedAt: String(item.observedAt || new Date().toISOString()),
        source: String(item.source || 'AWS Amplify Data (AGMARKNET)'),
        provenance: 'LIVE' as const,
      }));
  },

  /**
   * Lists owner-scoped `Notification` items from Amplify Data.
   */
  async listNotifications(): Promise<FarmNotification[]> {
    if (!isAmplifyDataEnabled()) return [];
    const data = await runGraphql<{ listNotifications?: { items?: Array<Record<string, unknown>> } }>(
      LIST_NOTIFICATIONS_QUERY,
      { limit: 30 }
    ).catch(() => null);
    const items = data?.listNotifications?.items || [];
    return items
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item.id === 'string'))
      .map((item): FarmNotification => {
        const severity: FarmNotification['severity'] =
          item.severity === 'HIGH' || item.severity === 'WARNING' || item.severity === 'INFO'
            ? item.severity
            : 'INFO';
        const title = String(item.title || '');
        const lowerTitle = title.toLowerCase();
        const category: FarmNotification['category'] = lowerTitle.includes('market') || lowerTitle.includes('price')
          ? 'MARKET_UPDATE'
          : lowerTitle.includes('forecast')
            ? 'FORECAST_CHANGE'
            : lowerTitle.includes('crop')
              ? 'CROP_REMINDER'
              : 'WEATHER';
        return {
          id: String(item.id),
          farmerId: String(item.farmerId || ''),
          title,
          message: String(item.message || ''),
          severity,
          category,
          createdAt: String(item.createdAt || new Date().toISOString()),
          readStatus: Boolean(item.readStatus),
          provenance: 'LIVE',
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async markNotificationsRead(input: { id?: string; all?: boolean }): Promise<FarmNotification[]> {
    const existing = await this.listNotifications();
    const toUpdate = existing.filter((item) => {
      if (item.readStatus) return false;
      return Boolean(input.all || (input.id && item.id === input.id));
    });

    await Promise.all(
      toUpdate.map((item) =>
        runGraphql(UPDATE_NOTIFICATION_MUTATION, {
          input: { id: item.id, readStatus: true },
        }).catch(() => undefined)
      )
    );

    return existing.map((item) =>
      input.all || (input.id && item.id === input.id) ? { ...item, readStatus: true } : item
    );
  },

  /**
   * Lists owner-scoped `AIRecommendation` items from Amplify Data.
   */
  async listRecommendations(): Promise<AIRecommendation[]> {
    if (!isAmplifyDataEnabled()) return [];
    const data = await runGraphql<{
      listAIRecommendations?: { items?: Array<Record<string, unknown>> };
    }>(LIST_AI_RECOMMENDATIONS_QUERY, { limit: 25 }).catch(() => null);
    const items = data?.listAIRecommendations?.items || [];
    return items
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item.id === 'string'))
      .map((item): AIRecommendation => {
        const category: AIRecommendation['category'] =
          item.category === 'WEATHER' ||
          item.category === 'MARKET' ||
          item.category === 'CROP_CARE' ||
          item.category === 'GENERAL'
            ? item.category
            : 'GENERAL';
        return {
          id: String(item.id),
          farmerId: String(item.farmerId || ''),
          farmId: String(item.farmId || ''),
          recommendation: String(item.recommendation || ''),
          language: toValidLanguage(item.language),
          category,
          provider: 'amazon-bedrock',
          provenance: 'LIVE',
          createdAt: String(item.createdAt || new Date().toISOString()),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  /**
   * Invokes the authenticated `askFarmForeAI` Amplify Gen 2 GraphQL query backed by
   * `farmfore-bedrock-advisor` Lambda -> Amazon Bedrock, and persists the `AIRecommendation`.
   */
  async askBedrockViaAmplify(input: {
    farmerId: string;
    farmId: string;
    question: string;
    language: Language;
    context: Record<string, unknown>;
    history?: ChatHistoryTurn[];
  }): Promise<AIRecommendation> {
    const data = await runGraphql<{
      askFarmForeAI?: {
        recommendation: string;
        provider: string;
        modelUsed: string;
        createdAt: string;
      };
    }>(ASK_FARMFORE_AI_QUERY, {
      question: input.question.trim().slice(0, 600),
      language: input.language,
      farmContextJson: JSON.stringify(input.context),
      historyJson: JSON.stringify((input.history || []).slice(-6)),
    });

    const result = data?.askFarmForeAI;
    if (!result || !result.recommendation) {
      throw new Error('Amazon Bedrock via Amplify returned an empty response.');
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

    const provider: AIRecommendation['provider'] =
      result.provider === 'amazon-bedrock'
        ? 'amazon-bedrock'
        : result.provider === 'gemini-free-tier' || result.provider === 'gemini'
          ? 'gemini'
          : 'demo';
    const provenance: AIRecommendation['provenance'] =
      provider === 'amazon-bedrock' || provider === 'gemini' ? 'LIVE' : 'DEMO';

    const rec: AIRecommendation = {
      id: `rec-amplify-${Date.now()}`,
      farmerId: input.farmerId,
      farmId: input.farmId,
      recommendation: result.recommendation,
      language: input.language,
      category,
      provider,
      provenance,
      modelUsed: result.modelUsed,
      createdAt: result.createdAt || new Date().toISOString(),
    };

    // Persist owner-scoped AIRecommendation in DynamoDB via AppSync
    await runGraphql(CREATE_AI_RECOMMENDATION_MUTATION, {
      input: {
        farmerId: rec.farmerId,
        farmId: rec.farmId,
        recommendation: rec.recommendation,
        language: rec.language,
        category: rec.category,
        createdAt: rec.createdAt,
      },
    }).catch(() => undefined);

    return rec;
  },
};
