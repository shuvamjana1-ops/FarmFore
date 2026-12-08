import { isSupportedLanguage } from '../../../src/locales';
import { invokeBedrockAdvisor } from '../../../src/services/bedrockService';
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

/**
 * AWS Lambda handler for FarmFore AI Assistant (Amazon Bedrock via AWS SDK v3).
 * Supports both Amplify GraphQL custom query invocation (event.arguments)
 * and direct Lambda invocation payloads.
 */
export const handler = async (event: AdvisorEvent) => {
  const args = event.arguments ?? {};
  const question = (args.question ?? event.question ?? '').trim();
  const rawLang = args.language ?? event.language ?? 'en';
  const language: Language = isSupportedLanguage(rawLang) ? rawLang : 'en';

  if (!question || question.length > 600) {
    throw new Error('Please provide a valid farming question between 1 and 600 characters.');
  }

  let farmContext: Record<string, unknown> = {};
  const rawContext =
    args.farmContextJson
      ? (() => {
          try {
            const parsed = JSON.parse(args.farmContextJson);
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
              ? (parsed as Record<string, unknown>)
              : {};
          } catch {
            return {};
          }
        })()
      : event.farmContext && typeof event.farmContext === 'object' && !Array.isArray(event.farmContext)
        ? event.farmContext
        : {};

  for (const allowedKey of [
    'cropName',
    'crop',
    'location',
    'weather',
    'cropRisk',
    'marketPrices',
    'district',
    'state',
    'riskLevel',
  ]) {
    if (allowedKey in rawContext) {
      farmContext[allowedKey] = rawContext[allowedKey];
    }
  }

  let rawHistory: unknown[] = Array.isArray(event.history) ? event.history : [];
  if (args.historyJson) {
    try {
      const parsed = JSON.parse(args.historyJson);
      if (Array.isArray(parsed)) {
        rawHistory = parsed;
      }
    } catch {
      rawHistory = [];
    }
  }

  const history: ChatHistoryTurn[] = rawHistory
    .slice(-6)
    .filter(
      (item): item is ChatHistoryTurn =>
        typeof item === 'object' &&
        item !== null &&
        ((item as ChatHistoryTurn).role === 'user' || (item as ChatHistoryTurn).role === 'assistant') &&
        typeof (item as ChatHistoryTurn).text === 'string'
    )
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 600),
    }));

  const result = await invokeBedrockAdvisor({
    question,
    language,
    context: farmContext,
    history,
    awsRegion: process.env.AWS_REGION,
    modelId: process.env.BEDROCK_MODEL_ID,
  });

  return {
    recommendation: result.recommendation,
    provider: result.provider,
    modelUsed: result.modelUsed,
    createdAt: new Date().toISOString(),
  };
};
