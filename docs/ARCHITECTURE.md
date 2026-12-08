# FarmFore — AWS Architecture & System Design

**Project Title:** FarmFore — AI-Powered Agricultural Intelligence for Small Farmers  
**Tagline:** Growing Today, Securing Tomorrow.  
**Category:** `#social-good`

---

## 1. Architectural Philosophy

Smallholder farmers in India managing 1–3 acres operate on low-end Android devices, intermittent rural 3G/4G connections, and strict seasonal budgets. FarmFore is architected around three non-negotiable engineering principles:

1. **Zero Data Fabrication & Explicit Provenance:** Every weather reading, mandi price observation, and AI response carries an explicit provenance tag (`LIVE`, `DEMO`, or `UNAVAILABLE`). FarmFore never presents simulated prices or weather as real observations.
2. **Server-Side Secret Isolation:** AWS credentials, Amazon Bedrock configuration (`AWS_REGION`, `BEDROCK_MODEL_ID`), and `DATA_GOV_API_KEY` are read exclusively inside AWS Lambda functions or the Express backend (`server.ts`). No secrets are ever bundled into client JavaScript (`VITE_*`).
3. **Graceful Multi-Mode Execution:** The codebase supports three runtime modes from a single repository:
   - **AWS Amplify Gen 2 Full-Stack Production** (`amplify/backend.ts` + Amplify Hosting)
   - **Full-Stack Node.js / Container Runtime** (`server.ts` + Vite build)
   - **Static SPA Hosting with Client-Side Resilience** (e.g., Amplify Static Hosting or Cloudflare Workers at `https://farmfore.shuvamjana1.workers.dev`, using live CORS-enabled Open-Meteo forecasts and grounded local fallbacks when backend APIs are unprovisioned)

---

## 2. Verified Implementation Status Matrix

To maintain strict transparency for hackathon judges, the table below distinguishes between code implemented and tested in this repository versus cloud resources that require live AWS account provisioning:

| Component / AWS Service | Repository Implementation File(s) | Status in Codebase | Cloud Provisioning Requirement |
| --- | --- | --- | --- |
| **AWS Amplify Hosting** | `amplify.yml`, `vite.config.ts`, `package.json` | **Implemented & Verified** (`npm run build` outputs `dist/`) | Connect GitHub repo in AWS Amplify Console |
| **AWS Amplify Auth (Amazon Cognito)** | `amplify/auth/resource.ts`, `src/features/authentication/AuthPage.tsx` | **Implemented** (`defineAuth` with email login, `preferredUsername`, `locale`) | Provisioned when `npx ampx sandbox` or `npx ampx pipeline-deploy` runs |
| **AWS Amplify Data (AppSync + DynamoDB)** | `amplify/data/resource.ts` | **Implemented** (6 models with `allow.owner()` + `askFarmForeAI` custom query) | Provisioned via Amplify Gen 2 pipeline |
| **AWS Lambda — Weather & Risk Scheduler** | `amplify/functions/weather-risk-scheduler/resource.ts`, `handler.ts` | **Implemented** (`schedule: 'every 6h'`, Open-Meteo fetch + `calculateCropRisk`) | Provisioned via Amplify Gen 2 + EventBridge Scheduler |
| **AWS Lambda — Bedrock AI Advisor** | `amplify/functions/bedrock-advisor/resource.ts`, `handler.ts` | **Implemented** (invokes `invokeBedrockAdvisor` with least-privilege IAM policy) | Provisioned via Amplify Gen 2 |
| **Amazon Bedrock Runtime (`ConverseCommand`)** | `src/services/bedrockService.ts`, `src/services/bedrockService.test.ts` | **Implemented & Unit-Tested** (`@aws-sdk/client-bedrock-runtime`) | Requires `AWS_REGION`, `BEDROCK_MODEL_ID`, and Bedrock model access enabled in AWS account |
| **Official India LGD Location Database** | `src/data/india/*.json`, `src/features/location/locationService.ts` | **Implemented & Unit-Tested** (28 States, 8 UTs, 790 Districts, 7,112 Subdistricts) | Bundled directly in application (0 external cost) |
| **External Weather API (Open-Meteo)** | `src/features/weather/geocodingService.ts`, `server.ts`, `apiClient.ts` | **Implemented & Live** (5-day district/village forecast + geocoding) | Public non-commercial API (no API key required) |
| **External Market Data (AGMARKNET / data.gov.in)** | `src/features/market/marketService.ts`, `src/features/market-insights/sellingWindow.ts` | **Implemented & Unit-Tested** (strict state/district filtering + 7-day trend analysis) | Requires `DATA_GOV_API_KEY` for live mandi feed; falls back to labelled `DEMO DATA` when unset |

---

## 3. System Architecture Diagram (Mermaid)

