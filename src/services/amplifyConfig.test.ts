import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmplifyConfig } from './amplifyConfig';

test('parseAmplifyConfig returns unconfigured status when no outputs or env vars exist', () => {
  const { config, status } = parseAmplifyConfig(null, {});
  assert.equal(config, null);
  assert.equal(status.configured, false);
  assert.equal(status.authEnabled, false);
  assert.equal(status.dataEnabled, false);
  assert.equal(status.source, 'none');
});

test('parseAmplifyConfig parses valid Amplify Gen 2 amplify_outputs.json for Auth and Data', () => {
  const outputs = {
    version: '1.3',
    auth: {
      aws_region: 'ap-south-1',
      user_pool_id: 'ap-south-1_ExamplePool',
      user_pool_client_id: '1exampleclientid234567890',
    },
    data: {
      aws_region: 'ap-south-1',
      url: 'https://example123.appsync-api.ap-south-1.amazonaws.com/graphql',
      default_authorization_type: 'AMAZON_COGNITO_USER_POOLS',
      authorization_types: ['AMAZON_COGNITO_USER_POOLS'],
      model_introspection: { version: 1, models: {} },
    },
  };

  const { config, status } = parseAmplifyConfig(outputs, {});
  assert.ok(config);
  assert.equal(status.configured, true);
  assert.equal(status.authEnabled, true);
  assert.equal(status.dataEnabled, true);
  assert.equal(status.hasModelIntrospection, true);
  assert.equal(status.region, 'ap-south-1');
  assert.equal(status.source, 'amplify_outputs');
});

test('parseAmplifyConfig synthesizes Amplify config from public VITE_AMPLIFY_* env variables', () => {
  const { config, status } = parseAmplifyConfig(null, {
    VITE_AMPLIFY_REGION: 'ap-south-1',
    VITE_AMPLIFY_USER_POOL_ID: 'ap-south-1_DemoPool',
    VITE_AMPLIFY_USER_POOL_CLIENT_ID: 'client123456',
    VITE_AMPLIFY_APPSYNC_URL: 'https://demo.appsync-api.ap-south-1.amazonaws.com/graphql',
  });

  assert.ok(config);
  assert.equal(status.configured, true);
  assert.equal(status.authEnabled, true);
  assert.equal(status.dataEnabled, true);
  assert.equal(status.region, 'ap-south-1');
  assert.equal(status.source, 'env');
  assert.equal(config.auth?.user_pool_id, 'ap-south-1_DemoPool');
  assert.equal(config.data?.default_authorization_type, 'AMAZON_COGNITO_USER_POOLS');
});

test('parseAmplifyConfig rejects invalid regions and non-HTTPS AppSync URLs', () => {
  const { config, status } = parseAmplifyConfig(null, {
    VITE_AMPLIFY_REGION: 'invalid region',
    VITE_AMPLIFY_USER_POOL_ID: 'pool',
    VITE_AMPLIFY_USER_POOL_CLIENT_ID: 'client',
    VITE_AMPLIFY_APPSYNC_URL: 'http://insecure.example.com/graphql',
  });

  assert.equal(config, null);
  assert.equal(status.configured, false);
  assert.equal(status.authEnabled, false);
  assert.equal(status.dataEnabled, false);
});
