# FarmFore — Cloud Running Cost Estimation & Optimization Guide

**Project:** FarmFore — AI-Powered Agricultural Intelligence for Small Farmers  
**Target Region:** `ap-south-1` (Asia Pacific — Mumbai)

> **Important Disclaimer:**  
> The figures below are **engineering cost estimates** calculated from official AWS published pricing for `ap-south-1` (Mumbai) and standard usage assumptions. Actual AWS billing varies based on real user traffic, build frequency, and whether your AWS account is within its 12-month AWS Free Tier window.

---

## 0. Default Free-Tier Blueprint ($0.00/month within AWS Free Tier)

FarmFore is pre-configured to run strictly on **free plans and AWS Free Tier / Always Free services** out of the box—with zero mandatory paid API keys or credit-card-only AI models:

| Layer | Free Service / Plan Used | Built-in Free-Tier Guardrail in FarmFore |
| --- | --- | --- |
| **Frontend Hosting** | **AWS Amplify Hosting Free Tier** (1,000 build min/mo, 5 GB storage, 15 GB transfer/mo for 12 months) or **Cloudflare Workers Static Assets Free Plan** (100,000 req/day) | Lightweight Vite PWA with Service Worker asset caching cuts repeat bandwidth by >75%. |
| **Authentication** | **AWS Amplify Auth (Amazon Cognito Lite)** — **Always Free up to 10,000 MAUs** | Email/password sign-in only (no paid Cognito Plus/SMS MFA add-ons). |
| **Database & API** | **AWS Amplify Data (AppSync + DynamoDB)** — 250k AppSync queries/mo (12-mo Free Tier) + **DynamoDB Always Free** (25 GB storage, 25 WCU/RCU) | Bounded query limits (`limit: 5–30`) and **3-hour weather write throttling** per farm in `amplifyService.ts`. |
| **Serverless Compute** | **AWS Lambda Always Free** (1,000,000 req/mo + 400,000 GB-s/mo) & **EventBridge Always Free** (14M invocations/mo) | `weather-risk-scheduler` runs at **128 MB RAM every 12h** (60 runs/mo); `bedrock-advisor` runs at **256 MB RAM**. |
| **AI Farming Assistant** | **$0 Grounded Agronomic Advisor** inside AWS Lambda Always Free + optional **Google AI Studio Gemini Free Tier** (`gemini-3.1-flash-lite`) | `AI_FREE_TIER_ONLY=true` by default prevents unintentional paid Amazon Bedrock token billing; Bedrock is only invoked if explicitly opted in with AWS credits. |
| **Voice Input (BN / HI / EN)** | **Browser Web Speech API** (`bn-IN`, `hi-IN`, `en-IN`) — **$0.00** | Runs natively on the farmer's device with zero cloud transcription fees. |
| **Weather & Geocoding** | **Open-Meteo Public API** — **Free** for non-commercial social-good apps (no API key required) | 15-minute coordinate-rounded TTL cache + client offline snapshot cache. |
| **India Locations & Mandi Data** | **Bundled Government of India LGD Registry** ($0) + **data.gov.in AGMARKNET** (Free public API key) | 28 States, 8 UTs, 790 Districts bundled directly in app; 0 paid geolocation APIs. |

---

## 1. Service-by-Service AWS Pricing & Free Tier Breakdown

| Service | Pricing Model (`ap-south-1` Reference) | AWS Free Tier Allowance | What Drives Cost in FarmFore |
| --- | --- | --- | --- |
| **AWS Amplify Hosting** | Build: $0.01/build min<br>Storage: $0.023/GB-month<br>Transfer: $0.15/GB served | **12-Month Free Tier:**<br>1,000 build mins/mo<br>5 GB storage/mo<br>15 GB data served/mo | CI/CD deployments from GitHub and serving the ~600 KB gzipped PWA bundle (`dist/`). |
| **AWS Amplify Auth (Amazon Cognito)** | Lite tier: Free up to 10,000 MAUs, then ~$0.0055/MAU | **Always Free Tier:**<br>First 10,000 Monthly Active Users (MAUs) | Farmer email/password registration, sign-in, and JWT token refresh. |
| **AWS Amplify Data (AppSync + DynamoDB)** | AppSync: $4.00 per 1M queries/mutations<br>DynamoDB On-Demand: $1.425 per 1M writes, $0.285 per 1M reads | **12-Month Free Tier (AppSync):** 250,000 queries/mo<br>**Always Free (DynamoDB):** 25 GB storage + 25 WCU/RCU (Provisioned) | Reading/writing `Farmer`, `Farm`, `WeatherRecord`, `MarketPrice`, `AIRecommendation`, and `Notification` records. |
| **AWS Lambda** | $0.20 per 1M requests + $0.0000166667 per GB-second | **Always Free Tier:**<br>1,000,000 requests/mo + 400,000 GB-seconds/mo | `farmfore-weather-risk-scheduler` (runs every 6 hours) and `farmfore-bedrock-advisor` (runs per AI question). |
| **Amazon EventBridge Scheduler** | $1.00 per 1M scheduled invocations | **Always Free Tier:**<br>14,000,000 invocations/mo | Triggering `farmfore-weather-risk-scheduler` 4 times per day (~120 invocations/month). |
| **Amazon Bedrock** | Pay-per-token (1,000 input tokens + 1,000 output tokens); varies by model (~$0.0008–$0.003/1K input, ~$0.0032–$0.015/1K output) | **No Permanent Free Tier** (billed from first token unless using AWS Activate / promotional credits) | Generating localized Bengali, Hindi, and English crop advice via `ConverseCommand`. |
| **Open-Meteo Weather & Geocoding API** | Free for non-commercial / open-source social-good use (up to 10,000 daily calls); commercial plans start at €29/mo | Free non-commercial tier | Fetching 5-day district/village forecasts and geocoding LGD locations. |
| **AGMARKNET (`data.gov.in`)** | Public Government of India Open Data API | Free with registered `DATA_GOV_API_KEY` | Fetching daily mandi arrival and modal price records. |

