# FarmFore: Bringing AI-Powered Agricultural Intelligence to India's Small Farmers

**Category:** `#social-good`  
**Tagline:** *Growing Today, Securing Tomorrow.*

---

## 1. Introduction to FarmFore

Across rural India, smallholder farmers cultivating between one and three acres form the backbone of regional food security. Yet when a sudden unseasonal rainstorm approaches or local mandi (agricultural market) prices shift overnight, the tools available to these farmers are often fragmented, overly technical, or written exclusively in English. **FarmFore** (*Moving Farming Forward*) was built to bridge that gap: a mobile-first, installable progressive web application powered by **AWS Amplify Gen 2** and **Amazon Bedrock** that turns district-level weather forecasts, transparent crop-risk rules, and local market observations into calm, plain-language daily guidance in **Bengali (বাংলা)**, **Hindi (हिन्दी)**, and **English**.

---

## 2. Why the Problem Matters

For a farmer managing a two-acre plot of tomatoes, paddy, or potatoes, every seasonal input—seed, fertilizer, pesticide spray, irrigation fuel, and hired transport to the mandi—carries immediate financial weight. Applying a foliar spray twelve hours before an unexpected 40 mm downpour does not merely waste an afternoon; it washes away money that cannot be recovered that season. Similarly, harvesting perishable vegetables without visibility into nearby mandi arrival prices frequently forces small growers to accept distress rates at the farm gate.

When digital tools present raw meteorological charts or unverified national averages without local context, farmers understandably ignore them. Useful agricultural intelligence must respect the farmer's exact district, specific crop stage, device constraints, and preferred language.

---

## 3. The Challenges Facing Small Farmers

Smallholder farmers face five interconnected barriers that FarmFore addresses directly:

1. **Unpredictable Weather & Micro-Regional Risk:** A forecast that only says "30°C and 70% humidity" does not tell a tomato grower in Purba Bardhaman whether their field faces fungal blight or waterlogging tomorrow.
2. **Limited Access to Location-Specific Market Information:** Prices in another state—or even five districts away—are unusable for a small grower who can only transport produce to local or adjacent district mandis.
3. **Difficulty Identifying Suitable Selling Windows:** Without seeing whether observed modal prices over the past week are rising, stable, or declining, timing a harvest is reduced to guesswork.
4. **Overly Complex Agricultural Advisories:** Technical agronomy bulletins filled with chemical jargon are difficult to translate into immediate morning field actions.
5. **Language and Literacy Barriers:** Many farmers are far more comfortable reading or speaking in Bengali, Hindi, or their regional mother tongue than typing complex English queries on a small phone screen.

---

## 4. Our Solution

FarmFore brings weather protection, market clarity, and local-language AI advice into a single, accessible interface designed with a high-contrast **Midnight Emerald** visual system (`#071D16` to `#D6F7E8`) for outdoor readability:

- **Official All-India Location Coverage:** Integrated with the Government of India's Local Government Directory (LGD), covering all **28 States**, **8 Union Territories**, **790 Districts**, and **7,112 Subdistricts/Blocks**.
- **Transparent Crop-Specific Risk Engine:** Evaluates 5-day Open-Meteo forecasts against deterministic thresholds for Rice (Paddy), Tomato, Potato, Onion, Wheat, Maize, Mustard, and Vegetables.
- **Location-Strict Market Intelligence & Selling-Window Analysis:** Queries verified mandi data for the farmer's selected state and district, compares minimum, maximum, and modal prices, and explains 7-day price trends without ever substituting fake prices.
- **Multilingual AI Farming Assistant with Voice Input:** Allows farmers to type or speak questions using native browser speech recognition (`bn-IN`, `hi-IN`, `en-IN`) and receive grounded, affordable field recommendations.

---

## 5. How FarmFore Works

A farmer's journey in FarmFore takes less than a minute:

1. **Onboarding & Farm Profile:** The farmer selects their preferred language (Bengali, Hindi, or English), picks their State, District, optional Subdistrict/Block, Village, and PIN code, and enters their primary crop and land size (e.g., 2.0 acres of Tomato).
2. **Bounded Coordinate Resolution:** FarmFore resolves the village or district coordinates using Open-Meteo Geocoding and verifies that the resulting latitude and longitude fall strictly within the selected Indian state's geographic bounding box.
3. **Weather & Risk Evaluation:** The platform retrieves a 5-day local forecast and runs `calculateCropRisk()`, classifying current conditions as `LOW`, `MODERATE`, or `HIGH` risk with specific field actions (such as clearing drainage channels before heavy rain or delaying fertilizer spray).
4. **Market & Selling Window Review:** The Selling tab displays observed mandi prices in the farmer's district, highlights nearby mandis in the same state, and summarizes whether the 7-day observed trend suggests selling now or monitoring over the next 3–5 days.
5. **Conversational AI Guidance:** When the farmer asks a question by text or voice, FarmFore injects their active location, crop, live weather risk, and observed market context into the prompt so the AI responds with tailored, practical advice.