```mermaid
flowchart TB
    subgraph Client["Farmer Device (Mobile PWA / Browser)"]
        UI["React 19 + Tailwind CSS (Midnight Emerald UI)"]
        I18N["Multilingual Engine (English, Bengali, Hindi + 9 languages)"]
        SPEECH["Web Speech API Voice Input (bn-IN, hi-IN, en-IN)"]
        LGD["Bundled India LGD Registry (28 States, 8 UTs, 790 Districts)"]
        CACHE["Offline Snapshot Cache (localStorage with timestamps)"]
    end

    subgraph AWS["AWS Cloud (AWS Amplify Gen 2 Architecture)"]
        HOST["AWS Amplify Hosting (HTTPS + Global CDN)"]
        AUTH["AWS Amplify Auth (Amazon Cognito User Pool)"]
        APPSYNC["AWS Amplify Data (AWS AppSync GraphQL API)"]
        DDB[("Amazon DynamoDB (Farmer, Farm, WeatherRecord, MarketPrice, AIRecommendation, Notification)")]
        EB["Amazon EventBridge Scheduler (every 6h)"]
        LAMBDA_W["AWS Lambda: farmfore-weather-risk-scheduler"]
        LAMBDA_AI["AWS Lambda: farmfore-bedrock-advisor (Least-Privilege IAM)"]
        BEDROCK["Amazon Bedrock Runtime (ConverseCommand)"]
    end

    subgraph External["External Verified Data Sources"]
        OPENMETEO["Open-Meteo Weather & Geocoding API"]
        AGMARKNET["Government of India AGMARKNET (data.gov.in API)"]
    end

    UI --> HOST
    UI --> AUTH
    UI --> APPSYNC
    APPSYNC --> DDB
    APPSYNC -->|"askFarmForeAI Query"| LAMBDA_AI
    LAMBDA_AI -->|"bedrock:InvokeModel"| BEDROCK
    EB -->|"Triggers every 6 hours"| LAMBDA_W
    LAMBDA_W -->|"5-Day Forecast"| OPENMETEO
    LAMBDA_W -->|"Store Risk & Alerts"| DDB
    UI -->|"Location & Market Request"| AGMARKNET
```

---

## 4. Data Models & Owner-Based Security (`amplify/data/resource.ts`)

FarmFore defines six core models in `amplify/data/resource.ts`:

1. **`Farmer`** (`allow.owner()`): Stores farmer name, email, preferred language (`en`, `bn`, `hi`, etc.), LGD `stateCode`, `stateName`, `districtCode`, `districtName`, `subdistrictCode`, `subdistrictName`, `village`, and `pinCode`.
2. **`Farm`** (`allow.owner()`): Belongs to `Farmer`. Stores `cropName`, `landSize` (in acres), `sowingDate`, verified `latitude` and `longitude`, and `locationSource` (`village-geocoded`, `subdistrict-geocoded`, `district-geocoded`, `district-representative`, or `pin-geocoded`).
3. **`WeatherRecord`** (`allow.owner()`): Belongs to `Farm`. Stores temperature, humidity, rainfall (mm), rainfall probability (%), wind speed (km/h), computed `riskLevel` (`LOW`, `MODERATE`, `HIGH`), `riskExplanation`, and `recordedAt`.
4. **`MarketPrice`** (`allow.authenticated().to(['read'])`): Stores `cropName`, `variety`, `marketName`, `district`, `state`, modal `price`, `minPrice`, `maxPrice`, `unit`, `observedAt`, and `source`.
5. **`AIRecommendation`** (`allow.owner()`): Belongs to `Farmer` and `Farm`. Persists localized advice categorized by `WEATHER`, `MARKET`, `CROP_CARE`, or `GENERAL`.
6. **`Notification`** (`allow.owner()`): Belongs to `Farmer`. Stores weather or market alerts with `severity` (`INFO`, `WARNING`, `HIGH`) and `readStatus`.

---

## 5. Transparent Crop-Risk Engine (`src/features/crop-risk/riskEngine.ts`)

Rather than relying on opaque black-box scores, FarmFore evaluates 5-day weather forecasts against crop-specific agronomic thresholds for **Rice (Paddy)**, **Tomato**, **Potato**, **Onion**, **Wheat**, **Maize**, **Mustard**, and **Vegetables**:

- **Heavy Rainfall Thresholds:** e.g., Tomato alerts at $\ge 35\text{ mm}$ daily rainfall (waterlogging and fruit cracking risk), whereas Rice tolerates higher standing water up to $\ge 75\text{ mm}$.
- **Heat Stress Thresholds:** Flags daytime temperatures exceeding crop tolerance (e.g., $\ge 35^\circ\text{C}$ for Tomato/Potato).
- **Fungal Humidity & Rain Combination:** Flags sustained high relative humidity ($\ge 82\%$) paired with multi-day rain probability ($\ge 65\%$).
- **High Wind Lodging Risk:** Flags gusts exceeding crop stem tolerance ($\ge 32\text{ km/h}$).

---

## 6. Security Architecture

- **Least-Privilege IAM:** `amplify/backend.ts` restricts `farmfore-bedrock-advisor` Lambda strictly to `bedrock:InvokeModel` on foundation models and inference profiles.
- **Strict Bedrock ID Validation:** `validateBedrockConfig()` in `src/services/bedrockService.ts` validates `AWS_REGION` and `BEDROCK_MODEL_ID` syntax and passes `BEDROCK_MODEL_ID` verbatim to `ConverseCommand` without ever mutating or guessing inference profile prefixes.
- **Rate Limiting & Input Sanitization:** `src/services/rateLimiter.ts` enforces per-IP sliding-window limits on authentication (`/api/auth/*`) and AI advisory (`/api/assistant/ask`) endpoints, and caps user questions at 600 characters.
