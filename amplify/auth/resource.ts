import { defineAuth } from '@aws-amplify/backend';

/**
 * FarmFore Production Authentication (AWS Amplify Gen 2 / Amazon Cognito).
 * Farmers sign up and sign in via email/password with self-service profile attributes.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  userAttributes: {
    preferredUsername: {
      required: false,
      mutable: true,
    },
    locale: {
      required: false,
      mutable: true,
    },
  },
});