---

## 6. AWS Architecture

FarmFore's cloud architecture is built on **AWS Amplify Gen 2** and serverless AWS building blocks:

- **AWS Amplify Hosting:** Delivers the React 19 + TypeScript + Vite PWA over global HTTPS with automated CI/CD via `amplify.yml`.
- **AWS Amplify Auth (Amazon Cognito):** Manages farmer registration, login, session tokens, and language preferences (`amplify/auth/resource.ts`).
- **AWS Amplify Data (AWS AppSync + Amazon DynamoDB):** Enforces strict owner-based access control (`allow.owner()`) across six data models (`Farmer`, `Farm`, `WeatherRecord`, `MarketPrice`, `AIRecommendation`, and `Notification`) in `amplify/data/resource.ts`.
- **AWS Lambda & Amazon EventBridge Scheduler:** `farmfore-weather-risk-scheduler` runs on a 6-hour EventBridge schedule (`every 6h`) to fetch Open-Meteo forecasts, execute the crop-risk engine, and generate high-priority alerts.
- **Amazon Bedrock (`@aws-sdk/client-bedrock-runtime`):** Invoked securely from the backend (`farmfore-bedrock-advisor` Lambda and `src/services/bedrockService.ts`) using the AWS SDK v3 `ConverseCommand` under a least-privilege IAM policy (`bedrock:InvokeModel`).

---

## 7. How AWS Amplify Helped Development

Adopting AWS Amplify Gen 2's TypeScript-first approach (`defineBackend`, `defineAuth`, `defineData`, `defineFunction`) allowed us to keep our infrastructure definitions in the same strongly typed repository as our frontend and domain engines. Instead of hand-writing separate CloudFormation templates for Cognito user pools, AppSync resolvers, and EventBridge cron rules, `amplify/data/resource.ts` and `amplify/functions/weather-risk-scheduler/resource.ts` express the entire data model, owner-level authorization rules, and `every 6h` schedule in concise, auditable TypeScript.

---

## 8. How Amazon Bedrock Supports Local-Language AI Advice

Agricultural advice can be actively harmful if a language model hallucinates weather forecasts, invents government subsidies, or recommends expensive chemicals. In `src/services/bedrockService.ts`, we designed a strict grounding pipeline around Amazon Bedrock's `ConverseCommand`:

- **Context Injection:** Every farmer query is paired with structured JSON containing their verified LGD State/District, crop name, 5-day forecast metrics, computed risk level, and observed mandi prices.
- **Safety System Prompt (`FARMFORE_AI_SYSTEM_PROMPT`):** Instructs the model to respond in the farmer's chosen language using everyday terms, prioritize low-cost cultural practices, never invent prices or forecasts, communicate uncertainty honestly, and refer serious pest or disease outbreaks to a qualified local Agricultural Extension Officer.
- **Resilient Offline/Demo Fallback:** When a farmer or judge explores Demo Mode without live Bedrock credentials attached, FarmFore transparently labels responses with a `DEMO DATA` provenance badge and uses a deterministic grounded advisor rather than failing or pretending to be live AI.

---

## 9. The "Aha!" Moment During Development

We experienced two pivotal engineering "aha!" moments while building and testing FarmFore:

1. **Preventing Silent Location Drift Across India's 790 Districts:** Early in development, we noticed that simple place-name geocoding for common village names could match a town with a similar name in a completely different state—or silently fall back to a state capital hundreds of kilometers away. That realization led us to import the official Government of India Local Government Directory (LGD) hierarchy (`28 States`, `8 UTs`, `790 Districts`, `7,112 Subdistricts`) along with state geographic bounding boxes (`bounds: [latMin, latMax, lonMin, lonMax]`). By validating every geocoded coordinate against the selected state's bounding box, switching from Purba Bardhaman in West Bengal to Ludhiana in Punjab or Nashik in Maharashtra immediately and accurately shifts weather coordinates, mandi lookups, and AI context.
2. **Making Static & Cloud Deployments Equally Bulletproof:** When testing our live static preview deployment (`https://farmfore.shuvamjana1.workers.dev`), we discovered that static SPA hosts return `HTTP 200 OK` with `Content-Type: text/html` (the SPA `index.html`) on `GET /api/*` requests rather than `404`. Tightening our API client (`src/services/apiClient.ts`) to inspect `Content-Type: application/json` and seamlessly transition to browser-side Open-Meteo forecasts and grounded local computation ensured that Demo Mode and onboarding work reliably on both full-stack AWS backends and static edge hosts.

> **[OPTIONAL PERSONAL NOTE — FOR AUTHOR TO CUSTOMIZE BEFORE PUBLISHING]:**  
> *If you would like to add a personal paragraph about what inspired you to choose agriculture and `#social-good` for this hackathon, replace or expand this callout box with your personal reflection.*

---

## 10. A Useful Tip & Community Resource That Helped

