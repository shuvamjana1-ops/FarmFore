# FarmFore — Moving Farming Forward

> **Growing Today, Securing Tomorrow.**

FarmFore is a mobile-first, installable PWA agricultural decision-support platform designed for small Indian farmers (1–3 acres) across **all 28 States and 8 Union Territories of India**. It converts live farm-coordinate weather forecasts, location-strict mandi price observations, and AI-powered agricultural guidance into simple, actionable daily decisions—with full UI translations in **English**, **বাংলা (Bengali)**, and **हिन्दी (Hindi)** plus AI advisory support across **12 major Indian languages**.

---

## Architecture Overview

### Frontend
- **React 19 + TypeScript + Tailwind CSS + Lucide React + Vite PWA**
- Mobile-first UI with Unicode-compatible fonts (`Noto Sans Bengali`, `Noto Sans Devanagari`, `Plus Jakarta Sans`, `Bricolage Grotesque`, `IBM Plex Mono`)
- Offline snapshot caching (`src/services/offlineCache.ts`) with visible "last updated" timestamps and lazy-loaded routes for low-end Android phones

### Backend & AWS Production Pipeline
- **Local / Container Server (`server.ts`)**: Express + Vite middleware, strict server-side environment validation (`src/services/envConfig.ts`), sliding-window rate limiting (`src/services/rateLimiter.ts`), server-side token revocation, response TTL caching, and full REST APIs mirroring the 6 Amplify Data models.
- **AWS Amplify Gen 2 (`/amplify/`)**:
  - **AWS Amplify Auth** (`amplify/auth/resource.ts`): Amazon Cognito email/password user pools
  - **AWS Amplify Data** (`amplify/data/resource.ts`): DynamoDB + AppSync models (`Farmer`, `Farm`, `WeatherRecord`, `MarketPrice`, `AIRecommendation`, `Notification`) with strict `allow.owner()` authorization
  - **Weather Pipeline** (`amplify/functions/weather-risk-scheduler/`): Amazon EventBridge Scheduler (`every 6h`) -> Weather Lambda -> Open-Meteo API -> `riskEngine.ts` -> Amplify Data
  - **AI Pipeline** (`amplify/functions/bedrock-advisor/` + `src/services/bedrockService.ts`): Farmer Question -> Authenticated Lambda / Express API -> Amazon Bedrock (`@aws-sdk/client-bedrock-runtime` `ConverseCommand`) -> Farmer Dashboard

