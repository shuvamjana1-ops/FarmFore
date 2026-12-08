# FarmFore — AWS Builder Center Submission Package & Checklist

**Challenge:** AWS amplify your idea  
**Category:** `#social-good`  
**Project Title:** FarmFore — AI-Powered Agricultural Intelligence for Small Farmers  
**Tagline:** Growing Today, Securing Tomorrow.

---

## 1. AWS Builder Center Project Description (`#social-good`)

Copy and adapt the description below when submitting your project on **AWS Builder Center**:

> **FarmFore — AI-Powered Agricultural Intelligence for Small Farmers (`#social-good`)**  
> *Growing Today, Securing Tomorrow.*
>
> **Why FarmFore is Socially Beneficial & Who Benefits:**  
> Over 85% of Indian farmers are small and marginal growers managing 1 to 3 acres of land. A single unseasonal downpour right after applying fertilizer, or selling a perishable harvest during a temporary local mandi dip, can wipe out a family's seasonal income. FarmFore puts accessible, transparent agricultural decision support directly into the hands of smallholder farmers in **English**, **Bengali (বাংলা)**, and **Hindi (हिन्दी)**—with voice-enabled AI questions and official location coverage across all **28 States, 8 Union Territories, and 790 Districts of India**.
>
> **Agricultural Problems Addressed:**  
> 1. **Weather Crop Loss:** Converts 5-day local forecasts into crop-specific risk levels (`LOW`, `MODERATE`, `HIGH`) with immediate, low-cost field actions (e.g., clearing drainage channels before heavy rain).  
> 2. **Market Information Asymmetry:** Surfaces district-specific mandi prices (minimum, maximum, and modal rates) and evaluates 7-day price trends to suggest practical selling windows—never fabricating prices when data is unavailable.  
> 3. **Language & Accessibility Barriers:** Lets farmers speak or type questions in Bengali, Hindi, or English and receive plain-language, context-aware recommendations.
>
> **How AWS Enables the Solution:**  
> Built with **AWS Amplify Gen 2** (`amplify/auth`, `amplify/data`, `amplify/functions`) and **AWS Amplify Hosting** (`amplify.yml`), FarmFore uses **Amazon Cognito** for farmer authentication, **AWS AppSync + Amazon DynamoDB** with owner-based authorization (`allow.owner()`) for farm records, **Amazon EventBridge Scheduler + AWS Lambda** (`every 6h`) for automated weather-risk pipelines, and **Amazon Bedrock** (`@aws-sdk/client-bedrock-runtime` `ConverseCommand`) for grounded, local-language AI crop guidance.

---

## 2. Original Work Verification & Third-Party Dependency / License Audit

### 2.1 Originality Audit Summary
We audited the entire repository for reused templates, copied projects, and licensing compliance:
- **Application Source Code (`/src`, `/amplify`, `server.ts`, `/scripts`):** Original TypeScript/React implementation written specifically for FarmFore, including the Midnight Emerald design system (`src/index.css`), deterministic crop-risk engine (`src/features/crop-risk/riskEngine.ts`), selling-window analyzer (`src/features/market-insights/sellingWindow.ts`), India LGD location service (`src/features/location/locationService.ts`), multilingual speech recognition engine (`src/features/ai-assistant/speechRecognition.ts`), and Amazon Bedrock Converse service (`src/services/bedrockService.ts`).
- **Repository License:** MIT License (see root [`LICENSE`](../LICENSE)).

### 2.2 Third-Party Packages & Licenses (`package.json`)

| Package | Version | License | Purpose in FarmFore |
| --- | --- | --- | --- |
| `react`, `react-dom` | `^19.0.1` | MIT | Core frontend UI library |
| `@aws-sdk/client-bedrock-runtime` | `^3.1186.0` | Apache-2.0 | Official AWS SDK v3 client for Amazon Bedrock `ConverseCommand` |
| `lucide-react` | `^0.546.0` | ISC | Accessible UI icons |
| `tailwindcss`, `@tailwindcss/vite` | `^4.3.3` | MIT | Utility CSS framework powering the Midnight Emerald design system |
| `vite`, `@vitejs/plugin-react` | `^8.3.0` | MIT | Frontend bundler and production build pipeline |
| `vite-plugin-pwa` | `^2.0.0` | MIT | Service worker and offline installable PWA manifest generation |
| `express` | `^4.21.2` | MIT | Full-stack local/container API server (`server.ts`) |
| `dotenv` | `^17.2.3` | BSD-2-Clause | Server environment configuration loader |
| `motion` | `^12.23.24` | MIT | UI transition utilities |
| `@google/genai` | `^3.8.0` | Apache-2.0 | Optional local development fallback SDK when AWS credentials are not attached |

