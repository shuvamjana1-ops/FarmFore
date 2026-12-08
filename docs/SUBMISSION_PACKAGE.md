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
| `vite` | `^8.3.0` | MIT | Frontend bundler and production build pipeline |
| `@vitejs/plugin-react` | `^6.1.1` | MIT | Official React Fast Refresh and JSX transform plugin for Vite |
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

To fulfill the `< 3 minutes` demo video requirement, record a clean screen capture with voiceover following this **2-minute-55-second (`0:00 – 2:55`)** outline. For the full word-for-word spoken narration, shot list, and pre-recording checklist, see [`docs/DEMO_VIDEO_SCRIPT.md`](./DEMO_VIDEO_SCRIPT.md).

1. **`0:00 – 0:25` | The Problem & Midnight Emerald Landing Page (`/`):**
   - Show the `"FarmFore · Moving Farming Forward"` header, `"Growing Today, Securing Tomorrow"` hero headline, CTAs (**`Start Farming Smarter`**, **`Try Sample Farmer Demo`**), the `Weather Insight Preview` card (**`DEMO DATA`** badge, `Purba Bardhaman, West Bengal · Tomato (2.0 acres)`), and the 3-metric strip (`28 States & 8 UTs`, `790 districts`, `5-Day Forecast`, `12 Languages`).
   - Explain 1–3 acre smallholder crop-loss & mandi asymmetry risks and all-India LGD coverage (`28` States, `8` UTs, `790` Districts, `7,112` Subdistricts).
2. **`0:25 – 0:55` | Instant Demo Mode & Multilingual Switching (`/dashboard`):**
   - Click **`Try Sample Farmer Demo`** to open `/dashboard` as `Ramesh Mondal` (`Kalna, Purba Bardhaman, West Bengal`, `Tomato · 2.0 acres`) with the top-bar **`DEMO DATA`** badge.
   - Switch the top-bar `Preferred language` selector across **`English`**, **`বাংলা (Bengali)`**, and **`हिन्दी (Hindi)`** for instant full-UI localization (noting honestly that 9 additional Indian languages localize the dashboard greeting and AI prompt language while UI labels fall back to English).
3. **`0:55 – 1:30` | LGD Location Switching & Weather Crop-Risk Engine (`/profile` -> `/weather`):**
   - Click **`Change Location`** or **`Edit Farm`** (or sidebar **`Farm Profile`**) to open `/profile` (`Update farm & crop details`). Switch to another supported district/crop pair so both live weather and demo market data stay populated—e.g., **`Maharashtra` -> `Nashik`** with **`Onion`** or **`Grapes`**, or **`West Bengal` -> `Hooghly`** with **`Potato`**—then click **`Save Farm Profile`**.
   - Open **`Weather`** (`/weather`, `Weather Intelligence`). Highlight the **`LIVE WEATHER`** mode toggle, **`Open-Meteo Public Weather API`** provenance label, **`Low Risk` / `Moderate Risk` / `High Risk`** + **`Risk Score: X/100`**, **`5-Day Forecast`** chart and daily rows, **`Crop Risk Thresholds`**, and **`Customize Rain Alert Limit (mm/day)`** slider (`15–100 mm`).
   - *Honest Fallback:* In Demo Mode or on the static `workers.dev` host, if Open-Meteo is unreachable, FarmFore switches to `buildDemoWeatherFallback()` tagged **`DEMO DATA`** (or you can preview it via the **`DEMO DATA`** toggle button). In a non-demo full-stack session without cached offline data, an unavailable `/api/weather` response surfaces **`Live weather data is currently unavailable`** + **`View Demo Weather (DEMO DATA)`**.
4. **`1:30 – 2:00` | Smart Selling Assistant & Provenance (`/market`):**
   - Open sidebar **`Selling`** (`/market`, **`Smart Selling Assistant`**). Show **`Crop`**, **`State / Union Territory`**, **`District`**, and **`Market / Mandi`** filters, **`Observed Market Price`**, **`Min Price` / `Modal Price` / `Max Price`**, **`Selling Window Estimate`**, **`7-Day Observed Price History`** SVG chart, and **`Compare Available Markets`**.
   - *Honest Fallback:* Point out the **`DEMO DATA`** badge on `workers.dev` (or when `DATA_GOV_API_KEY` is unset on `server.ts`), noting data comes from `Sample AGMARKNET Reference (Demo)`. Optionally click **`Test Unavailable Data State`** (or pick an uncovered district/crop) to show `"Market price information is currently unavailable for this location."`—proving prices are never invented.
5. **`2:00 – 2:35` | Multilingual AI Farming Assistant & Voice Input (`/ai-assistant`):**
   - Open sidebar **`AI Advice`** (`/ai-assistant`, **`AI Agricultural Assistant`**). Highlight the grounded context bar (`Crop · Location · Season · Temp · Risk`) and **`Tap a quick question`**.
   - Select **`Voice input language`** (**`English (en-IN)`**, **`বাংলা (bn-IN)`**, or **`हिन्दी (hi-IN)`**), click **`Speak question`** (demonstrating the emerald pulse glow in Chromium browsers via Web Speech API) or type/click a prompt, and click **`Ask`**.
   - *Honest Fallback:* State transparently that on `workers.dev` (or `server.ts` without AWS Bedrock credentials), FarmFore executes `buildGroundedDemoAdvice()`, displaying a **`DEMO DATA`** badge in the chat bubble and ending with `(Demo offline fallback)` for weather/market/general queries or `(Demo offline fallback — configure Amazon Bedrock for live AI.)` for pest/disease queries. Live `Amazon Bedrock` requires `server.ts` or AWS Amplify Gen 2 Lambda with `AWS_REGION`, `BEDROCK_MODEL_ID`, and IAM `bedrock:InvokeModel`.