### Official India-Wide Administrative Location Database (LGD)
- **Source**: Government of India Local Government Directory ([https://lgdirectory.gov.in/](https://lgdirectory.gov.in/)), imported from the official LGD CSV dump (`lgd-2026-12-08`, last updated `2026-12-08`).
- **Coverage**: **28 States**, **8 Union Territories**, **790 Districts**, and **7,112 Subdistricts/Blocks** stored in normalized JSON files under `src/data/india/`:
  - `src/data/india/states.json` (with official LGD codes, aliases, and geographic bounding boxes)
  - `src/data/india/districts.json` (linked by `stateCode` with common spelling aliases such as `East Midnapore -> Purba Medinipur`, `Bangalore -> Bengaluru Urban`)
  - `src/data/india/subdistricts.json` (lazy-loaded on demand by `districtCode` to keep mobile bundles light)
  - `src/data/india/metadata.json` (source attribution, version, last updated date, and validated entity counts)
- **Admin Refresh Workflow (Zero Frontend Code Changes)**:
  ```bash
  # Download latest LGD CSVs (states.csv, districts.csv, subdistricts.csv) into a folder, then run:
  node scripts/import-india-lgd.mjs /path/to/lgd-csv-folder --version lgd-YYYY-MM-DD --date YYYY-MM-DD
  ```
  The importer validates 28 States + 8 UTs, 0 duplicate codes, and 0 orphan parent mappings before writing updated JSON files.
- **Coordinate Resolution & Weather Accuracy**: `src/features/weather/geocodingService.ts` resolves village/subdistrict/district/PIN coordinates via Open-Meteo Geocoding validated strictly inside India and the selected state's bounding box—never silently defaulting to a state capital.
- **Location-Strict Market Intelligence**: `src/features/market/marketService.ts` queries AGMARKNET (`DATA_GOV_API_KEY`) for the selected state, district, and commodity, labels nearby mandis outside the selected district clearly, never substitutes unrelated state prices, and displays *"Market price information is currently unavailable for this location."* when no verified records exist.

---

## Environment Variables (Server / Lambda Only)

Configure these strictly in server-side environment settings (Amplify Console Environment Variables / AWS Lambda / Secrets). **Never expose secrets in frontend JavaScript or prefix them with `VITE_`.**

| Variable | Required For | Notes |
| --- | --- | --- |
| `AWS_REGION` | Amazon Bedrock | Valid AWS region where your model is enabled (e.g., `ap-south-1`). |
| `BEDROCK_MODEL_ID` | Amazon Bedrock | **Exact** foundation model ID or inference profile ID/ARN accessible in `AWS_REGION`. FarmFore never guesses or constructs inference profile IDs from model IDs. |
| `DATA_GOV_API_KEY` | Live AGMARKNET Market Data | API key from [data.gov.in](https://data.gov.in) for resource `9ef84268-d588-465a-a308-a864a43d0070`. Falls back to clearly labelled `DEMO DATA` when unset. |
| `SESSION_SECRET` | Express API Sessions | Random 32+ character signing secret. Falls back to secure ephemeral 256-bit random bytes in local development. |
| `GEMINI_API_KEY` | Optional Local Dev AI Fallback | Used only during local development/prototyping if AWS Bedrock credentials are not attached. |

---

## Local Development & Testing

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template (optional for Demo Mode)
cp .env.example .env

# 3. Run unit tests (Crop Risk Engine, Market Selling Window, Bedrock Service, India LGD Location & AI Validation)
npx --yes tsx --test \
  src/features/crop-risk/riskEngine.test.ts \
  src/features/market-insights/sellingWindow.test.ts \
  src/services/bedrockService.test.ts \
  src/features/location/locationValidation.test.ts

# 4. Type-check and build
npm run lint
npm run build

# 5. Start full-stack development server (port 3000)
npm run dev
```

---

## AWS Production Deployment Guide

### 1. Enable Amazon Bedrock Model Access
1. Open the **Amazon Bedrock Console** in your chosen `AWS_REGION` (e.g., `ap-south-1` Mumbai).
2. Request/confirm access to your selected foundation model or cross-region inference profile.
3. Copy the **exact** Model ID or Inference Profile ID/ARN into `BEDROCK_MODEL_ID`. Do **not** assume an inference profile ID can be derived by prepending a region prefix to a model ID—verify the exact ID in the Bedrock console for your region.

### 2. IAM Least-Privilege Policy
`amplify/backend.ts` attaches a least-privilege IAM policy to the `farmfore-bedrock-advisor` Lambda role:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["bedrock:InvokeModel"],
      "Resource": [
        "arn:aws:bedrock:ap-south-1::foundation-model/<YOUR_EXACT_MODEL_ID>",
        "arn:aws:bedrock:ap-south-1:<ACCOUNT_ID>:inference-profile/<YOUR_EXACT_PROFILE_ID>"
      ]
    }
  ]
}
```
Narrow the wildcard ARNs in `amplify/backend.ts` to your exact model/profile ARN before production release.

### 3. Deploy AWS Amplify Gen 2 Backend & Hosting
```bash
# Install Amplify Gen 2 CLI packages in your AWS deployment environment
npm install -D @aws-amplify/backend @aws-amplify/backend-cli aws-cdk-lib constructs

# Test in an isolated personal cloud sandbox (optional)
npx ampx sandbox

# Or deploy via Amplify Hosting CI/CD using the included amplify.yml:
# 1. Connect this Git repository in AWS Amplify Hosting Console.
# 2. Add AWS_REGION, BEDROCK_MODEL_ID, DATA_GOV_API_KEY, and SESSION_SECRET under Environment Variables.
# 3. Amplify runs `npx ampx pipeline-deploy` and builds `dist/` automatically.
```

### 4. EventBridge Scheduler Verification
- `amplify/functions/weather-risk-scheduler/resource.ts` registers `schedule: 'every 6h'`, which Amplify provisions as an **Amazon EventBridge Scheduler** rule triggering `farmfore-weather-risk-scheduler` Lambda.
- Open **Amazon EventBridge -> Schedules** after deployment to confirm the schedule is enabled and check CloudWatch Logs for execution metrics.

### 5. External Market Price API (`DATA_GOV_API_KEY`)
1. Register at [https://data.gov.in](https://data.gov.in) and generate an API key for the **Current Daily Price of Various Commodities from Various Markets (Mandi)** dataset (`9ef84268-d588-465a-a308-a864a43d0070`).
2. Add `DATA_GOV_API_KEY` to your server/Amplify environment variables.
3. Without this key, FarmFore transparently displays `DEMO DATA` badges and never presents simulated prices as real mandi observations.