### 2.3 External Data Sources & Attribution
- **India Administrative Hierarchy (`src/data/india/`):** Derived from the public Government of India Local Government Directory ([https://lgdirectory.gov.in/](https://lgdirectory.gov.in/)).
- **Weather & Geocoding API:** Powered by [Open-Meteo](https://open-meteo.com/) under CC BY 4.0 attribution for non-commercial social-good usage.
- **Agricultural Market Data:** Queries the Government of India Open Government Data Platform ([https://data.gov.in](https://data.gov.in)) AGMARKNET daily mandi dataset under the Government Open Data License – India (GODL-India).

---

## 3. Under-3-Minute Demo Video Script & Recording Guide

To fulfill the `< 3 minutes` demo video requirement, record a clean screen capture with voiceover following this timed outline:

- **0:00 – 0:25 | The Problem & Midnight Emerald Landing Page:**
  - Show the FarmFore landing page (*"Growing Today, Securing Tomorrow"*).
  - Briefly explain how unseasonal weather and mandi price swings impact 1–3 acre Indian farmers, and highlight coverage across all 28 States, 8 UTs, and 790 Districts.
- **0:25 – 0:55 | Instant Demo Mode & Multilingual Switching:**
  - Click **Try Sample Farmer Demo** (or register a new farmer profile).
  - Switch the language selector in the top bar between **English**, **বাংলা (Bengali)**, and **हिन्दी (Hindi)** to show instant localization.
- **0:55 – 1:30 | Location Switching (LGD) & Weather Crop-Risk Engine:**
  - Open **Farm Profile / Change Location**, select any Indian State and District (e.g., *West Bengal -> Purba Bardhaman* or *Maharashtra -> Nashik*), and choose a crop (*Tomato* or *Rice*).
  - Navigate to **Weather** to show the 5-day forecast, crop-specific risk classification (`LOW` / `MODERATE` / `HIGH`), and actionable field steps.
- **1:30 – 2:00 | Market Insights & Selling Window:**
  - Navigate to **Selling** to show district mandi prices, minimum/maximum/modal price comparison, 7-day trend analysis, and transparent data provenance badges (`LIVE API` / `DEMO DATA`).
- **2:00 – 2:35 | AI Farming Assistant with Voice Input & Amazon Bedrock:**
  - Navigate to **AI Advice**.
  - Click the microphone button (showing the animated emerald pulse glow) or type a question in Bengali, Hindi, or English (e.g., *"Should I spray my tomato crop today if rain is expected tomorrow?"*).
  - Show the grounded, practical response.
- **2:35 – 2:55 | AWS Architecture & Amplify Gen 2 Code Walkthrough:**
  - Briefly show `amplify/backend.ts`, `amplify/data/resource.ts`, `amplify.yml`, and your live deployed public URL.

---

## 4. Official Submission Readiness Checklist

Every item below uses one of the four strict verification statuses:
- `COMPLETED — Verified.`
- `PENDING — Requires my action.`
- `BLOCKED — Requires external configuration.`
- `FAILED — Verification failed.`

| Checklist Item | Current Status | Verification Evidence / Required Action |
| --- | --- | --- |
| `[ ]` AWS Amplify skill installed in AWS Agent Toolkit | **PENDING — Requires my action.** | Follow [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./AGENT_TOOLKIT_WORKFLOW.md) Step 2.1 in your local IDE/terminal to install the Amplify skill. |
| `[ ]` Genuine evidence of skill installation | **PENDING — Requires my action.** | Capture real screenshot `screenshots/01-amplify-skill-installed.png` showing the Amplify skill active in your Agent Toolkit. |
| `[ ]` Genuine evidence of skill usage | **PENDING — Requires my action.** | Run Tasks A–C in [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./AGENT_TOOLKIT_WORKFLOW.md) and capture real screenshot `screenshots/02-amplify-skill-usage-and-sandbox.png`. |
| `[ ]` AWS Amplify deployment completed | **BLOCKED — Requires external configuration.** | `amplify.yml` and `/amplify/` Gen 2 definitions are verified in repo; requires connecting your GitHub repo to your AWS Amplify Console account (see [`docs/AMPLIFY_DEPLOYMENT.md`](./AMPLIFY_DEPLOYMENT.md)). |
| `[ ]` Public application URL verified | **COMPLETED — Verified.** | Public static deployment verified at `https://farmfore.shuvamjana1.workers.dev`; replace or supplement with your `https://main.<app-id>.amplifyapp.com` URL once deployed on AWS Amplify Hosting. |
| `[ ]` Production application tested | **COMPLETED — Verified.** | Automated unit tests (`npm test` — 6 suites), TypeScript check (`npm run lint`), production Vite build (`npm run build`), and multi-viewport Playwright browser QA (320px to 1920px) verified with 0 console errors and 0 horizontal overflow. |
| `[ ]` GitHub repository published | **PENDING — Requires my action.** | Push the latest commit (including `/docs`, `amplify.yml`, `README.md`, `LICENSE`, and `/screenshots`) to your GitHub repository. |
| `[ ]` README completed | **COMPLETED — Verified.** | Comprehensive 18-section `README.md` with Mermaid architecture & workflow diagrams verified at repository root. |
| `[ ]` Architecture diagram included | **COMPLETED — Verified.** | Included in both `README.md` (Section 7) and [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) using Mermaid diagrams. |
| `[ ]` Demo video under 3 minutes | **PENDING — Requires my action.** | Record your `< 3 min` screen walkthrough using the script in Section 3 above and upload to YouTube/Vimeo/Builder Center. |
| `[ ]` Original article of 500+ words | **COMPLETED — Verified.** | 1,600+ word original article verified in [`docs/PROJECT_ARTICLE.md`](./PROJECT_ARTICLE.md) covering all 16 required topics. |
| `[ ]` #social-good category tag selected | **COMPLETED — Verified.** | Documented across `README.md`, `docs/PROJECT_ARTICLE.md`, and Section 1 above; select `#social-good` in the AWS Builder Center submission form. |
| `[ ]` Original-work requirement checked | **COMPLETED — Verified.** | Repository codebase, third-party dependencies, data source attributions, and MIT `LICENSE` audited and documented in Section 2 above. |
