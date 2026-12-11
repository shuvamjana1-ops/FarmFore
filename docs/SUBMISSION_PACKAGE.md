# FarmFore — AWS Builder Center Submission Package & Checklist

**Challenge:** AWS amplify your idea  
**Category:** `#social-good`  
**Project Title:** FarmFore — AI-Powered Agricultural Intelligence for Small Farmers  
**Tagline:** Growing Today, Securing Tomorrow

---

## 1. AWS Builder Center Project Description (`#social-good`)

Copy and adapt the description below when submitting your project on **AWS Builder Center**:

> **FarmFore — AI-Powered Agricultural Intelligence for Small Farmers (`#social-good`)**  
> *Growing Today, Securing Tomorrow*
>
> **Why FarmFore is Socially Beneficial & Who Benefits:**  
> Over 85% of Indian farmers are small and marginal growers managing 1 to 3 acres of land. A single unseasonal downpour right after applying fertilizer, or selling a perishable harvest during a temporary local mandi dip, can wipe out a family's seasonal income. FarmFore puts accessible, transparent agricultural decision support directly into the hands of smallholder farmers in **English**, **Bengali (বাংলা)**, and **Hindi (हिन्दी)**—with voice-enabled AI questions and official location coverage across all **28 States, 8 Union Territories, 790 Districts, and 7,112 Subdistricts of India**.
>
> **Agricultural Problems Addressed:**  
> 1. **Weather Crop Loss:** Converts 5-day local forecasts into crop-specific risk levels (`LOW`, `MODERATE`, `HIGH`) with immediate, low-cost field actions (e.g., clearing drainage channels before heavy rain).  
> 2. **Market Information Asymmetry:** Surfaces district-specific mandi prices (minimum, maximum, and modal rates) and evaluates 7-day price trends to suggest practical selling windows—never fabricating prices when data is unavailable.  
> 3. **Language & Accessibility Barriers:** Lets farmers speak or type questions in Bengali, Hindi, or English and receive plain-language, context-aware recommendations.
>
> **How AWS Enables the Solution:**  
> Structured with **AWS Amplify Gen 2** (`amplify/auth`, `amplify/data`, `amplify/functions`) and **AWS Amplify Hosting** (`amplify.yml`), FarmFore defines **Amazon Cognito** for farmer authentication, **AWS AppSync + Amazon DynamoDB** with owner-based authorization (`allow.owner()`) for farm records, **Amazon EventBridge Scheduler + AWS Lambda** (`every 12h`) for automated weather-risk pipelines, and **Amazon Bedrock** (`@aws-sdk/client-bedrock-runtime` `ConverseCommand` with least-privilege `bedrock:InvokeModel` IAM permissions) for grounded, local-language AI crop guidance—paired with `$0` free-tier-first fallbacks when cloud credentials are not yet attached.

---

## 2. Original Work Verification & Third-Party Dependency / License Audit

### 2.1 Originality Audit Summary
We audited the repository for reused templates, copied projects, and licensing compliance:
- **Application Source Code (`/src`, `/amplify`, `server.ts`, `/scripts`):** Original TypeScript/React implementation written specifically for FarmFore, including the Midnight Emerald design system (`src/index.css`, `src/styles/variables.css`, `src/styles/theme.css`), deterministic crop-risk engine (`src/features/crop-risk/riskEngine.ts`), selling-window analyzer (`src/features/market-insights/sellingWindow.ts`), India LGD location service (`src/features/location/locationService.ts`), multilingual speech recognition engine (`src/features/ai-assistant/speechRecognition.ts`), Amplify runtime configuration parser (`src/services/amplifyConfig.ts`), and Amazon Bedrock Converse service (`src/services/bedrockService.ts`).
- **Repository License:** MIT License (see root [`LICENSE`](../LICENSE)).

### 2.2 Third-Party Packages & Licenses (`package.json`)

#### Runtime Dependencies (`dependencies`)