Two resources proved invaluable during development:
- **Government of India Local Government Directory (LGD — `lgdirectory.gov.in`) & Open-Meteo API:** Combining normalized LGD state/district codes with Open-Meteo's no-key weather forecast endpoint gave us reliable 5-day meteorological coverage across every district in India without forcing users or judges to register for paid weather API keys.
- **Tip for Amazon Bedrock Developers:** Never attempt to construct an Amazon Bedrock cross-region inference profile ID by prepending a region prefix (like `apac.` or `us.`) to a foundation model ID in code. Always accept the exact `BEDROCK_MODEL_ID` or inference profile ARN enabled in your AWS region and validate it before calling `ConverseCommand`.

---

## 11. What We Learned

- **Provenance Builds Trust:** Explicitly labelling every card with `LIVE API`, `DEMO DATA`, or `UNAVAILABLE` makes the interface far more trustworthy than hiding missing data behind synthetic numbers.
- **Voice Input Changes Accessibility:** Adding Web Speech API recognition for Bengali (`bn-IN`), Hindi (`hi-IN`), and English (`en-IN`) with an animated visual recording indicator drastically lowers the effort required for farmers to ask natural questions on mobile phones.
- **Decoupled Pure Logic Simplifies Testing:** Keeping our crop-risk engine (`riskEngine.ts`), selling-window analyzer (`sellingWindow.ts`), LGD location validator (`locationService.ts`), and Bedrock configuration validator (`bedrockService.ts`) as pure TypeScript modules allowed us to verify edge cases quickly using Node's native test runner (`tsx --test`).

---

## 12. What We Would Do Differently

If we were starting the project today, we would:
1. **Design District-Level Weather Batching First:** In our scheduled Lambda (`farmfore-weather-risk-scheduler`), grouping registered farms by rounded coordinate grid cells (`0.05° x 0.05°`) or LGD subdistrict before calling Open-Meteo would reduce external HTTP requests by an order of magnitude as the farmer base grows.
2. **Pre-Generate Audio (TTS) Advisories Early:** While we implemented multilingual speech-to-text input for asking questions, pairing Amazon Bedrock responses with Amazon Polly text-to-speech in Hindi and Bengali from day one would make the assistant even more accessible for farmers with low reading literacy.

---

## 13. Application Limitations

In the spirit of engineering transparency, current limitations include:
- **Implemented vs. Planned Features:** Full UI translation is implemented for **English**, **Bengali**, and **Hindi** (with AI prompt support for 12 Indian languages). Extending full UI localization strings to all 12 languages is planned for future releases.
- **External Market API Coverage:** Live mandi price retrieval depends on the availability of daily arrivals in the Government of India's AGMARKNET (`data.gov.in`) feed for a given district and commodity. When a district mandi has not reported recent arrivals—or when `DATA_GOV_API_KEY` is not configured in a demo environment—FarmFore transparently displays its `DEMO DATA` or `UNAVAILABLE` state rather than guessing prices.
- **Browser Speech Recognition Support:** Microphone voice input relies on the browser's Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which works best in Chromium-based browsers on Android and desktop.

---

## 14. Estimated Running Cost

FarmFore is designed to operate leanly within AWS serverless pricing (`ap-south-1` Mumbai):
- **Prototype / 100 Active Farmers:** Within the 12-month AWS Free Tier, Amplify Hosting, Cognito Auth (free up to 10,000 MAUs), AppSync, DynamoDB, Lambda, and EventBridge Scheduler cost **$0.00/month**. Amazon Bedrock usage for ~1,000 localized questions (~900 input tokens and ~250 output tokens per question) costs approximately **$1.50 to $2.15/month (~₹130–₹180/month)** depending on the selected model.
- **Community Scale / 1,000 Active Farmers:** Approximately **$16.55/month (~₹1,390/month)**, or roughly **₹1.40 per farmer per month**, protected by built-in token caps (`maxTokens: 450`), 6-turn history limits, 15-minute weather TTL caching, and per-IP rate limiting.

---

## 15. Future Roadmap

1. **Amazon Polly Voice Output:** Read AI recommendations and high-risk weather alerts aloud in Bengali, Hindi, and regional languages.
2. **SMS & WhatsApp Alert Delivery via Amazon SNS / Pinpoint:** Deliver `HIGH` severity weather alerts (such as sudden hailstorms or heavy rain before harvest) to basic feature phones even when the farmer is offline.
3. **Soil Health Card & Sowing Calendar Integration:** Allow farmers to input values from their government Soil Health Card to refine fertilizer timing recommendations.
4. **FPO (Farmer Producer Organization) Community Dashboards:** Enable local cooperatives to aggregate harvest readiness across member villages for collective mandi transport.

---

## 16. Social Impact

Smallholder farmers feed hundreds of millions of people while bearing the brunt of climate volatility and market asymmetry. By combining **AWS Amplify**, **Amazon Bedrock**, official all-India LGD district data, and transparent agronomic risk rules into an interface that speaks the farmer's language and respects their device constraints, **FarmFore** demonstrates how cloud and generative AI technologies can deliver practical, everyday resilience where it matters most—on the small family farm.
