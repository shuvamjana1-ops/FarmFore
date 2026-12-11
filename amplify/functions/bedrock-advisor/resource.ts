import { defineFunction } from '@aws-amplify/backend';

/**
 * Free-Tier optimized AWS Lambda for FarmFore AI Assistant.
 * Uses 256 MB RAM and 20s timeout to stay well inside AWS Lambda Always Free (1M req + 400,000 GB-s/mo).
 *
 * Provider selection (Zero-Cost Free Tier by default):
 * - Default (BEDROCK_MODEL_ID unset): Runs FarmFore's $0 location-grounded agronomic advisor
 *   inside Lambda (0 external token charges).
 * - Optional Free Tier Gemini: Set GEMINI_API_KEY (Google AI Studio Free Tier) for generative replies
 *   with automatic fallback to the $0 grounded advisor if daily free quota is reached.
 * - Optional Amazon Bedrock: Set BEDROCK_MODEL_ID only when using AWS credits or a paid Bedrock budget.
 */
export const bedrockAdvisor = defineFunction({
  name: 'farmfore-bedrock-advisor',
  entry: './handler.ts',
  timeoutSeconds: 20,
  memoryMB: 256,
  environment: {
    AI_FREE_TIER_ONLY: process.env.AI_FREE_TIER_ONLY || 'true',
    BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || '',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  },
});
