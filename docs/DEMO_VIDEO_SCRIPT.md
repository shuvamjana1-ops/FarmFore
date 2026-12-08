# FarmFore — Under-3-Minute Demo Video Script & Recording Guide

**Target Runtime:** `2:55` (175 seconds — strictly under 3:00)  
**Track / Category:** AWS amplify your idea (`#social-good`)  
**Aligned With:** [`docs/SUBMISSION_PACKAGE.md`](./SUBMISSION_PACKAGE.md) Section 3  
**Live Public Static Demo URL:** `https://farmfore.shuvamjana1.workers.dev` *(replace or supplement with `https://main.<app-id>.amplifyapp.com` once AWS Amplify Hosting is deployed)*

> **Honesty & Provenance Rule:**  
> Every screen, button label, route, sample dataset, and fallback listed below reflects the actual verified FarmFore codebase and the live static `workers.dev` deployment. Never present `DEMO DATA` fallbacks or `/amplify/` Gen 2 definitions as live backend calls unless you are running a full-stack server (`server.ts`) or a provisioned AWS Amplify Gen 2 backend with Amazon Bedrock and `DATA_GOV_API_KEY` configured.

---

## 1. Pre-Recording Verification Checklist

Complete these quick checks before pressing Record:

- [ ] **Browser Choice:** Use **Google Chrome** or **Microsoft Edge** (Chromium) so the browser **Web Speech API** works cleanly for **`Speak question`** in `English (en-IN)`, `বাংলা (bn-IN)`, and `हिन्दी (hi-IN)`. Allow microphone permissions beforehand if showing live voice input.
- [ ] **Recording Frame & Resolution:** Capture a clean `1920x1080` (`16:9`) browser window at `100%` zoom (plus your code editor tab/window ready for the final 20-second `/amplify/` walkthrough).
- [ ] **Pacing Under 3 Minutes:** Keep a timer visible and target **`2:55`** total runtime across the 6 time-boxed segments below.
- [ ] **No Mockups as Live Backend Claims:** Explicitly point out **`LIVE WEATHER`** (`Open-Meteo Public Weather API`), **`DEMO DATA`** (`Sample AGMARKNET Reference (Demo)` and `(Demo offline fallback)`), and **`UNAVAILABLE`** states when demonstrating on `workers.dev` or in Demo Mode.
- [ ] **Clean Initial State:** Start on `/` (`https://farmfore.shuvamjana1.workers.dev/`) with a fresh session so clicking **`Try Sample Farmer Demo`** loads `Ramesh Mondal` cleanly.

---

## 2. Time-Boxed Shot List & Spoken Narration (`0:00 – 2:55`)

### Segment 1 (`0:00 – 0:25`) — Problem & Midnight Emerald Landing Page (`/`)
- **On-Screen Actions:**
  1. Show the landing page (`/`) at the top hero: `"FarmFore · Moving Farming Forward"`, headline **`Growing Today, Securing Tomorrow`**, and hero CTAs (**`Start Farming Smarter`**, **`Try Sample Farmer Demo`**).
  2. Hover/highlight the `Weather Insight Preview` card (**`DEMO DATA`** badge, `Purba Bardhaman, West Bengal · Tomato (2.0 acres)`) and scroll slightly to reveal the 3-metric strip (`28 States & 8 UTs`, `790 districts`, `5-Day Forecast`, `12 Languages`).
- **Spoken Voiceover (~55 words):**
  > "Over 85% of Indian farmers manage 1 to 3 acres of land—where a single unseasonal rainstorm or selling during a local mandi dip can wipe out seasonal income. This is FarmFore: an accessible agricultural decision-support app covering all 28 States, 8 Union Territories, 790 Districts, and 7,112 Subdistricts across India in 12 languages."

---

### Segment 2 (`0:25 – 0:55`) — Instant Demo Mode & Multilingual Switching (`/dashboard`)
- **On-Screen Actions:**
  1. Click **`Try Sample Farmer Demo`** on `/` to navigate to `/dashboard`.
  2. Point out the farmer context header (`Ramesh Mondal`, `Tomato`, `Farm Location: Kalna, Purba Bardhaman, West Bengal, India`, `2.0 acres`) and the top-bar **`DEMO DATA`** badge.
  3. Open the top-bar `Preferred language` selector and switch from **`English`** -> **`বাংলা (Bengali)`** -> **`हिन्दी (Hindi)`** -> back to **`English`** (or keep Bengali/Hindi briefly on screen to show instant card translation).
