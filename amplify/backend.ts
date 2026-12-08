import { defineBackend } from '@aws-amplify/backend';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { weatherRiskScheduler } from './functions/weather-risk-scheduler/resource';
import { bedrockAdvisor } from './functions/bedrock-advisor/resource';

const backend = defineBackend({
  auth,
  data,
  weatherRiskScheduler,
  bedrockAdvisor,
});

// Least-privilege IAM policy allowing only Bedrock InvokeModel on foundation models
// and explicit inference profiles in AWS regions (narrow to a specific ARN in production).
backend.bedrockAdvisor.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel'],
    resources: [
      'arn:aws:bedrock:*::foundation-model/*',
      'arn:aws:bedrock:*:*:inference-profile/*',
    ],
  })
);