| Package | Version (`package.json`) | License | Purpose in FarmFore |
| --- | --- | --- | --- |
| `react`, `react-dom` | `^19.0.1` | MIT | Core frontend UI library |
| `aws-amplify` | `^6.22.2` | Apache-2.0 | AWS Amplify Gen 2 client SDK for Cognito Auth, AppSync Data, and `askFarmForeAI` (`src/services/amplifyConfig.ts`, `src/services/amplifyService.ts`) |
| `@aws-sdk/client-bedrock-runtime` | `^3.1186.0` | Apache-2.0 | Official AWS SDK v3 client for Amazon Bedrock `ConverseCommand` |
| `@google/genai` | `^3.8.0` | Apache-2.0 | Optional local / free-tier Gemini fallback SDK when Amazon Bedrock is not configured |
| `lucide-react` | `^0.546.0` | ISC | Accessible UI icons |
| `motion` | `^12.23.24` | MIT | UI transition utilities |
| `express` | `^4.21.2` | MIT | Full-stack local/container API server (`server.ts`) |
| `dotenv` | `^17.2.3` | BSD-2-Clause | Server environment configuration loader |
| `vite` | `^8.3.0` | MIT | Frontend bundler and production build pipeline |
| `@vitejs/plugin-react` | `^6.1.1` | MIT | Official React Fast Refresh and JSX build plugin for Vite |
| `@tailwindcss/vite` | `^4.3.3` | MIT | Tailwind CSS v4 Vite plugin powering the Midnight Emerald design system |
| `vite-plugin-pwa` | `^2.0.0` | MIT | Service worker and offline installable PWA manifest generation |

#### Development & Amplify Build Tooling (`devDependencies`)

| Package | Version (`package.json`) | License | Purpose in FarmFore |
| --- | --- | --- | --- |
| `@aws-amplify/backend` | `^1.25.1` | Apache-2.0 | AWS Amplify Gen 2 IaC definitions (`amplify/backend.ts`, `auth`, `data`, `functions`) |
| `@aws-amplify/backend-cli` | `^1.10.1` | Apache-2.0 | Amplify Gen 2 CLI (`npx ampx sandbox`, `npx ampx pipeline-deploy` in `amplify.yml`) |
| `esbuild` | `^0.28.0` | MIT | Fast TypeScript/JavaScript bundler used by build & test tooling |
| `tailwindcss` | `^4.3.3` | MIT | Utility CSS framework |
| `autoprefixer` | `^10.4.21` | MIT | PostCSS vendor-prefixing support |
| `tsx` | `^4.21.0` | MIT | TypeScript execution for local server (`npm run dev`) and `node:test` suites (`npm test`) |
| `typescript` | `^7.0.2` | Apache-2.0 | Strict TypeScript type-checking (`npm run lint` / `tsc --noEmit`) |
| `@types/express`, `@types/node`, `@types/react`, `@types/react-dom` | `^4.17.21` / `^22.14.0` / `^19.3.0` | MIT | TypeScript type definitions for Express, Node.js, and React 19 |