- **Spoken Voiceover (~65 words):**
  > "With one click on 'Try Sample Farmer Demo', farmers can explore Ramesh Mondal's 2-acre tomato farm in Kalna, Purba Bardhaman, West Bengal—clearly marked with a DEMO DATA badge. In the top bar, FarmFore translates the full dashboard interface across English, Bengali, and Hindi, while nine additional Indian languages localize the dashboard greeting and AI prompt language with an honest English UI fallback."

---

### Segment 3 (`0:55 – 1:30`) — LGD Location Switching & Weather Crop-Risk Engine (`/profile` -> `/weather`)
- **On-Screen Actions:**
  1. On `/dashboard`, click **`Change Location`** or **`Edit Farm`** (or sidebar **`Farm Profile`**) to open `/profile` (`Update farm & crop details`).
  2. Switch from `West Bengal` -> `Purba Bardhaman` (`Tomato`) to another supported district/crop pair so both live weather and demo market data stay populated—for example:
     - **`Maharashtra`** -> **`Nashik`** with **`Onion`** or **`Grapes`**, **OR**
     - **`West Bengal`** -> **`Hooghly`** with **`Potato`**.
  3. Click **`Save Farm Profile`** (returns to `/dashboard` and re-hydrates weather/market for the new coordinates).
  4. Click sidebar **`Weather`** (`/weather`, `Weather Intelligence`). Point out:
     - **`LIVE WEATHER`** mode toggle button and **`Open-Meteo Public Weather API`** provenance tag.
     - Risk banner (**`Low Risk`**, **`Moderate Risk`**, or **`High Risk`** + **`Risk Score: X/100`**).
     - **`5-Day Forecast`** chart and daily breakdown.
     - **`Crop Risk Thresholds`** and drag **`Customize Rain Alert Limit (mm/day)`** (`15–100 mm`) to show instant risk recalculation.
     - Optionally click **`DEMO DATA`** toggle on `/weather` (then click back to **`LIVE WEATHER`**) to demonstrate transparent fallback handling.
- **Spoken Voiceover (~80 words):**
  > "Let's switch the farm from Purba Bardhaman to Nashik, Maharashtra with Onion using the official India LGD hierarchy, and save. Opening Weather Intelligence fetches a live 5-day forecast from the Open-Meteo Public Weather API for Nashik's coordinates, calculates a deterministic crop-risk score, and lets farmers tune their rain alert limit from 15 to 100 millimeters. In Demo Mode or on a static host, if Open-Meteo is unreachable, FarmFore switches to labelled DEMO DATA—and in non-demo sessions without cached data, it shows an honest 'Live weather data is currently unavailable' banner."

---

### Segment 4 (`1:30 – 2:00`) — Smart Selling Assistant & Data Provenance (`/market`)
- **On-Screen Actions:**
  1. Click sidebar **`Selling`** (`/market`, **`Smart Selling Assistant`**).
  2. Show the cascading filters (**`Crop`**, **`State / Union Territory`**, **`District`**, **`Market / Mandi`**), **`Observed Market Price`**, **`Min Price` / `Modal Price` / `Max Price`**, **`Selling Window Estimate`**, **`7-Day Observed Price History`** SVG chart, and **`Compare Available Markets`**.
  3. Point directly to the **`DEMO DATA`** provenance badge (`Data Source: Sample AGMARKNET Reference (Demo)`).
  4. Click **`Test Unavailable Data State`** (or select an uncovered district/crop) to show `"Market price information is currently unavailable for this location."`, then click **`Switch to Sample Market Data`** (or toggle back) to restore the view.
- **Spoken Voiceover (~70 words):**
  > "Next is the Smart Selling Assistant. For Nashik Onions, farmers see observed Min, Modal, and Max rates, a 7-day price trend chart, and nearby mandi comparisons. Notice the amber DEMO DATA badge and 'Sample AGMARKNET Reference (Demo)' source—on this static host, or when a live AGMARKNET key isn't configured, FarmFore never pretends sample prices are live. Clicking 'Test Unavailable Data State' confirms we never invent missing mandi rates."

---

### Segment 5 (`2:00 – 2:35`) — Multilingual AI Farming Assistant & Voice Input (`/ai-assistant`)
- **On-Screen Actions:**
  1. Click sidebar **`AI Advice`** (`/ai-assistant`, **`AI Agricultural Assistant`**).
  2. Point out the grounded farm context bar (`Crop · Location · Season · Temp · Risk`) and **`Tap a quick question`**.
  3. Under **`Voice input language`**, select **`English (en-IN)`**, **`বাংলা (bn-IN)`**, or **`हिन्दी (hi-IN)`**.
  4. Click **`Speak question`** (showing the animated emerald pulse glow while listening via Web Speech API in Chromium) or click/type a quick question (e.g., *"What should I do in my field today based on the weather?"* or a pest/disease question), then click **`Ask`**.
  5. Point out the **`DEMO DATA`** badge on the response bubble and the `(Demo offline fallback)` / `(Demo offline fallback — configure Amazon Bedrock for live AI.)` footer.
