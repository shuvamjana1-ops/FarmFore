import { GoogleGenAI } from '@google/genai';
import {
  buildGroundedDemoAdvice,
  buildLocationAwarePrompt,
} from '../../../src/features/recommendations/locationAwareAI';
import { isSupportedLanguage } from '../../../src/locales';
import {
  FARMFORE_AI_SYSTEM_PROMPT,
  invokeBedrockAdvisor,
} from '../../../src/services/bedrockService';
import type { ChatHistoryTurn, Language } from '../../../src/types';

interface AdvisorEvent {
  arguments?: {
    question?: string;
    language?: Language;
    farmContextJson?: string;
    historyJson?: string;
  };
  question?: string;
  language?: Language;
  farmContext?: Record<string, unknown>;
  history?: ChatHistoryTurn[];
}

const ALLOWED_FARM_CONTEXT_KEYS = [
  'farmerName',
  'location',
  'crop',
  'cropName',
  'landSizeAcres',
  'sowingDate',
  'season',
  'district',
  'state',
  'weatherSummary',
  'cropRisk',
  'riskLevel',
  'marketPrices',
] as const;

function sanitizeFarmContext(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const source = raw as Record<string, unknown>;
  const sanitized: Record<string, unknown> = {};
  for (const key of ALLOWED_FARM_CONTEXT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      sanitized[key] = source[key];
    }
  }
  return sanitized;
}

function sanitizeHistory(raw: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter(
      (item: unknown): item is ChatHistoryTurn =>
        typeof item === 'object' &&
        item !== null &&
        ((item as ChatHistoryTurn).role === 'user' ||
          (item as ChatHistoryTurn).role === 'assistant') &&
        typeof (item as ChatHistoryTurn).text === 'string' &&
        (item as ChatHistoryTurn).text.trim().length > 0
    )
    .slice(-6)
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 600),
    }));
}

/**
 * AWS Lambda handler for FarmFore AI Assistant (Free-Tier First).
 * 1. If AI_FREE_TIER_ONLY !== 'true' and BEDROCK_MODEL_ID is explicitly configured, invokes Amazon Bedrock.
 * 2. Otherwise, if GEMINI_API_KEY (Google AI Studio Free Tier) is configured, uses gemini-3.1-flash-lite.
 * 3. Always falls back cleanly to FarmFore's $0 location-grounded agronomic advisor inside AWS Lambda Always Free.
 */
export const handler = async (event: AdvisorEvent) => {
  const args = event.arguments ?? {};
  const question = (args.question ?? event.question ?? '').trim();
  const rawLang = args.language ?? event.language ?? 'en';
  const language: Language = isSupportedLanguage(rawLang) ? rawLang : 'en';

  if (!question || question.length > 600) {
    throw new Error('Please provide a valid farming question between 1 and 600 characters.');
  }

  let rawFarmContext: unknown = event.farmContext ?? {};
  if (args.farmContextJson) {
    try {
      rawFarmContext = JSON.parse(args.farmContextJson);
    } catch {
      rawFarmContext = {};
    }
  }
  const farmContext = sanitizeFarmContext(rawFarmContext);

  let rawHistory: unknown = event.history ?? [];
  if (args.historyJson) {
    try {
      rawHistory = JSON.parse(args.historyJson);
    } catch {
      rawHistory = [];
    }
  }
  const history = sanitizeHistory(rawHistory);

  const freeTierOnly = (process.env.AI_FREE_TIER_ONLY || 'true').toLowerCase() !== 'false';
  const configuredBedrockModel = (process.env.BEDROCK_MODEL_ID || '').trim();
  const configuredGeminiKey = (process.env.GEMINI_API_KEY || '').trim();

  // 1. Optional Amazon Bedrock (only when explicitly enabled outside strict free-tier mode)
  if (!freeTierOnly && configuredBedrockModel) {
    try {
      const result = await invokeBedrockAdvisor({
        question,
        language,
        context: farmContext,
        history,
        awsRegion: process.env.AWS_REGION,
        modelId: configuredBedrockModel,
      });
      return {
        recommendation: result.recommendation,
        provider: result.provider,
        modelUsed: result.modelUsed,
        createdAt: new Date().toISOString(),
      };
    } catch (err) {
      console.warn(
        '[FarmFore Lambda] Bedrock unavailable, falling back to free-tier advisor:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  // 2. Optional Google AI Studio Free Tier (gemini-3.1-flash-lite)
  if (configuredGeminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: configuredGeminiKey });
      const prompt = buildLocationAwarePrompt({
        question,
        language,
        context: farmContext,
      });
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          systemInstruction: FARMFORE_AI_SYSTEM_PROMPT,
        },
      });
      const answer = (response.text || '').trim();
      if (answer) {
        return {
          recommendation: answer,
          provider: 'gemini-free-tier',
          modelUsed: 'gemini-3.1-flash-lite',
          createdAt: new Date().toISOString(),
        };
      }
    } catch (err) {
      console.warn(
        '[FarmFore Lambda] Free-tier Gemini quota/error, using $0 grounded agronomic advisor:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  // 3. $0 Always-Free Location-Grounded Agronomic Advisor (runs directly inside AWS Lambda Always Free)
  const freeAdvice = buildGroundedDemoAdvice({
    question,
    language,
    context: farmContext,
  });

  return {
    recommendation: freeAdvice.recommendation,
    provider: freeAdvice.provider,
    modelUsed: freeAdvice.modelUsed,
    createdAt: new Date().toISOString(),
  };
};
