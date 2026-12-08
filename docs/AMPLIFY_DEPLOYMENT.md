# FarmFore — AWS Amplify Hosting & Gen 2 Deployment Guide

This guide covers deploying **FarmFore** to **AWS Amplify Hosting** using the repository's verified `amplify.yml` configuration, React 19 + Vite 8 build pipeline, and AWS Amplify Gen 2 backend definitions (`/amplify/`).

---

## 1. Pre-Deployment Verification Checklist

Before connecting the repository to AWS Amplify Hosting, verify that all checks pass locally:

```bash
# 1. Install exact dependencies
npm install

# 2. Run all 6 unit test suites (Risk Engine, Market Selling Window, Bedrock Service, India LGD Location, Speech Recognition, Routing)
npm test

# 3. Run TypeScript compiler verification
npm run lint

# 4. Run production Vite build (outputs static bundle to dist/)
npm run build
```

Verified build parameters from `package.json` and `vite.config.ts`:
- **Framework:** React 19 + TypeScript + Vite 8 (`vite-plugin-pwa` enabled)
- **Build Command:** `npm run build`
- **Build Output Directory (`baseDirectory`):** `dist`
- **Node.js Version:** Node.js 20.x or 22.x (recommended in Amplify Hosting build image settings)

---

## 2. `amplify.yml` Build Specification

The root `amplify.yml` file is pre-configured for AWS Amplify Gen 2 full-stack CI/CD:

```yaml
version: 1
backend:
  phases:
    build:
      commands:
        - npm ci --cache .npm --prefer-offline
        - npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID
frontend:
  phases:
    preBuild:
      commands:
        - npm ci --cache .npm --prefer-offline
    build:
      commands:
        - npm run lint
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - .npm/**/*
      - node_modules/**/*
```

> **Frontend-Only / Static Hosting Note:**  
> If you deploy FarmFore as a **frontend-only web app** on AWS Amplify Hosting before enabling the Gen 2 backend (`@aws-amplify/backend-cli`), remove or comment out the `backend:` section in `amplify.yml`. FarmFore's `src/services/apiClient.ts` automatically detects static SPA hosts and seamlessly runs live Open-Meteo weather forecasts, official LGD location resolution, and grounded demo/offline intelligence in the browser without 405/500 crashes.

---

## 3. Step-by-Step Deployment in AWS Amplify Console

### Step 1: Connect GitHub Repository
1. Sign in to the **AWS Management Console** and open **AWS Amplify** in your target region (recommended: `ap-south-1` Mumbai for lowest latency in India).
2. Click **Create new app** -> select **GitHub**.
3. Authorize AWS Amplify to access your GitHub account and select your **FarmFore** repository and production branch (e.g., `main`).

### Step 2: Configure Build & Environment Variables
1. Amplify automatically detects `amplify.yml` in the root directory.
2. Expand **Advanced settings** -> **Environment variables** and configure:

| Variable Name | Example / Value | Description |
| --- | --- | --- |
| `AWS_REGION` | `ap-south-1` | AWS region where Amazon Bedrock model access is enabled. |
| `BEDROCK_MODEL_ID` | *(Exact Model ID or Inference Profile ARN)* | Exact foundation model ID or inference profile ID enabled in your region. Never expose in `VITE_*`. |
| `DATA_GOV_API_KEY` | *(Optional data.gov.in API Key)* | Fetches live AGMARKNET mandi prices (`9ef84268-d588-465a-a308-a864a43d0070`). Falls back to labelled `DEMO DATA` when omitted. |
| `SESSION_SECRET` | *(32+ random characters)* | Used by full-stack server sessions. |
| `APP_URL` | `https://<branch>.<app-id>.amplifyapp.com` | Your public Amplify production URL. |

3. Set the Node.js build image version to **Node.js 20** or **Node.js 22** if your account defaults to an older Node image.

### Step 3: Configure SPA Rewrite Rules (Client-Side Routing)
Because FarmFore uses clean pathname routing (`/`, `/auth`, `/dashboard`, `/weather`, `/market`, `/ai-assistant`, `/about`, `/help`, `/contact`, `/privacy`, `/terms`), configure a Single-Page Application (SPA) rewrite rule in the Amplify Console:

1. In the AWS Amplify Console left sidebar, navigate to **Hosting** -> **Rewrites and redirects**.
2. Click **Manage redirects** and add the standard Amplify SPA rule:
   - **Source address:** `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp|xml|webmanifest)$)([^.]+$)/>`
   - **Target address:** `/index.html`
   - **Type:** `200 (Rewrite)`

### Step 4: Verify HTTPS & Production Deployment
1. Once the build status shows **Deployed**, AWS Amplify automatically provisions an **HTTPS (`*.amplifyapp.com`)** SSL/TLS certificate managed by Amazon CloudFront.
2. Open the public `https://<branch>.<app-id>.amplifyapp.com` URL and verify:
   - Padlock / HTTPS certificate is valid.
   - Deep links (such as `/weather` or `/ai-assistant`) load directly without returning a 404 XML error.
   - Clicking **Try Sample Farmer Demo** opens the dashboard with 5-day weather forecasts, crop risk alerts, mandi selling window guidance, and multilingual AI advice.

---

## 4. AWS Amplify Free Tier Limits & Cost Awareness

Do **not** assume all AWS usage is perpetually free. Be aware of the official AWS Free Tier boundaries:

- **AWS Amplify Hosting (12-Month Free Tier for New AWS Accounts):**
  - Build & Deploy: **1,000 build minutes/month** free (then $0.01 per build minute).
  - Hosting Storage: **5 GB/month** free (then $0.023 per GB/month).
  - Data Transfer Out (Served): **15 GB/month** free (then $0.15 per GB).
- **Amazon Bedrock (Never Part of Free Tier unless using promotional credits):**
  - Billed strictly per 1,000 input tokens and 1,000 output tokens based on the chosen foundation model.
  - FarmFore caps `maxTokens: 450` and conversation history to 6 turns in `src/services/bedrockService.ts` to prevent runaway token bills.
- **Amazon Cognito (Amplify Auth):**
  - Free tier covers **10,000 Monthly Active Users (MAUs)** on Cognito Lite/Essentials tiers.
- **AWS Lambda & EventBridge Scheduler:**
  - AWS Lambda includes **1,000,000 free requests/month** and **400,000 GB-seconds** of compute per month.
  - EventBridge Scheduler includes **14,000,000 free invocations/month**.

See [`docs/COST_ESTIMATION.md`](./COST_ESTIMATION.md) for full monthly cost breakdowns.

---

## 5. Troubleshooting Common Deployment Issues

| Symptom | Root Cause | Solution |
| --- | --- | --- |
| Refreshing `/dashboard` or `/weather` returns 404 Not Found on Amplify | Missing SPA 200 rewrite rule in Amplify Console | Add the regex rewrite rule mapping non-asset routes to `/index.html` (`200 Rewrite`) under **Hosting -> Rewrites and redirects**. |
| `npx ampx pipeline-deploy` fails during backend phase | Amplify service role missing IAM permissions or `@aws-amplify/backend-cli` not installed | Either attach the `AdministratorAccess-Amplify` managed role to your Amplify app or run frontend-only build while testing static hosting. |
| `AccessDeniedException` when calling Amazon Bedrock | Model access not enabled in `AWS_REGION` or IAM role missing `bedrock:InvokeModel` | Enable model access in the Amazon Bedrock console in `ap-south-1` and verify `BEDROCK_MODEL_ID` matches the exact model or inference profile ID. |