- **Spoken Voiceover (~75 words):**
  > "In the AI Agricultural Assistant, every question is grounded in the farmer's active crop, Indian district, season, weather, and mandi context. Farmers can pick English, Bengali, or Hindi voice input and tap 'Speak question' using the browser Web Speech API. On this static host—or when server credentials aren't attached—FarmFore transparently runs a grounded offline fallback marked DEMO DATA, noting '(Demo offline fallback)' or '(Demo offline fallback — configure Amazon Bedrock for live AI.)'. With AWS Bedrock configured on our server or Lambda, the same flow invokes Bedrock ConverseCommand live."

---

### Segment 6 (`2:35 – 2:55`) — AWS Architecture & Amplify Gen 2 Code Walkthrough
- **On-Screen Actions:**
  1. Switch briefly to your code editor showing the repository's AWS Amplify Gen 2 files:
     - `amplify/backend.ts`
     - `amplify/auth/resource.ts`
     - `amplify/data/resource.ts`
     - `amplify/functions/bedrock-advisor/resource.ts`
     - `amplify/functions/weather-risk-scheduler/resource.ts`
     - `amplify.yml`
  2. End back on the live public application URL (`https://farmfore.shuvamjana1.workers.dev` or `https://main.<app-id>.amplifyapp.com` once Amplify Hosting is deployed).
- **Spoken Voiceover (~50 words):**
  > "Under the hood, the `/amplify` directory defines our AWS Amplify Gen 2 backend—Amazon Cognito auth, AppSync and DynamoDB owner-scoped data models, a 6-hour EventBridge weather-risk scheduler, and an IAM-scoped Amazon Bedrock advisor Lambda alongside `amplify.yml`—ready for full-stack Amplify Hosting provisioning. Thanks for watching FarmFore: Growing Today, Securing Tomorrow."

---

## 3. Verified Fallback Reference Table (Do Not Overclaim)

| Module | Behavior on Static Host (`workers.dev`) / Demo Mode | Behavior on Full-Stack Server / Amplify Backend |
| --- | --- | --- |
| **Authentication (`/login`, `/register`)** | Browser `localStorage` fallback (`farmfore_client_accounts_v1`) + instant Demo Session (`Ramesh Mondal`). | `server.ts` sessions or AWS Amplify Gen 2 Cognito (`amplify/auth/resource.ts`, once client-bound). |
| **LGD Locations (`/profile`, `/market`)** | Bundled India LGD JSON (`28` States, `8` UTs, `790` Districts, `7,112` Subdistricts). | Same bundled LGD dataset + server/DynamoDB persistence. |
| **Weather (`/weather`, `/dashboard`)** | **Live** browser-side `Open-Meteo Public Weather API` (**`LIVE WEATHER`**); if Open-Meteo fails in Demo Mode / `workers.dev`, falls back to `buildDemoWeatherFallback()` (**`DEMO DATA`**). | Live Open-Meteo via `/api/weather` or EventBridge 6h Lambda; non-demo sessions without cached snapshots show **`Live weather data is currently unavailable`** + **`View Demo Weather (DEMO DATA)`**. |
| **Market Insights (`/market`)** | `Sample AGMARKNET Reference (Demo)` (**`DEMO DATA`**) for 9 supported crop/district pairs; **`UNAVAILABLE`** (`"Market price information is currently unavailable for this location."`) for other pairs or **`Test Unavailable Data State`**. | Live AGMARKNET (`data.gov.in`) when `DATA_GOV_API_KEY` is configured on `server.ts`; otherwise labelled **`DEMO DATA`** or **`UNAVAILABLE`**. |
| **AI Assistant (`/ai-assistant`)** | Deterministic grounded fallback (`buildGroundedDemoAdvice()`) tagged **`DEMO DATA`** with `(Demo offline fallback)` or `(Demo offline fallback — configure Amazon Bedrock for live AI.)`. Browser Web Speech API (`en-IN`, `bn-IN`, `hi-IN`) works live in Chromium. | Live **Amazon Bedrock** (`ConverseCommand`) when `AWS_REGION`, `BEDROCK_MODEL_ID`, and IAM `bedrock:InvokeModel` are configured (`server.ts` or `amplify/functions/bedrock-advisor/handler.ts`). |
