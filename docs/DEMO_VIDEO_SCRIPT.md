# FarmFore — Under-3-Minute Demo Video Script & Recording Guide

**Target Duration:** `0:00 – 2:55` (2 minutes 55 seconds — strictly under the 3-minute hackathon limit)  
**Challenge:** AWS amplify your idea (`#social-good`)  
**Project Title:** FarmFore — Agricultural Intelligence for Small Farmers  
**Tagline:** Growing Today, Securing Tomorrow  
**Aligned Summary:** Matches Section 3 of [`docs/SUBMISSION_PACKAGE.md`](./SUBMISSION_PACKAGE.md) and the 2026-12-10 codebase.

---

## Pre-Recording Setup Checklist

1. **Resolution & Layout:** Record at `1920x1080` or `1440x900` (desktop browser, Midnight Emerald theme `#071D16` / `#0E3B2E`) with bookmarks bar hidden and browser zoom at `100%`.
2. **Application State:** Start from a clean landing page (`/`), either on your local full-stack server (`npm run dev` at `http://localhost:3000`) or the live preview (`https://farmfore.shuvamjana1.workers.dev`).
3. **Browser Mic Permission:** Allow microphone access in Chromium (Chrome/Edge) ahead of recording if demonstrating live Web Speech API input (`en-IN`, `bn-IN`, `hi-IN`), or keep a quick-prompt click ready as backup.
4. **Honesty Rule:** Never hide or crop out `DEMO DATA` or `UNAVAILABLE` tags—highlighting transparent data provenance is a core strength of FarmFore.

---

## Timed Shot-by-Shot Script (`0:00 – 2:55`)

### Segment 1 (`0:00 – 0:25`) | The Problem & Midnight Emerald Landing Page
- **On Screen:**
  - Open `/` (the FarmFore landing page).
  - Show the hero headline **"Growing Today, Securing Tomorrow"**, the two hero CTAs (**Start Farming Smarter** and **Try Sample Farmer Demo**), and the **Weather Insight Preview** card clearly badged **`DEMO DATA`** (`Purba Bardhaman, West Bengal · Tomato (2.0 acres)`).
  - Briefly scroll or pan to the 3-metric strip: **`28 States & 8 UTs`** (790 districts via official Government of India LGD), **`5-Day Forecast`**, and **`12 Languages`**.
- **Voiceover (~55 words):**
  > "Over 85% of Indian farmers cultivate 1 to 3 acres, where one unseasonal storm after spraying or selling during a temporary mandi dip can erase a season's income. Meet **FarmFore**—built for outdoor smartphone legibility with official Government of India LGD coverage across all **28 States, 8 Union Territories, 790 Districts, and 7,112 Subdistricts**."

---

### Segment 2 (`0:25 – 0:55`) | Instant Sample Farmer Demo & Multilingual Switching
- **On Screen:**
  - Click **Try Sample Farmer Demo** on the landing page to enter `/dashboard`.
  - Point out the top farm context header showing farmer **`Ramesh Mondal`** above crop **`Tomato`** (`Kalna, Purba Bardhaman, West Bengal, India · 2 acres`), and the 2×2 decision grid: **Weather Status**, **Crop Risk**, **Selling Insight**, and **AI Farming Tip**.
  - Click the **LanguageSelector** in the top bar and switch **`English`** → **`বাংলা (Bengali)`** → **`हिन्दी (Hindi)`** → **`English`**.
  - Point out the explicit provenance tags: **`LIVE WEATHER`** (when Open-Meteo is reachable) or **`DEMO DATA`** (for sample mandi prices when `DATA_GOV_API_KEY` is unset, or sample weather if offline).
- **Voiceover (~65 words):**
  > "Anyone can test the full workflow in one click with **Try Sample Farmer Demo**. On the dashboard, Ramesh Mondal sees his active crop, location, 5-day weather status, crop risk, selling insight, and a daily farming tip. Farmers can switch the entire interface instantly between **English**, **Bengali**, and **Hindi**—and every panel clearly tags whether data is **`LIVE WEATHER`**, **`OBSERVED DATA`**, or **`DEMO DATA`**."

---

### Segment 3 (`0:55 – 1:30`) | LGD Location Switching & Weather Crop-Risk Engine
- **On Screen:**
  - Click **Change Location** (or **Farm Profile** in the sidebar) to open `/onboarding`.
  - Use the cascading LGD selectors (`StateSelector`, `DistrictSelector`) to switch location and crop (e.g., *Maharashtra -> Nashik*, crop *Onion* or *Tomato*, or keep *West Bengal -> Purba Bardhaman*), then click **Save Farm Profile**.
  - Open **Weather** (`/weather`) from the sidebar.
  - Show the **Crop Risk** banner (`LOW` / `MODERATE` / `HIGH` with score `/100` and field actions), the **5-Day Temperature & Rainfall** SVG chart + daily rows, and drag the **Customize Rain Alert Limit (mm/day)** slider (`15–100 mm`) under **Crop Risk Thresholds**.
  - **Honest Fallback Note (mention or show briefly):** If Open-Meteo is unreachable, FarmFore displays **"Live weather data is currently unavailable"** with **Retry** and **View Demo Weather (`DEMO DATA`)** buttons rather than inventing forecasts.