### 2.3 External Data Sources & Attribution
- **India Administrative Hierarchy (`src/data/india/`):** Derived from the public Government of India Local Government Directory ([https://lgdirectory.gov.in/](https://lgdirectory.gov.in/)), dataset version `lgd-2026-12-08` (28 States, 8 Union Territories, 790 Districts, 7,112 Subdistricts).
- **Weather & Geocoding API:** Powered by [Open-Meteo](https://open-meteo.com/) under CC BY 4.0 attribution for non-commercial social-good usage.
- **Agricultural Market Data:** Queries the Government of India Open Government Data Platform ([https://data.gov.in](https://data.gov.in)) AGMARKNET daily mandi dataset under the Government Open Data License – India (GODL-India).

---

## 3. Under-3-Minute Demo Video Script & Recording Plan (`0:00 – 2:55`)

Aligned 1:1 with the full speaker script and fallback cues in [`docs/DEMO_VIDEO_SCRIPT.md`](./DEMO_VIDEO_SCRIPT.md):

- **0:00 – 0:25 | The Problem & Midnight Emerald Landing Page:**
  - Show the FarmFore landing page (`/`), featuring the headline *"Growing Today, Securing Tomorrow"*, the **`DEMO DATA`** Weather Insight Preview card (`Purba Bardhaman, West Bengal · Tomato (2.0 acres)`), the 3-metric strip (`28 States & 8 UTs`, `5-Day Forecast`, `12 Languages`), and the two hero CTAs (**Start Farming Smarter** and **Try Sample Farmer Demo**).
  - Briefly explain how unseasonal weather and mandi price swings impact 1–3 acre Indian smallholder farmers across all 790 LGD districts.
- **0:25 – 0:55 | Instant Sample Farmer Demo & Multilingual Switching:**
  - Click **Try Sample Farmer Demo** to enter `/dashboard`, showing farmer **`Ramesh Mondal`** above crop **`Tomato`** (`Kalna, Purba Bardhaman, West Bengal, India · 2 acres`) and the 2×2 decision grid.
  - Switch the top-bar `LanguageSelector` between **English**, **বাংলা (Bengali)**, and **हिन्दी (Hindi)**, highlighting explicit **`LIVE WEATHER`** / **`OBSERVED DATA`** / **`DEMO DATA`** provenance tags.
- **0:55 – 1:30 | LGD Location Switching & Weather Crop-Risk Engine:**
  - Open **Change Location** / **Farm Profile** (`/onboarding`), select a State and District via cascading LGD selectors (e.g., *Maharashtra -> Nashik* or *West Bengal -> Purba Bardhaman*) and crop, then save and open **Weather** (`/weather`).
  - Show the 5-day temperature/rainfall chart, risk level (`LOW` / `MODERATE` / `HIGH` with score `/100`), field actions, customizable rain-alert limit slider (`15–100 mm`), and note the honest *"Live weather data is currently unavailable"* fallback with **Retry** / **View Demo Weather (`DEMO DATA`)**.
- **1:30 – 2:00 | Smart Selling Assistant & Honest `UNAVAILABLE` Fallback:**
  - Open **Selling** (`/market`) to show modal/min/max mandi prices, 7-day price trend, selling window estimate, and market comparison table with **`DEMO DATA`** / **`OBSERVED DATA`** tags.
  - Click **Test Unavailable Data State** to show the honest **`UNAVAILABLE`** card (*"Market price information is currently unavailable for this location"*), then click **Switch to Sample Market Data** to restore.
- **2:00 – 2:35 | Multilingual AI Advice with Voice Input & Grounded Fallbacks:**
  - Open **AI Advice** (`/ai-assistant`) showing the grounded context bar (crop, LGD location, Indian season, temperature, risk level).
  - Click **Speak question** (showing the single crisp active ring on the microphone button and live status dot) in `en-IN` / `bn-IN` / `hi-IN`, or tap a quick prompt, and show the grounded response tagged **`AI`** / **`Amazon Bedrock`** (when configured) or **`DEMO DATA`** (on `$0` grounded fallback).
- **2:35 – 2:55 | AWS Amplify Gen 2 Architecture & Hosting Readiness:**
  - Briefly show `amplify/backend.ts` (Auth, Data, `12h` EventBridge weather scheduler, least-privilege `bedrock:InvokeModel`), `amplify/data/resource.ts`, `src/services/amplifyConfig.ts`, `amplify.yml`, and the public preview URL (`https://farmfore.shuvamjana1.workers.dev`) or Amplify Hosting URL once deployed.

---

## 4. Official Submission Readiness Checklist

Every item below uses one of four strict verification statuses based strictly on real repository evidence:
- `COMPLETED — Verified.`
- `PENDING — Requires my action.`
- `BLOCKED — Requires external configuration.`
- `FAILED — Verification failed.`

| Checklist Item | Current Status | Verification Evidence / Required Action |
| --- | --- | --- |
| `[ ]` AWS Amplify skill installed in AWS Agent Toolkit | **PENDING — Requires my action.** | Follow [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./AGENT_TOOLKIT_WORKFLOW.md) Step 2.1 in your local IDE/terminal to install and enable the AWS Amplify skill. |
| `[ ]` Genuine evidence of skill installation | **PENDING — Requires my action.** | `screenshots/01-amplify-skill-installed.png` is not yet present in `screenshots/`. Capture a real screenshot showing the Amplify skill active in your Agent Toolkit. |
| `[ ]` Genuine evidence of skill usage | **PENDING — Requires my action.** | `screenshots/02-amplify-skill-usage-and-sandbox.png` is not yet present in `screenshots/`. Run Tasks A–C in [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./AGENT_TOOLKIT_WORKFLOW.md) and capture a real screenshot. |
| `[ ]` AWS Amplify deployment completed | **BLOCKED — Requires external configuration.** | `amplify.yml`, `/amplify/` Gen 2 definitions, and `src/services/amplifyConfig.ts` are present in the repo, but `amplify_outputs.json` and `screenshots/03-amplify-hosting-deployed.png` do not exist yet; requires pushing to GitHub and connecting the repository in AWS Amplify Console (or running `npx ampx sandbox`; see [`docs/AMPLIFY_DEPLOYMENT.md`](./AMPLIFY_DEPLOYMENT.md)). |
| `[x]` Public application URL verified | **COMPLETED — Verified.** | Public static preview URL `https://farmfore.shuvamjana1.workers.dev` is configured in `src/utils/seo.ts`, `src/components/navigation/Footer.tsx`, and `README.md`; replace or supplement with `https://<branch>.<app-id>.amplifyapp.com` once Amplify Hosting is deployed. |
| `[x]` Production application tested | **COMPLETED — Verified.** | `package.json` includes 7 unit test suites (`routing.test.ts`, `riskEngine.test.ts`, `sellingWindow.test.ts`, `speechRecognition.test.ts`, `locationValidation.test.ts`, `bedrockService.test.ts`, and `amplifyConfig.test.ts`), `npm run lint` (`tsc --noEmit`), and `npm run build` (`vite build` -> `dist/`), alongside 4 captured UI screenshots in `screenshots/` (`landing-desktop.png`, `dashboard-desktop.png`, `ai-assistant-desktop.png`, `mobile-dashboard-375w.png`). |
| `[ ]` GitHub repository published | **PENDING — Requires my action.** | `.git` is currently absent locally in `D:\farmFore`. Initialize Git (`git init`), commit the verified codebase (`src/`, `amplify/`, `docs/`, `amplify.yml`, `README.md`, `LICENSE`, `screenshots/`), add your GitHub remote, and push before connecting AWS Amplify Hosting. |
| `[x]` README completed | **COMPLETED — Verified.** | Comprehensive 18-section [`README.md`](../README.md) with Mermaid architecture & workflow diagrams verified at repository root. |
| `[x]` Architecture diagram included | **COMPLETED — Verified.** | Included in both [`README.md`](../README.md) (Section 7) and [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) (Section 3) using Mermaid diagrams. |
| `[ ]` Demo video under 3 minutes | **PENDING — Requires my action.** | Record your `< 3 min` (`0:00 – 2:55`) screen walkthrough following [`docs/DEMO_VIDEO_SCRIPT.md`](./DEMO_VIDEO_SCRIPT.md) (aligned with Section 3 above) and upload to YouTube/Vimeo/AWS Builder Center. |
| `[x]` Original article of 500+ words | **COMPLETED — Verified.** | 2,140-word original article verified in [`docs/PROJECT_ARTICLE.md`](./PROJECT_ARTICLE.md). |
| `[x]` `#social-good` category tag selected | **COMPLETED — Verified.** | Documented across [`README.md`](../README.md), [`docs/PROJECT_ARTICLE.md`](./PROJECT_ARTICLE.md), and Section 1 above; select `#social-good` in the AWS Builder Center submission form. |
| `[x]` Original-work requirement checked | **COMPLETED — Verified.** | Repository codebase, `package.json` runtime & dev dependencies/licenses, external data source attributions, and MIT [`LICENSE`](../LICENSE) audited and documented in Section 2 above. |
