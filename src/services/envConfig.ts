import crypto from 'node:crypto';
import type { ServerConfigStatus } from '../types';

export interface ValidatedServerEnv {
  awsRegion: string | null;
  bedrockModelId: string | null;
  hasAwsCredentials: boolean;
  dataGovApiKey: string | null;
  geminiApiKey: string | null;
  sessionSecret: string;
  sessionSecretIsEphemeral: boolean;
  status: ServerConfigStatus;
}

const AWS_REGION_PATTERN = /^[a-z]{2}(-[a-z]+)+-\d+$/;
// Accepts AWS Bedrock foundation model IDs (e.g. amazon.nova-micro-v1:0, anthropic.claude-...)
// OR explicit inference profile IDs / ARNs provided directly by the operator.
// Never constructs or mutates an inference profile ID from a model ID.
const BEDROCK_IDENTIFIER_PATTERN =
  /^(arn:aws(-[a-z]+)?:bedrock:[a-z0-9-]+:\d{12}:(inference-profile|application-inference-profile)\/[a-zA-Z0-9._:-]+|[a-z0-9][a-z0-9._:-]{3,160})$/;

/**
 * Validates server-only environment configuration safely at startup.
 * Never logs or exposes secret values, and never fabricates API credentials.
 */
export function validateServerEnv(env: NodeJS.ProcessEnv = process.env): ValidatedServerEnv {
  const warnings: string[] = [];

  const rawRegion = env.AWS_REGION?.trim() || '';
  const awsRegion = rawRegion && AWS_REGION_PATTERN.test(rawRegion) ? rawRegion : null;
  if (rawRegion && !awsRegion) {
    warnings.push(
      'AWS_REGION has an invalid format (expected e.g. ap-south-1 or us-east-1). Amazon Bedrock calls are disabled until corrected.'
    );
  } else if (!rawRegion) {
    warnings.push(
      'AWS_REGION is not set. Configure AWS_REGION in server environment for Amazon Bedrock production deployment.'
    );
  }

  const rawModelId = env.BEDROCK_MODEL_ID?.trim() || '';
  const bedrockModelId =
    rawModelId && BEDROCK_IDENTIFIER_PATTERN.test(rawModelId) ? rawModelId : null;
  if (rawModelId && !bedrockModelId) {
    warnings.push(
      'BEDROCK_MODEL_ID format is invalid. Provide the exact foundation model ID or inference profile ID/ARN available in your AWS_REGION.'
    );
  } else if (!rawModelId) {
    warnings.push(
      'BEDROCK_MODEL_ID is not set. Set an exact Bedrock model ID or inference profile ID accessible in your configured AWS_REGION.'
    );
  }

  const hasAwsCredentials = Boolean(
    (env.AWS_ACCESS_KEY_ID?.trim() && env.AWS_SECRET_ACCESS_KEY?.trim()) ||
      env.AWS_PROFILE?.trim() ||
      env.AWS_EXECUTION_ENV?.trim() ||
      env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI?.trim() ||
      env.AWS_WEB_IDENTITY_TOKEN_FILE?.trim()
  );

  if (awsRegion && bedrockModelId && !hasAwsCredentials) {
    warnings.push(
      'AWS credentials or IAM role not detected in this runtime. Bedrock AI will fall back to local prototyping or clearly labelled Demo Mode.'
    );
  }

  const dataGovApiKey = env.DATA_GOV_API_KEY?.trim() || null;
  if (!dataGovApiKey) {
    warnings.push(
      'DATA_GOV_API_KEY is not set. Market Intelligence will use clearly labelled DEMO DATA until configured.'
    );
  }

  const geminiApiKey = env.GEMINI_API_KEY?.trim() || null;

  const rawSessionSecret = env.SESSION_SECRET?.trim() || '';
  let sessionSecret: string;
  let sessionSecretIsEphemeral = false;
  if (rawSessionSecret.length >= 32) {
    sessionSecret = rawSessionSecret;
  } else {
    if (rawSessionSecret.length > 0) {
      warnings.push(
        'SESSION_SECRET is shorter than 32 characters. Using a secure ephemeral 256-bit secret for this process.'
      );
    } else {
      warnings.push(
        'SESSION_SECRET is not set. Using a secure ephemeral in-memory secret (sessions reset on server restart).'
      );
    }
    sessionSecret = crypto.randomBytes(32).toString('hex');
    sessionSecretIsEphemeral = true;
  }

  const bedrockConfigured = Boolean(awsRegion && bedrockModelId && hasAwsCredentials);

  return {
    awsRegion,
    bedrockModelId,
    hasAwsCredentials,
    dataGovApiKey,
    geminiApiKey,
    sessionSecret,
    sessionSecretIsEphemeral,
    status: {
      awsRegion,
      bedrockConfigured,
      bedrockModelConfigured: Boolean(bedrockModelId),
      geminiConfigured: Boolean(geminiApiKey),
      marketLiveConfigured: Boolean(dataGovApiKey),
      sessionSecretConfigured: !sessionSecretIsEphemeral,
      warnings,
    },
  };
}
