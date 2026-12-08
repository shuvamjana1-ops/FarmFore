import { defineFunction } from '@aws-amplify/backend';

/**
 * Secure AWS Lambda function invoking Amazon Bedrock via IAM least-privilege role.
 * Reads BEDROCK_MODEL_ID from deployment environment configuration (set in Amplify Console
 * or sandbox env) — never hardcodes credentials or guesses inference profile IDs.
 */
export const bedrockAdvisor = defineFunction({
  name: 'farmfore-bedrock-advisor',
  entry: './handler.ts',
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    BEDROCK_MODEL_ID: process.env.BEDROCK_MODEL_ID || '',
  },
});