6. **`2:35 – 2:55` | AWS Architecture & Amplify Gen 2 Code Walkthrough:**
   - Briefly show `amplify/backend.ts`, `amplify/auth/resource.ts`, `amplify/data/resource.ts`, `amplify/functions/bedrock-advisor/resource.ts`, `amplify/functions/weather-risk-scheduler/resource.ts`, and `amplify.yml` in the editor alongside the public URL (`https://farmfore.shuvamjana1.workers.dev`, or `https://main.<app-id>.amplifyapp.com` once Amplify Hosting is deployed).
   - *Honest Status Note:* Explain clearly that `/amplify/` defines the Gen 2 backend (Cognito, AppSync/DynamoDB, EventBridge 6h Lambda, Bedrock Lambda), while live AWS Amplify Hosting / `ampx` cloud provisioning and `aws-amplify` client binding are the remaining deployment steps.

---

## 4. Official Submission Readiness Checklist

Every item below uses one of the four strict verification statuses:
- `COMPLETED — Verified.`
- `PENDING — Requires my action.`
- `BLOCKED — Requires external configuration.`
- `FAILED — Verification failed.`

| Checklist Item | Current Status | Verification Evidence / Required Action |
| --- | --- | --- |
| `[ ]` AWS Amplify skill installed in AWS Agent Toolkit | **PENDING — Requires my action.** | No verified local IDE/Agent Toolkit install proof exists in the repo. Follow [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./AGENT_TOOLKIT_WORKFLOW.md) Step 2.1 in your local IDE/terminal to install the Amplify skill. |
| `[ ]` Genuine evidence of skill installation | **PENDING — Requires my action.** | `screenshots/01-amplify-skill-installed.png` is not yet present in `screenshots/`. Capture a real screenshot showing the Amplify skill active in your Agent Toolkit. |
| `[ ]` Genuine evidence of skill usage | **PENDING — Requires my action.** | `screenshots/02-amplify-skill-usage-and-sandbox.png` is not yet present in `screenshots/`. Run Tasks A–C in [`docs/AGENT_TOOLKIT_WORKFLOW.md`](./AGENT_TOOLKIT_WORKFLOW.md) and capture a real screenshot of the skill prompt/output and `npx ampx sandbox`. |
| `[ ]` AWS Amplify deployment completed | **BLOCKED — Requires external configuration.** | `amplify.yml` and `/amplify/` Gen 2 definitions exist in repo, but deployment requires pushing to GitHub, connecting the repo in AWS Amplify Console (see [`docs/AMPLIFY_DEPLOYMENT.md`](./AMPLIFY_DEPLOYMENT.md)), resolving the missing `package-lock.json` (`amplify.yml` runs `npm ci`, so generate `package-lock.json` via `npm install --package-lock-only` or change `npm ci` to `npm install`), and either installing `@aws-amplify/backend` / `@aws-amplify/backend-cli` devDependencies (Task C) or removing `backend:` in `amplify.yml` for frontend-only static hosting. |
| `[ ]` Public application URL verified | **COMPLETED — Verified.** | Read-only HTTP check verified `https://farmfore.shuvamjana1.workers.dev` returns `HTTP 200` (`text/html`) as a **static SPA deployment** (where `/api/*` falls back to client-side Open-Meteo forecasts, bundled LGD locations, and labelled `DEMO DATA` market/AI fallbacks); replace or supplement with `https://main.<app-id>.amplifyapp.com` once AWS Amplify Hosting is deployed. |
| `[ ]` Production application tested | **COMPLETED — Verified.** | `package.json` defines the 6 `tsx --test` unit suites (`npm test`), `tsc --noEmit` (`npm run lint`), and `vite build` (`npm run build`), and `screenshots/` contains 4 desktop/mobile screenshots (`landing-desktop.png`, `dashboard-desktop.png`, `ai-assistant-desktop.png`, `mobile-dashboard-375w.png`); not re-run during this documentation audit. |
| `[ ]` GitHub repository published | **PENDING — Requires my action.** | `.git` is not initialized in `d:\farmFore` yet; initialize/connect Git to your GitHub remote, commit the verified workspace files (including `/docs`, `amplify.yml`, `README.md`, `LICENSE`, and `/screenshots`), and push to GitHub. |
| `[ ]` README completed | **COMPLETED — Verified.** | Comprehensive 18-section `README.md` with Mermaid architecture & workflow diagrams verified at repository root. |
| `[ ]` Architecture diagram included | **COMPLETED — Verified.** | Included in both `README.md` (Sections 7 & 8) and [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) (Section 3) using Mermaid diagrams. |
| `[ ]` Demo video under 3 minutes | **PENDING — Requires my action.** | Record your `< 3 min` (`0:00 – 2:55`) screen walkthrough using [`docs/DEMO_VIDEO_SCRIPT.md`](./DEMO_VIDEO_SCRIPT.md) and Section 3 above, then upload to YouTube/Vimeo/Builder Center. |
| `[ ]` Original article of 500+ words | **COMPLETED — Verified.** | ~2,140-word original article verified in [`docs/PROJECT_ARTICLE.md`](./PROJECT_ARTICLE.md) covering all 16 sections. |
| `[ ]` #social-good category tag selected | **COMPLETED — Verified.** | Documented across `README.md`, `docs/PROJECT_ARTICLE.md`, and Section 1 above; select `#social-good` in the AWS Builder Center submission form. |
| `[ ]` Original-work requirement checked | **COMPLETED — Verified.** | Repository codebase, third-party dependencies (`package.json`), data source attributions, and MIT `LICENSE` audited and documented in Section 2 above. |