---

## 2. Usage Assumptions per Active Farmer

To model realistic monthly costs, we assume an active smallholder farmer uses FarmFore as follows:
- **Dashboard Visits:** 15 sessions/month (cached PWA assets after first load: ~1.5 MB transfer/farmer/month).
- **Weather & Market Queries:** 30 reads/month (served via 15-minute server TTL cache + local snapshot cache).
- **Scheduled Weather Background Checks:** 4 runs/day (120 runs/month across active farms).
- **AI Assistant Questions (Amazon Bedrock):** 10 questions/farmer/month.
  - Average Input Prompt (system prompt + farm location/weather/market context + up to 6 turns history): **~900 input tokens**.
  - Average Output Response (capped at `maxTokens: 450` in `src/services/bedrockService.ts`): **~250 output tokens**.
  - Total tokens per farmer per month: **~9,000 input tokens + ~2,500 output tokens**.

---

## 3. Monthly Cost Scenarios (USD & INR Estimates at $1 ≈ ₹84)

### Scenario A — Hackathon Prototype & Community Pilot (100 Active Farmers)
- **Traffic:** 1,000 AI questions/mo (~0.9M input tokens, ~0.25M output tokens), ~15,000 API/GraphQL requests/mo, ~0.5 GB data transfer.
- **Within 12-Month AWS Free Tier:**
  - Amplify Hosting, Cognito Auth, AppSync, DynamoDB, Lambda, EventBridge: **$0.00**
  - Amazon Bedrock (using a cost-efficient model such as Amazon Nova Micro / Lite or Claude 3 Haiku at ~$0.0008/1K input & ~$0.0032/1K output): **~$1.52 / month (~₹128 / month)**
- **After 12-Month Free Tier Expires:**
  - Amplify Hosting + AppSync + DynamoDB On-Demand + Bedrock: **~$2.15 / month (~₹180 / month)**

### Scenario B — Block / District FPO Deployment (1,000 Active Farmers)
- **Traffic:** 10,000 AI questions/mo (~9M input tokens, ~2.5M output tokens), ~150,000 API/GraphQL requests/mo, ~2.5 GB data transfer.
- **Estimated Monthly Cost:**
  - Amplify Hosting: **$0.00 – $0.50**
  - Cognito Auth (1,000 MAUs < 10,000 free tier): **$0.00**
  - AppSync + DynamoDB + Lambda: **~$0.85**
  - Amazon Bedrock (10,000 invocations): **~$15.20**
  - **Total Estimated Cost:** **~$16.55 / month (~₹1,390 / month)** — roughly **₹1.39 per farmer per month**.

### Scenario C — State-Level Scale (10,000 Active Farmers)
- **Traffic:** 100,000 AI questions/mo (~90M input tokens, ~25M output tokens), ~1.5M GraphQL requests/mo, ~20 GB data transfer.
- **Estimated Monthly Cost:**
  - Amplify Hosting (5 GB over 15 GB free transfer): **~$1.00**
  - Cognito Auth (10,000 MAUs): **$0.00**
  - AppSync + DynamoDB + Lambda: **~$8.50**
  - Amazon Bedrock (100,000 invocations): **~$152.00**
  - Open-Meteo Commercial API Subscription (if exceeding 10,000 requests/day): **~$32.00 (€29)**
  - **Total Estimated Cost:** **~$193.50 / month (~₹16,250 / month)**.

---

## 4. Factors That Can Increase Costs

1. **Choice of Amazon Bedrock Foundation Model:** Selecting a large frontier model instead of a compact instruction-tuned model (such as Amazon Nova Lite/Micro or Claude 3 Haiku) can increase per-token costs by 10x–15x.
2. **Uncached Weather or Market Polling:** Fetching Open-Meteo per farmer instead of aggregating by LGD District (`districtCode`) would multiply Lambda execution time and external API calls.
3. **Unbounded AI Chat Context:** Sending full lifetime chat transcripts on every turn increases input token billing linearly with conversation length.

---

## 5. Cost Optimization Controls Already Built into FarmFore

1. **Strict Token & History Caps (`src/services/bedrockService.ts`):**
   - `maxTokens` is capped at `450` tokens per response.
   - User questions are truncated at `600` characters.
   - Conversation history sent to Bedrock is bounded to the **last 6 turns** (`.slice(-6)`).
2. **Server-Side TTL Caching (`src/services/ttlCache.ts`):**
   - Weather forecasts are cached for **15 minutes** by rounded coordinates (`lat.toFixed(2), lon.toFixed(2)`), so farmers in the same block/district share cached weather lookups.
   - Market price lookups are cached for **30 minutes** by `(state, district, crop)`.
3. **Sliding-Window Rate Limiting (`src/services/rateLimiter.ts`):**
   - `/api/assistant/ask` is limited to **15 requests per minute per IP**, protecting the Amazon Bedrock budget from automated abuse or accidental click-loops.
4. **PWA & Offline Snapshot Caching (`src/services/offlineCache.ts` & `vite-plugin-pwa`):**
   - Static assets, LGD state/district registries, and the last weather/market snapshot are cached on the farmer's phone, cutting repeat bandwidth usage on Amplify Hosting by over 75%.
