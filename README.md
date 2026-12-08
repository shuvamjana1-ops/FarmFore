# FarmFore — AI-Powered Agricultural Intelligence for Small Farmers

> **Growing Today, Securing Tomorrow.**  
> **Hackathon Track:** AWS amplify your idea · **Category:** `#social-good`  
> **Live Public Preview URL:** [https://farmfore.shuvamjana1.workers.dev](https://farmfore.shuvamjana1.workers.dev)

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Solution Overview](#3-solution-overview)
4. [Main Features](#4-main-features)
5. [Technology Stack](#5-technology-stack)
6. [AWS Architecture](#6-aws-architecture)
7. [Architecture Diagram](#7-architecture-diagram)
8. [Application Workflow](#8-application-workflow)
9. [Installation Instructions](#9-installation-instructions)
10. [Environment Configuration](#10-environment-configuration)
11. [Local Development Instructions](#11-local-development-instructions)
12. [AWS Deployment Instructions](#12-aws-deployment-instructions)
13. [Screenshots](#13-screenshots)
14. [Security Considerations](#14-security-considerations)
15. [Limitations](#15-limitations)
16. [Future Improvements](#16-future-improvements)
17. [Cost Considerations](#17-cost-considerations)
18. [Contribution Guidelines](#18-contribution-guidelines)

---

## 1. Project Introduction

**FarmFore** (*Moving Farming Forward*) is a mobile-first, installable Progressive Web Application (PWA) built to help India's smallholder farmers—especially those cultivating **1 to 3 acres**—protect their crops from unpredictable weather, understand local mandi (market) price movements, and receive practical agricultural advice in their own language.

Designed with the high-contrast **Midnight Emerald** design system (`#071D16` to `#D6F7E8`) for outdoor legibility on budget Android smartphones, FarmFore covers **all 28 States, 8 Union Territories, 790 Districts, and 7,112 Subdistricts of India** via the official Government of India Local Government Directory (LGD).

---

## 2. Problem Statement

Small and marginal farmers account for over 85% of India's agricultural households, yet they face five critical daily challenges:

1. **Unpredictable Weather Damages Crops:** Unseasonal rainstorms, heatwaves, or high humidity can ruin fertilizer applications, trigger fungal blight, or waterlog standing vegetables when farmers lack crop-specific alerts.
2. **Limited Access to Reliable Local Market Data:** National averages or prices from distant states are irrelevant to a small grower who can only transport produce to mandis within their own or neighboring districts.
3. **Difficulty Identifying Suitable Selling Opportunities:** Without visibility into 7-day price trends and modal price ranges, farmers often sell perishable harvests during temporary price dips.
4. **Overly Technical Agricultural Advisories:** Traditional extension bulletins are dense and difficult to translate into immediate, low-cost morning field actions.
5. **Language and Literacy Barriers:** English-only interfaces and text-heavy forms exclude millions of farmers who prefer communicating by text or voice in **Bengali (বাংলা)**, **Hindi (हिन्दी)**, or regional Indian languages.

---

## 3. Solution Overview

A farmer enters their **State**, **District**, optional **Subdistrict/Village/PIN**, **Primary Crop**, **Land Size**, and **Preferred Language**. FarmFore immediately provides:

- **Location-Based Weather Intelligence:** Resolves verified coordinates bounded within the selected Indian state and fetches a 5-day forecast (temperature, rainfall mm, rain probability %, humidity %, and wind speed km/h).
- **Deterministic Crop-Specific Risk Alerts:** Evaluates the 5-day forecast against crop-specific thresholds (`Rice`, `Tomato`, `Potato`, `Onion`, `Wheat`, `Maize`, `Mustard`, `Vegetables`) to classify risk as `LOW`, `MODERATE`, or `HIGH` with clear field actions.
- **Location-Strict Market Intelligence & Selling Windows:** Queries verified mandi price observations for the selected district/state, displays minimum, maximum, and modal prices, and explains 7-day price trends without ever inventing prices.
- **Multilingual AI Farming Assistant with Voice Input:** Powered by **Amazon Bedrock** (`ConverseCommand`) and native Web Speech API voice recognition (`bn-IN`, `hi-IN`, `en-IN`), delivering concise, affordable advice grounded in the farmer's live context.

---

## 4. Main Features

- **All-India LGD Administrative Location Selector:** 28 States, 8 Union Territories, 790 Districts, and 7,112 lazy-loaded Subdistricts with common alias search (e.g., *East Midnapore -> Purba Medinipur*, *Bangalore -> Bengaluru Urban*).
- **Transparent Data Provenance Badges:** Every weather, market, and AI panel explicitly displays `LIVE API`, `DEMO DATA`, or `UNAVAILABLE`—never presenting simulated data as live observations.
- **Multilingual Interface & Speech-to-Text:** Full UI localization in **English**, **বাংলা (Bengali)**, and **हिन्दी (Hindi)**, AI prompt support across **12 Indian languages**, and microphone voice input with an animated emerald recording glow.
- **Offline Snapshot Caching & Installable PWA:** Caches the latest weather, risk, and market snapshot in `localStorage` with visible "last updated" timestamps (`src/services/offlineCache.ts`).
- **Instant Sample Farmer Demo Mode:** One-click Demo Mode works seamlessly on both full-stack servers and static edge hosts.

---

## 5. Technology Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4 (Midnight Emerald theme), Lucide React, Vite 8, `vite-plugin-pwa` |
| **AWS Cloud & Backend (`amplify/`)** | AWS Amplify Gen 2 (`@aws-amplify/backend`), AWS Amplify Hosting (`amplify.yml`), AWS Amplify Auth (Amazon Cognito), AWS Amplify Data (AWS AppSync + Amazon DynamoDB), AWS Lambda, Amazon EventBridge Scheduler (`every 6h`) |
| **Generative AI** | Amazon Bedrock Runtime (`@aws-sdk/client-bedrock-runtime` `ConverseCommand` with least-privilege IAM `bedrock:InvokeModel`) |
| **Full-Stack Server (`server.ts`)** | Node.js, Express 4, server-side environment validator (`envConfig.ts`), sliding-window rate limiter (`rateLimiter.ts`), TTL response cache (`ttlCache.ts`) |
| **External Data Sources** | Government of India LGD Registry (`src/data/india/`), Open-Meteo Weather & Geocoding API, Government of India AGMARKNET (`data.gov.in`) |
| **Quality Assurance** | Node.js native test runner (`tsx --test` across 6 unit test suites), TypeScript strict compiler (`tsc --noEmit`), Playwright browser automation |

---

## 6. AWS Architecture

FarmFore implements a production-ready **AWS Amplify Gen 2** architecture in `/amplify/` paired with an Express full-stack server (`server.ts`) and resilient client fallback (`src/services/apiClient.ts`):

1. **AWS Amplify Hosting (`amplify.yml`):** Connects directly to GitHub, executes `npx ampx pipeline-deploy` for backend synthesis and `npm run build` (`dist/`) for the frontend, and serves the PWA over global CloudFront HTTPS.
2. **AWS Amplify Auth (`amplify/auth/resource.ts`):** Configures Amazon Cognito User Pools with email/password authentication and mutable `preferredUsername` and `locale` attributes.
3. **AWS Amplify Data (`amplify/data/resource.ts`):** Provisions AWS AppSync GraphQL and Amazon DynamoDB tables for `Farmer`, `Farm`, `WeatherRecord`, `MarketPrice`, `AIRecommendation`, and `Notification` with strict owner-level authorization (`allow.owner()`).
4. **AWS Lambda + Amazon EventBridge Scheduler (`amplify/functions/weather-risk-scheduler/`):** Invoked automatically every 6 hours (`schedule: 'every 6h'`) to retrieve 5-day Open-Meteo forecasts for registered farms and run `calculateCropRisk()`.
5. **Amazon Bedrock Advisor Lambda (`amplify/functions/bedrock-advisor/` & `src/services/bedrockService.ts`):** Backing the authenticated `askFarmForeAI` GraphQL query and `/api/assistant/ask` endpoint with a least-privilege IAM policy (`bedrock:InvokeModel` in `amplify/backend.ts`).

For the complete implementation verification matrix, see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## 7. Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Farmer Device (Mobile PWA / Browser)"]
        UI["React 19 + Tailwind CSS (Midnight Emerald UI)"]
        I18N["Multilingual UI (English, Bengali, Hindi) + Voice Input"]
        LGD["Bundled India LGD Registry (28 States, 8 UTs, 790 Districts)"]
        CACHE["Offline Snapshot Cache (localStorage)"]
    end

    subgraph AWS["AWS Cloud (AWS Amplify Gen 2)"]
        HOST["AWS Amplify Hosting (HTTPS + Global CDN)"]
        AUTH["AWS Amplify Auth (Amazon Cognito)"]
        APPSYNC["AWS Amplify Data (AWS AppSync GraphQL)"]
        DDB[("Amazon DynamoDB (6 Owner-Scoped Models)")]
        EB["Amazon EventBridge Scheduler (every 6h)"]
        LAMBDA_W["AWS Lambda: farmfore-weather-risk-scheduler"]
        LAMBDA_AI["AWS Lambda: farmfore-bedrock-advisor"]
        BEDROCK["Amazon Bedrock Runtime (ConverseCommand)"]
    end

    subgraph External["Verified External Data Sources"]
        OPENMETEO["Open-Meteo Weather & Geocoding API"]
        AGMARKNET["Government of India AGMARKNET (data.gov.in)"]
    end

    UI --> HOST
    UI --> AUTH
    UI --> APPSYNC
    APPSYNC --> DDB
    APPSYNC -->|"askFarmForeAI"| LAMBDA_AI
    LAMBDA_AI -->|"bedrock:InvokeModel"| BEDROCK
    EB -->|"Every 6 hours"| LAMBDA_W
    LAMBDA_W --> OPENMETEO
    LAMBDA_W --> DDB
    UI --> AGMARKNET
```

---

## 8. Application Workflow

```mermaid
sequenceDiagram
    actor Farmer as Smallholder Farmer
    participant UI as FarmFore PWA (React 19)
    participant LGD as India LGD & Geocoder
    participant Weather as Open-Meteo + Crop Risk Engine
    participant Market as AGMARKNET + Selling Window Engine
    participant AI as Amazon Bedrock (ConverseCommand)

    Farmer->>UI: 1. Select Language (EN / BN / HI), State, District & Crop
    UI->>LGD: 2. Validate LGD codes & resolve state-bounded coordinates
    LGD-->>UI: Verified (latitude, longitude, locationSource)
    UI->>Weather: 3. Fetch 5-day forecast & evaluate crop-specific thresholds
    Weather-->>UI: Risk classification (LOW / MODERATE / HIGH) + field actions
    UI->>Market: 4. Query district/state mandi prices & 7-day trend
    Market-->>UI: Modal/Min/Max prices + selling window guidance (or UNAVAILABLE)
    Farmer->>UI: 5. Ask farming question via Voice (bn-IN/hi-IN/en-IN) or Text
    UI->>AI: 6. Send question grounded with live location, weather & market context
    AI-->>Farmer: Concise, practical advice in preferred Indian language
```

---

## 9. Installation Instructions

### Prerequisites
- **Node.js:** v20.x or v22.x
- **npm:** v10+

```bash
# 1. Clone the repository
git clone <YOUR_GITHUB_REPO_URL>
cd FarmFore

# 2. Install dependencies
npm install
```

---

## 10. Environment Configuration

Copy `.env.example` to `.env` for local full-stack development:

```bash
cp .env.example .env
```

| Environment Variable | Scope | Description |
| --- | --- | --- |
| `AWS_REGION` | Server / Lambda only | AWS region where Amazon Bedrock model access is enabled (e.g., `ap-south-1`). |
| `BEDROCK_MODEL_ID` | Server / Lambda only | Exact foundation model ID or inference profile ID/ARN enabled in `AWS_REGION`. Never guessed or mutated. |
| `DATA_GOV_API_KEY` | Server / Lambda only | API key from [data.gov.in](https://data.gov.in) for live AGMARKNET mandi prices (`9ef84268-d588-465a-a308-a864a43d0070`). Falls back to labelled `DEMO DATA` when unset. |
| `SESSION_SECRET` | Server only | 32+ character random string for signing session tokens (auto-generates ephemeral random bytes in local dev if omitted). |
| `APP_URL` | Server / Build | Public canonical deployment URL (currently `https://farmfore.shuvamjana1.workers.dev`). |

> **Security Rule:** Never prefix server secrets (`BEDROCK_MODEL_ID`, `DATA_GOV_API_KEY`, `SESSION_SECRET`, AWS keys) with `VITE_`.

---

## 11. Local Development Instructions

```bash
# Run all 6 automated unit test suites (Risk Engine, Selling Window, Bedrock Service, India LGD Validation, Speech Recognition, Routing)
npm test

# Run TypeScript strict type-checking
npm run lint

# Build production bundle into dist/
npm run build

# Start full-stack development server on http://localhost:3000
npm run dev
```

---

## 12. AWS Deployment Instructions

FarmFore includes a production `amplify.yml` build configuration and `/amplify/` Gen 2 backend definitions.

1. **Review the Complete Deployment Guide:** Follow [`docs/AMPLIFY_DEPLOYMENT.md`](./docs/AMPLIFY_DEPLOYMENT.md) for step-by-step instructions.
2. **Connect Repository in AWS Amplify Console:** Select your GitHub repository and branch (`main`).
3. **Configure Environment Variables:** Add `AWS_REGION`, `BEDROCK_MODEL_ID`, `DATA_GOV_API_KEY`, and `SESSION_SECRET` in Amplify Console -> Environment variables.
4. **Configure SPA Rewrite Rule:** In Amplify Console -> **Rewrites and redirects**, add a `200 (Rewrite)` rule mapping non-asset paths to `/index.html`.
5. **AWS Agent Toolkit Workflow:** Follow [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./docs/AGENT_TOOLKIT_WORKFLOW.md) to document and capture evidence of using the AWS Amplify skill in AWS Agent Toolkit.

---

## 13. Screenshots

Verified screenshots of the running Midnight Emerald application across desktop and mobile viewports are located in [`/screenshots/`](./screenshots/):

- **Landing Page (`1440px` Desktop):** [`screenshots/landing-desktop.png`](./screenshots/landing-desktop.png)
- **Farmer Dashboard (`1440px` Desktop):** [`screenshots/dashboard-desktop.png`](./screenshots/dashboard-desktop.png)
- **Multilingual AI Farming Assistant (`1440px` Desktop):** [`screenshots/ai-assistant-desktop.png`](./screenshots/ai-assistant-desktop.png)
- **Responsive Mobile Dashboard (`375px` Smartphone):** [`screenshots/mobile-dashboard-375w.png`](./screenshots/mobile-dashboard-375w.png)

---

## 14. Security Considerations

- **No Client-Side Secrets:** Zero API keys or AWS credentials exist in frontend code or Git history (`.gitignore` excludes `.env*` and `amplify_outputs.json`).
- **Owner-Scoped Data Access:** All personal farm models in `amplify/data/resource.ts` enforce `allow.owner()` via Amazon Cognito user pools.
- **Least-Privilege Bedrock IAM Role:** `amplify/backend.ts` restricts the `farmfore-bedrock-advisor` Lambda execution role strictly to `bedrock:InvokeModel`.
- **Rate Limiting & Input Validation:** Authentication and AI endpoints enforce sliding-window IP rate limits (`src/services/rateLimiter.ts`), 600-character question caps, and strict LGD state/district validation.

---

## 15. Limitations

- **UI Localization Scope:** Full UI translations are currently implemented for **English**, **Bengali**, and **Hindi**, while the AI assistant supports prompts in 12 Indian languages.
- **External Mandi Data Availability:** Live market prices depend on daily arrival reporting in AGMARKNET (`data.gov.in`). When a district mandi has no recent reported arrivals or when `DATA_GOV_API_KEY` is unconfigured, FarmFore explicitly displays `DEMO DATA` or *"Market price information is currently unavailable for this location."*
- **Browser Voice Recognition:** Microphone speech-to-text uses the browser's Web Speech API (`SpeechRecognition`), which has best support on Chromium browsers (Android Chrome, Desktop Chrome/Edge).

---

## 16. Future Improvements

1. **Amazon Polly Text-to-Speech (TTS):** Spoken audio playback of crop-risk alerts and AI advice in Bengali and Hindi.
2. **Amazon SNS / WhatsApp Weather Alerts:** Push `HIGH` risk weather alerts via SMS/WhatsApp for farmers on 2G connections.
3. **District-Batched Weather Polling:** Deduplicate scheduled Open-Meteo queries across farms sharing the same LGD subdistrict.
4. **Soil Health Card Integration:** Incorporate pH and NPK readings from government Soil Health Cards into nutrient recommendations.

---

## 17. Cost Considerations

FarmFore is architected to maximize AWS Free Tier usage while bounding variable AI token costs:
- **100 Active Farmers (Prototype / Pilot):** **~$1.52/month (~₹128/month)** within the 12-month AWS Free Tier (driven by ~1,000 Amazon Bedrock invocations; Amplify Hosting, Cognito Auth under 10,000 MAUs, Lambda, and EventBridge remain within Free Tier).
- **1,000 Active Farmers (FPO / Block Scale):** **~$16.55/month (~₹1,390/month)** (~₹1.39 per farmer/month).
- See [`docs/COST_ESTIMATION.md`](./docs/COST_ESTIMATION.md) for the complete service-by-service pricing analysis.

---

## 18. Contribution Guidelines

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Ensure all new domain logic includes unit tests and passes `npm test` and `npm run lint`.
3. Preserve the **Midnight Emerald** color system (`#071D16`, `#0E3B2E`, `#174D38`, `#2E7D5B`, `#5EBE97`, `#D6F7E8`) and responsive unit rules (`rem`, `%`, `em`, `vw`).
4. Never commit API keys, `.env` files, or fabricated agricultural data.
5. Open a Pull Request describing your changes and verification steps.

---

## Additional Project Documentation (`/docs/`)

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — System design, implementation status matrix & Mermaid diagrams
- [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./docs/AGENT_TOOLKIT_WORKFLOW.md) — AWS Agent Toolkit Amplify skill procedure & evidence guide
- [`docs/AMPLIFY_DEPLOYMENT.md`](./docs/AMPLIFY_DEPLOYMENT.md) — Step-by-step AWS Amplify Hosting deployment & SPA routing guide
- [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md) — REST & AppSync GraphQL API reference
- [`docs/COST_ESTIMATION.md`](./docs/COST_ESTIMATION.md) — Monthly AWS running cost scenarios & optimization controls
- [`docs/PROJECT_ARTICLE.md`](./docs/PROJECT_ARTICLE.md) — 1,600+ word original article for AWS Builder Center
- [`docs/SUBMISSION_PACKAGE.md`](./docs/SUBMISSION_PACKAGE.md) — `#social-good` description, license audit & final submission checklist
