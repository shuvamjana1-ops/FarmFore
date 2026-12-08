# AWS Agent Toolkit — Amplify Skill Workflow & Evidence Guide

**Project:** FarmFore — AI-Powered Agricultural Intelligence for Small Farmers  
**Hackathon Track:** AWS amplify your idea (`#social-good`)

> **Important Note on Integrity:**  
> Nothing in this document fabricates screenshots, installation timestamps, or fake terminal logs. Follow the step-by-step workflow below in your local IDE / terminal to install the **AWS Amplify Skill** via the **AWS Agent Toolkit**, run the documented development tasks against this repository, and capture genuine evidence for your hackathon submission.

---

## 1. Overview of Existing Amplify Gen 2 Resources in FarmFore

FarmFore is structured around the official **AWS Amplify Gen 2** TypeScript-first backend architecture located in `/amplify/`:

| File Path | Resource Purpose |
| --- | --- |
| `amplify/backend.ts` | Root `defineBackend({ auth, data, weatherRiskScheduler, bedrockAdvisor })` definition + least-privilege IAM `PolicyStatement` for `bedrock:InvokeModel`. |
| `amplify/auth/resource.ts` | `defineAuth` configuring Amazon Cognito email sign-in with mutable `preferredUsername` and `locale` attributes. |
| `amplify/data/resource.ts` | `defineData` schema defining `Farmer`, `Farm`, `WeatherRecord`, `MarketPrice`, `AIRecommendation`, `Notification`, and the authenticated `askFarmForeAI` custom query backed by `bedrockAdvisor`. |
| `amplify/functions/weather-risk-scheduler/resource.ts` | `defineFunction` configuring `farmfore-weather-risk-scheduler` on an Amazon EventBridge schedule (`every 6h`). |
| `amplify/functions/weather-risk-scheduler/handler.ts` | Lambda handler fetching 5-day Open-Meteo forecasts for registered farm coordinates and computing crop-specific risk via `calculateCropRisk()`. |
| `amplify/functions/bedrock-advisor/resource.ts` | `defineFunction` configuring `farmfore-bedrock-advisor` with `BEDROCK_MODEL_ID` environment binding. |
| `amplify/functions/bedrock-advisor/handler.ts` | Lambda handler validating farmer questions and invoking Amazon Bedrock (`@aws-sdk/client-bedrock-runtime` `ConverseCommand`). |
| `amplify.yml` | Amplify Hosting CI/CD pipeline specification running `npx ampx pipeline-deploy` for the backend and `npm run build` (`dist/`) for the Vite React frontend. |

---

## 2. Step-by-Step Procedure: Installing the AWS Amplify Skill in AWS Agent Toolkit

Perform these steps on your workstation where your AI coding assistant (e.g., Amazon Q Developer, Claude Code, Cursor, or Kiro with AWS Agent Toolkit / MCP skills) is configured:

### Step 2.1 — Install / Enable the AWS Amplify Skill
1. Open your IDE or terminal in the root of the `FarmFore` repository.
2. Install or register the AWS Amplify skill from the AWS Agent Toolkit according to your agent environment:
   - **If using AWS Agent Toolkit CLI / Skills Manager:**
     ```bash
     # Register/install the official AWS Amplify skill in your agent toolkit
     npx @aws/agent-toolkit install amplify
     # Or verify installed skills in your agent configuration:
     npx @aws/agent-toolkit list
     ```
   - **If using MCP / Agent Skill configuration (`.kiro/settings/mcp.json`, `.cursor/mcp.json`, or Claude Code skills):**
     Enable the AWS Amplify Gen 2 skill / MCP server in your agent's skill configuration file and verify its status shows **Connected / Active**.
3. **Capture Screenshot #1 (`screenshots/01-amplify-skill-installed.png`):**
   - Capture your terminal or IDE Agent Toolkit panel clearly showing the **AWS Amplify skill installed and enabled**.

---

## 3. Specific FarmFore Tasks to Perform Using the Amplify Skill

To demonstrate genuine use of the Amplify skill in building and verifying FarmFore, execute the following tasks through your Agent Toolkit with the Amplify skill active:

