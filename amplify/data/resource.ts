import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { bedrockAdvisor } from '../functions/bedrock-advisor/resource';
import { weatherRiskScheduler } from '../functions/weather-risk-scheduler/resource';

/**
 * FarmFore Production Data Schema (AWS Amplify Data / DynamoDB + AppSync).
 * Enforces owner-based access control so each farmer can only access their private records.
 * MarketPrice is readable by authenticated farmers and updated by scheduled backend jobs.
 */
const LANGUAGE_ENUM = [
  'en',
  'bn',
  'hi',
  'mr',
  'ta',
  'te',
  'kn',
  'ml',
  'gu',
  'pa',
  'or',
  'as',
] as const;

const schema = a
  .schema({
    Farmer: a
      .model({
        name: a.string().required(),
        email: a.email().required(),
        preferredLanguage: a.enum(LANGUAGE_ENUM),
        country: a.string().default('India'),
        stateCode: a.string().required(),
        stateName: a.string().required(),
        districtCode: a.string().required(),
        districtName: a.string().required(),
        subdistrictCode: a.string(),
        subdistrictName: a.string(),
        village: a.string(),
        pinCode: a.string(),
        createdAt: a.datetime().required(),
        farms: a.hasMany('Farm', 'farmerId'),
        recommendations: a.hasMany('AIRecommendation', 'farmerId'),
        notifications: a.hasMany('Notification', 'farmerId'),
      })
      .authorization((allow) => [allow.owner()]),

    Farm: a
      .model({
        farmerId: a.id().required(),
        farmer: a.belongsTo('Farmer', 'farmerId'),
        cropName: a.string().required(),
        landSize: a.float().required(),
        sowingDate: a.date(),
        latitude: a.float().required(),
        longitude: a.float().required(),
        locationSource: a.string().required(),
        createdAt: a.datetime().required(),
        weatherRecords: a.hasMany('WeatherRecord', 'farmId'),
        recommendations: a.hasMany('AIRecommendation', 'farmId'),
      })
      .authorization((allow) => [allow.owner()]),

    WeatherRecord: a
      .model({
        farmId: a.id().required(),
        farm: a.belongsTo('Farm', 'farmId'),
        temperature: a.float().required(),
        humidity: a.float().required(),
        rainfall: a.float().required(),
        rainfallProbability: a.float(),
        windSpeed: a.float().required(),
        riskLevel: a.enum(['LOW', 'MODERATE', 'HIGH']),
        riskExplanation: a.string().required(),
        recordedAt: a.datetime().required(),
      })
      .authorization((allow) => [allow.owner()]),

    MarketPrice: a
      .model({
        cropName: a.string().required(),
        variety: a.string(),
        marketName: a.string().required(),
        district: a.string().required(),
        state: a.string().required(),
        price: a.float().required(),
        minPrice: a.float(),
        maxPrice: a.float(),
        unit: a.string().required(),
        observedAt: a.datetime().required(),
        source: a.string().required(),
      })
      .authorization((allow) => [allow.authenticated().to(['read'])]),

    AIRecommendation: a
      .model({
        farmerId: a.id().required(),
        farmer: a.belongsTo('Farmer', 'farmerId'),
        farmId: a.id().required(),
        farm: a.belongsTo('Farm', 'farmId'),
        recommendation: a.string().required(),
        language: a.enum(LANGUAGE_ENUM),
        category: a.enum(['WEATHER', 'MARKET', 'CROP_CARE', 'GENERAL']),
        createdAt: a.datetime().required(),
      })
      .authorization((allow) => [allow.owner()]),

    Notification: a
      .model({
        farmerId: a.id().required(),
        farmer: a.belongsTo('Farmer', 'farmerId'),
        title: a.string().required(),
        message: a.string().required(),
        severity: a.enum(['INFO', 'WARNING', 'HIGH']),
        createdAt: a.datetime().required(),
        readStatus: a.boolean().default(false),
      })
      .authorization((allow) => [allow.owner()]),

    // Authenticated GraphQL Query invoking Amazon Bedrock securely via Lambda
    askFarmForeAI: a
      .query()
      .arguments({
        question: a.string().required(),
        language: a.enum(LANGUAGE_ENUM),
        farmContextJson: a.string(),
        historyJson: a.string(),
      })
      .returns(
        a.customType({
          recommendation: a.string().required(),
          provider: a.string().required(),
          modelUsed: a.string().required(),
          createdAt: a.datetime().required(),
        })
      )
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(bedrockAdvisor)),
  })
  .authorization((allow) => [allow.resource(weatherRiskScheduler).to(['query', 'mutate'])]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