- **Voiceover (~75 words):**
  > "When a farmer updates their state, district, or crop using the offline-ready India LGD directory, FarmFore resolves state-bounded coordinates and fetches a 5-day Open-Meteo forecast. Instead of raw numbers alone, our deterministic crop-risk engine compares rain, heat, humidity, and wind against crop-specific thresholds—classifying risk as Low, Moderate, or High with clear field steps, plus an adjustable rainfall threshold. If live weather cannot be reached, FarmFore explicitly shows an unavailable state with an optional **`DEMO DATA`** preview."

---

### Segment 4 (`1:30 – 2:00`) | Smart Selling Assistant & Honest `UNAVAILABLE` Fallback
- **On Screen:**
  - Click **Selling** (`/market`) in the sidebar.
  - Show **Observed Market Price** (`Modal Price`, `Min Price`, `Max Price`), **Selling Window Estimate** (7-day trend percentage and confidence), **7-Day Observed Price History** SVG chart, and **Compare Available Markets**, noting the **`DEMO DATA`** / **`OBSERVED DATA`** provenance badge.
  - Click **Test Unavailable Data State** in the top-right corner to reveal the explicit **`UNAVAILABLE`** card (*"Market price information is currently unavailable for this location"* — explaining that FarmFore never fabricates live prices or substitutes unrelated states).
  - Click **Switch to Sample Market Data** to restore the sample market view.
- **Voiceover (~65 words):**
  > "In **Selling**, FarmFore surfaces district-level mandi rates, 7-day price trends, and nearby market comparisons so farmers avoid selling at a local dip. Just as importantly, FarmFore never fabricates prices: clicking **Test Unavailable Data State** shows how the app behaves whenever AGMARKNET has no verified arrivals for a district—displaying an honest unavailable notice rather than guessing."

---

### Segment 5 (`2:00 – 2:35`) | Multilingual AI Advice with Voice Input & Grounded Fallbacks
- **On Screen:**
  - Click **AI Advice** (`/ai-assistant`) in the sidebar.
  - Highlight the **Grounded Field Context** bar at the top (showing crop, LGD district/state, Indian season, current temperature, and risk level).
  - Select a voice language button (**`English (en-IN)`**, **`বাংলা (bn-IN)`**, or **`हिन्दी (hi-IN)`**) and click **Speak question** to show the single crisp active ring on the microphone button and the live status dot (*"Listening in ..."*), or click a quick prompt such as *"What should I do in my field today based on the weather?"*.
  - Show the assistant's reply bubble and its provenance badge (**`AI`** / **`Amazon Bedrock`** when live Bedrock is configured, or **`DEMO DATA`** when running on the `$0` grounded local/Lambda fallback).
- **Voiceover (~75 words):**
  > "In **AI Advice**, questions are grounded directly in the farmer's live crop, district, weather risk, and market context. Farmers can tap a quick prompt or speak in English, Bengali, or Hindi using the microphone button. When Amazon Bedrock is configured, requests route through **`askFarmForeAI`** and Bedrock's `ConverseCommand`; on static or zero-cost local setups, FarmFore falls back cleanly to a deterministic, clearly badged **`DEMO DATA`** agronomic response."

---

### Segment 6 (`2:35 – 2:55`) | AWS Amplify Gen 2 Architecture & Hosting Readiness
- **On Screen:**
  - Briefly switch to the repository editor showing:
    1. `amplify/backend.ts` (Auth, Data, `weatherRiskScheduler` every `12h`, least-privilege `bedrock:InvokeModel` IAM policy)
    2. `amplify/data/resource.ts` (6 DynamoDB/AppSync models with `allow.owner()` + `askFarmForeAI`)
    3. `src/services/amplifyConfig.ts` & `amplify.yml` (`npx ampx pipeline-deploy` + `npm run build`)
  - End on the running FarmFore app (or live URL `https://farmfore.shuvamjana1.workers.dev`).
- **Voiceover (~45 words):**
  > "Under the hood, FarmFore is structured for **AWS Amplify Gen 2** with Amazon Cognito authentication, owner-scoped AppSync and DynamoDB models, a 12-hour EventBridge weather-risk Lambda, and least-privilege Amazon Bedrock integration—ready for Amplify Hosting CI/CD. **FarmFore: Growing Today, Securing Tomorrow.**"

---

## Fallback & Error-Handling Talking Points (Keep Honest)

| Scenario | Verified App Behavior to State Accurately |
| --- | --- |
| `DATA_GOV_API_KEY` not set or no mandi records | Displays **`DEMO DATA`** sample AGMARKNET reference series (`src/services/demoData.ts`) or explicit **`UNAVAILABLE`** card (*"Market price information is currently unavailable for this location"*). |
| Open-Meteo unreachable / offline | Displays *"Live weather data is currently unavailable"* with **Retry** and **View Demo Weather (`DEMO DATA`)**, or shows cached `localStorage` snapshot banner (*"Showing saved offline snapshot from ..."*). |
| `amplify_outputs.json` / Bedrock credentials absent | `src/services/amplifyConfig.ts` reports `configured: false`; `apiClient.ts` uses in-memory/local demo mode and grounded `DEMO DATA` advice without 404/500 crashes. |