### Task A — Audit & Validate Amplify Gen 2 Schema and Owner Authorization
Ask the agent (with the Amplify skill invoked) to inspect `amplify/data/resource.ts` and verify:
- Owner authorization (`allow.owner()`) on `Farmer`, `Farm`, `WeatherRecord`, `AIRecommendation`, and `Notification`.
- Authenticated read access (`allow.authenticated().to(['read'])`) on `MarketPrice`.
- Function resource access (`allow.resource(weatherRiskScheduler).to(['query', 'mutate'])`) on the schema.

**Prompt to run in your Agent Toolkit:**
> *"Using the AWS Amplify skill, review `amplify/data/resource.ts` and `amplify/backend.ts` in FarmFore. Verify that all six agricultural data models enforce least-privilege authorization and that the `askFarmForeAI` query is properly wired to the `bedrockAdvisor` function."*

### Task B — Tighten Bedrock IAM Policy & Environment Configuration in `amplify/backend.ts`
Use the Amplify skill to inspect `amplify/backend.ts` and `amplify/functions/bedrock-advisor/resource.ts`, ensuring that `BEDROCK_MODEL_ID` and `AWS_REGION` are passed cleanly to the Lambda function and that `bedrock:InvokeModel` permissions follow Amplify Gen 2 CDK best practices.

**Prompt to run in your Agent Toolkit:**
> *"Using the AWS Amplify skill, check `amplify/backend.ts` and `amplify/functions/bedrock-advisor/resource.ts` and generate the Amplify Gen 2 sandbox deployment checklist for connecting Amazon Bedrock in `ap-south-1`."*

### Task C — Provision / Verify Amplify Cloud Sandbox (`npx ampx sandbox`)
With your AWS CLI credentials configured locally (`aws configure` or `aws sso login`):

```bash
# 1. Install Amplify Gen 2 backend packages if not already present in local node_modules
npm install -D @aws-amplify/backend @aws-amplify/backend-cli aws-cdk-lib constructs

# 2. Launch your isolated Amplify Gen 2 cloud sandbox
npx ampx sandbox
```
When `npx ampx sandbox` completes, it generates `amplify_outputs.json` in the project root (automatically ignored by `.gitignore` so account IDs/endpoints are not leaked).

**Capture Screenshot #2 (`screenshots/02-amplify-skill-usage-and-sandbox.png`):**
- Capture the agent conversation invoking the **AWS Amplify skill** on `amplify/data/resource.ts` or `amplify/backend.ts`, alongside the terminal output of `npx ampx sandbox` or `npx ampx pipeline-deploy`.

---

## 4. Development Workflow Summary

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Toolkit as AWS Agent Toolkit (Amplify Skill)
    participant Repo as FarmFore Repository (/amplify & /src)
    participant Sandbox as AWS Amplify Gen 2 Sandbox (ampx)
    participant Hosting as AWS Amplify Hosting CI/CD

    Dev->>Toolkit: Install & enable AWS Amplify Skill
    Dev->>Toolkit: Prompt skill to audit & refine amplify/data/resource.ts & amplify/backend.ts
    Toolkit->>Repo: Validate Cognito Auth, AppSync/DynamoDB models & Bedrock Lambda IAM policy
    Dev->>Sandbox: Run `npx ampx sandbox` to synthesize CDK stacks & generate amplify_outputs.json
    Dev->>Repo: Run `npm test`, `npm run lint`, and `npm run build`
    Dev->>Hosting: Push to GitHub -> Amplify Hosting runs `amplify.yml` (`ampx pipeline-deploy` + `vite build`)
```

---

## 5. Submission Evidence Checklist (Do Not Fabricate — Capture Real Artifacts)

Before submitting to AWS Builder Center, verify you have captured and saved the following real artifacts:

- [ ] **Skill Installation Proof (` PENDING — Requires your action `):** Screenshot or terminal log showing the AWS Amplify skill installed in your AWS Agent Toolkit environment.
- [ ] **Skill Usage Proof (` PENDING — Requires your action `):** Screenshot of your prompt and the agent's response using the Amplify skill to inspect or update `amplify/data/resource.ts`, `amplify/backend.ts`, or `amplify.yml`.
- [ ] **Sandbox / Pipeline Deployment Log (` PENDING — Requires your action `):** Terminal or AWS Amplify Console screenshot showing `npx ampx sandbox` or `npx ampx pipeline-deploy` succeeding in your AWS account.
