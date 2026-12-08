# FarmFore — API & Data Interface Documentation

FarmFore exposes a clean, symmetric API surface across both its **Express Full-Stack Server (`server.ts`)** and its **AWS Amplify Gen 2 AppSync GraphQL Schema (`amplify/data/resource.ts`)**, backed by resilient client-side fallback execution (`src/services/apiClient.ts`) when deployed to static hosts.

---

## 1. Data Provenance Contract

Every data payload returned to the FarmFore UI includes an explicit `provenance` field:
- `'LIVE'`: Real-time data retrieved from a verified external API (Open-Meteo weather forecast, AGMARKNET `data.gov.in` mandi API, or live Amazon Bedrock inference).
- `'DEMO'`: Clearly labelled sample/fallback data used when exploring the Sample Farmer Demo or when external API credentials (`DATA_GOV_API_KEY` or `BEDROCK_MODEL_ID`) are not configured.
- `'UNAVAILABLE'`: Returned when no verified market records exist for a selected district/crop—never substituted with fake or unrelated state data.

---

## 2. REST API Endpoints (`server.ts` & `src/services/apiClient.ts`)

All authenticated endpoints expect `Authorization: Bearer <session_token>` in request headers.

### 2.1 Health & Environment Readiness
- **`GET /api/health`**
  - **Auth:** Public
  - **Response (`200 OK`):**
    ```json
    {
      "status": "ok",
      "timestamp": "2026-12-08T20:00:00.000Z",
      "integrations": {
        "bedrockConfigured": false,
        "marketApiConfigured": false,
        "weatherApi": "open-meteo-live"
      },
      "warnings": []
    }
    ```

### 2.2 Authentication & Farmer Onboarding
- **`POST /api/auth/demo`**
  - **Auth:** Public (Rate-limited: 20 requests / 5 minutes per IP)
  - **Body:** `{ "preferredLanguage": "en" | "bn" | "hi" }`
  - **Response (`200 OK`):** Returns a pre-configured Demo Farmer (`Ramesh Mondal`, Kalna, Purba Bardhaman, West Bengal, 2.0 acres Tomato) with `isDemoSession: true`.
- **`POST /api/auth/signup`**
  - **Auth:** Public (Rate-limited: 20 requests / 5 minutes per IP)
  - **Body:**
    ```json
    {
      "name": "Ananya Roy",
      "email": "ananya@example.com",
      "password": "securepassword123",
      "preferredLanguage": "bn",
      "stateCode": "19",
      "stateName": "West Bengal",
      "districtCode": "306",
      "districtName": "Purba Bardhaman",
      "subdistrictCode": "02154",
      "subdistrictName": "Memari I",
      "village": "Memari",
      "pinCode": "713146",
      "cropName": "Rice (Paddy)",
      "landSize": 2.5,
      "sowingDate": "2026-11-15"
    }
    ```
  - **Validation:** Verifies `stateCode` and `districtCode` against the official India LGD registry (`src/features/location/locationService.ts`) and geocodes coordinates bounded strictly within the selected Indian state.
- **`POST /api/auth/login`**
  - **Body:** `{ "email": "ananya@example.com", "password": "securepassword123" }`
- **`POST /api/auth/logout`**
  - **Auth:** Bearer token (revokes active session token on server).
- **`GET /api/auth/me`**
  - **Auth:** Bearer token. Returns `{ farmer, farm, isDemoSession }`.
- **`PUT /api/profile`**
  - **Auth:** Bearer token. Updates farmer location (State, District, Subdistrict, Village, PIN), crop, land size, sowing date, and preferred language, re-geocoding farm coordinates automatically.

### 2.3 Weather Intelligence & Crop Risk
- **`GET /api/weather?lat=<number>&lon=<number>&crop=<string>`**
  - **Auth:** Bearer token
  - **Pipeline:** Queries Open-Meteo 5-day forecast (`temperature_2m`, `relative_humidity_2m`, `precipitation`, `wind_speed_10m`, daily min/max/probability) -> runs `calculateCropRisk()` -> caches result for 15 minutes (`src/services/ttlCache.ts`).
  - **Response (`200 OK`):**
    ```json
    {
      "weather": {
        "temperature": 29.4,
        "humidity": 74,
        "rainfall": 12.0,
        "windSpeed": 14.2,
        "recordedAt": "2026-12-08T20:00:00.000Z",
        "dailyForecast": [],
        "provenance": "LIVE"
      },
      "risk": {
        "riskLevel": "MODERATE",
        "score": 52,
        "summaryKey": "risk_summary_moderate",
        "factors": [],
        "actionKeys": ["action_check_drainage", "action_delay_spray"]
      }
    }
    ```

### 2.4 Location-Strict Market Intelligence
- **`GET /api/market?crop=<string>&district=<string>&state=<string>&stateCode=<string>&districtCode=<string>`**
  - **Auth:** Bearer token
  - **Pipeline:** Queries AGMARKNET (`data.gov.in` resource `9ef84268-d588-465a-a308-a864a43d0070`) when `DATA_GOV_API_KEY` is configured, filters strictly by state and district, computes 7-day trend and selling window via `evaluateSellingWindow()`, and tags `scope: 'DISTRICT' | 'NEARBY_STATE' | 'UNAVAILABLE'`.
  - **Response (`200 OK`):** Returns `{ prices, estimate, nearbyMandis, scope, unavailableMessage }`.

### 2.5 AI Farming Assistant (Amazon Bedrock)
- **`POST /api/assistant/ask`**
  - **Auth:** Bearer token (Rate-limited: 15 requests / minute per IP)
  - **Body:**
    ```json
    {
      "question": "আগামীকাল বৃষ্টির সম্ভাবনা থাকলে কি আজ টমেটো ক্ষেতে স্প্রে করব?",
      "language": "bn",
      "history": []
    }
    ```
  - **Pipeline:** Builds location-grounded prompt with the farmer's current weather, crop risk, and mandi observations -> invokes Amazon Bedrock `ConverseCommand` (`src/services/bedrockService.ts`) -> falls back to clearly labelled `provenance: 'DEMO'` advice if Bedrock credentials are not attached.

---

## 3. AWS Amplify Gen 2 GraphQL Schema (`amplify/data/resource.ts`)

When deployed with AWS Amplify Gen 2 (`npx ampx pipeline-deploy`), AWS AppSync exposes:
- **Models:** `Farmer`, `Farm`, `WeatherRecord`, `MarketPrice`, `AIRecommendation`, `Notification`
- **Custom Query:**
  ```graphql
  query AskFarmForeAI(
    $question: String!
    $language: FarmerPreferredLanguage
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
  ```
