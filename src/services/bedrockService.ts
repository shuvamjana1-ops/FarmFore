import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
} from '@aws-sdk/client-bedrock-runtime';
import { buildLocationAwarePrompt } from '../features/recommendations/locationAwareAI';
import type { ChatHistoryTurn, Language } from '../types';

export const FARMFORE_AI_SYSTEM_PROMPT = `You are FarmFore AI, a responsible agricultural information assistant for small Indian farmers.

Your mission is to help farmers understand their crop risks, weather conditions, and market information.

Use simple language.
Respond in the farmer's preferred language.
Prefer practical and affordable suggestions.
Use verified supplied data for current weather and market information.
Never invent market prices, weather forecasts, government benefits, or agricultural facts.
Clearly communicate uncertainty.
Do not guarantee harvest outcomes or future selling prices.
For serious crop disease or pest problems, recommend contacting a qualified agricultural extension officer.

Keep answers concise, friendly, and understandable.`;

export interface BedrockAdviceRequest {
  question: string;
  language: Language;
  context: Record<string, unknown>;
  history?: ChatHistoryTurn[];
  awsRegion?: string | null;
  modelId?: string | null;
}

export interface BedrockAdviceResult {
  recommendation: string;
  provider: 'amazon-bedrock' | 'demo';
  modelUsed: string;
  provenance: 'LIVE' | 'DEMO';
}

const VALID_REGION_REGEX = /^[a-z]{2}(-[a-z]+)+-\d+$/;
const VALID_MODEL_OR_PROFILE_REGEX =
  /^(arn:aws(-[a-z]+)?:bedrock:[a-z0-9-]+:\d{12}:(inference-profile|application-inference-profile)\/[a-zA-Z0-9._:-]+|[a-z0-9][a-z0-9._:-]{3,160})$/;

const clientCache = new Map<string, BedrockRuntimeClient>();

function getBedrockClient(region: string): BedrockRuntimeClient {
  let client = clientCache.get(region);
  if (!client) {
    client = new BedrockRuntimeClient({ region });
    clientCache.set(region, client);
  }
  return client;
}

/**
 * Validates that AWS_REGION and BEDROCK_MODEL_ID are explicitly configured and syntactically valid.
 * Never attempts to construct or mutate an inference profile ID from a foundation model ID.
 */
export function validateBedrockConfig(params: {
  awsRegion?: string | null;
  modelId?: string | null;
}): { valid: true; region: string; modelId: string } | { valid: false; reason: string } {
  const region = params.awsRegion?.trim() || '';
  const modelId = params.modelId?.trim() || '';

  if (!region || !VALID_REGION_REGEX.test(region)) {
    return {
      valid: false,
      reason: 'AWS_REGION is missing or invalid. Set a valid AWS region (for example: ap-south-1).',
    };
  }

  if (!modelId || !VALID_MODEL_OR_PROFILE_REGEX.test(modelId)) {
    return {
      valid: false,
      reason:
        'BEDROCK_MODEL_ID is missing or invalid. Configure the exact Amazon Bedrock foundation model ID or inference profile ID/ARN enabled in your AWS region.',
    };
  }

  return { valid: true, region, modelId };
}

export function buildGroundedFarmingPrompt(params: {
  question: string;
  language: Language;
  context: Record<string, unknown>;
}): string {
  return buildLocationAwarePrompt(params);
}

/**
 * Invokes Amazon Bedrock using AWS SDK v3 ConverseCommand.
 * Passes BEDROCK_MODEL_ID verbatim (never auto-prefixes or invents inference profile IDs).
 */
export async function invokeBedrockAdvisor(
  request: BedrockAdviceRequest
): Promise<BedrockAdviceResult> {
  const cleanQuestion = request.question.trim().slice(0, 600);
  if (!cleanQuestion) {
    throw new Error('Please enter a farming question.');
  }

  const configCheck = validateBedrockConfig({
    awsRegion: request.awsRegion ?? process.env.AWS_REGION,
    modelId: request.modelId ?? process.env.BEDROCK_MODEL_ID,
  });

  if (!configCheck.valid) {
    throw new Error(configCheck.reason);
  }

  const client = getBedrockClient(configCheck.region);

  // Convert bounded conversation history (last 6 turns max) into Bedrock Converse messages
  const priorMessages: Message[] = (request.history || [])
    .slice(-6)
    .filter((turn) => typeof turn.text === 'string' && turn.text.trim().length > 0)
    .map((turn) => ({
      role: turn.role === 'assistant' ? 'assistant' : 'user',
      content: [{ text: turn.text.trim().slice(0, 600) }],
    }));

  // Ensure Bedrock Converse message alternation starts with 'user'
  while (priorMessages.length > 0 && priorMessages[0].role !== 'user') {
    priorMessages.shift();
  }

  const userPrompt = buildGroundedFarmingPrompt({
    question: cleanQuestion,
    language: request.language,
    context: request.context,
  });

  const messages: Message[] = [
    ...priorMessages,
    {
      role: 'user',
      content: [{ text: userPrompt }],
    },
  ];

  try {
    const command = new ConverseCommand({
      modelId: configCheck.modelId,
      system: [{ text: FARMFORE_AI_SYSTEM_PROMPT }],
      messages,
      inferenceConfig: {
        maxTokens: 450,
        temperature: 0.3,
      },
    });

    const response = await client.send(command);
    const contentBlocks = response.output?.message?.content || [];
    const answer = contentBlocks
      .map((block) => ('text' in block && typeof block.text === 'string' ? block.text : ''))
      .join('\n')
      .trim();

    if (!answer) {
      throw new Error('Amazon Bedrock returned an empty response. Please try again.');
    }

    return {
      recommendation: answer,
      provider: 'amazon-bedrock',
      modelUsed: configCheck.modelId,
      provenance: 'LIVE',
    };
  } catch (err) {
    const errorName = err instanceof Error ? err.name : '';
    const errorMessage = err instanceof Error ? err.message : '';

    if (errorName === 'AccessDeniedException') {
      throw new Error(
        `Amazon Bedrock access denied in ${configCheck.region}. Verify IAM bedrock:InvokeModel permissions and model access for "${configCheck.modelId}".`
      );
    }
    if (errorName === 'ValidationException' || errorName === 'ResourceNotFoundException') {
      throw new Error(
        `Configured BEDROCK_MODEL_ID ("${configCheck.modelId}") is not valid or accessible in ${configCheck.region}. Configure an exact model ID or inference profile ID supported in this region.`
      );
    }
    if (
      errorName === 'CredentialsProviderError' ||
      errorMessage.includes('Could not load credentials')
    ) {
      throw new Error(
        'AWS credentials are not configured on this server. Attach an IAM role or configure AWS credentials in server environment.'
      );
    }
    throw err;
  }
}

/**
 * Strictly grounded deterministic local fallback used ONLY when neither Amazon Bedrock
 * nor Gemini API is configured in local preview. Always tagged provenance: 'DEMO'.
 * Never fabricates prices, forecasts, or government schemes.
 */
export function buildGroundedDemoAdvice(params: {
  question: string;
  language: Language;
  context: Record<string, unknown>;
}): BedrockAdviceResult {
  const cropObj = params.context.crop as { cropName?: string; season?: string } | undefined;
  const locObj = params.context.location as
    | { districtName?: string; stateName?: string; village?: string }
    | undefined;
  const crop =
    cropObj?.cropName ||
    (typeof params.context.cropName === 'string' ? params.context.cropName : 'crop');
  const season = cropObj?.season || '';
  const district =
    locObj?.districtName ||
    (typeof params.context.district === 'string' ? params.context.district : '');
  const state =
    locObj?.stateName || (typeof params.context.state === 'string' ? params.context.state : '');
  const locationPhrase = [district, state].filter(Boolean).join(', ');
  const locationPrefixEn = locationPhrase ? `For your ${crop} plot in ${locationPhrase}` : `For your ${crop} plot`;
  const seasonSuffixEn = season ? ` (${season} season)` : '';

  const riskObj = params.context.cropRisk as { riskLevel?: string } | undefined;
  const riskLevel =
    riskObj?.riskLevel ||
    (typeof params.context.riskLevel === 'string' ? params.context.riskLevel : 'MODERATE');

  const marketObj = params.context.marketPrices as
    | {
        observedPriceInrPerQuintal?: number;
        modalPriceInrPerQuintal?: number;
        marketName?: string;
        trendDirection?: string;
      }
    | string
    | undefined;

  const modalPrice =
    typeof marketObj === 'object' && marketObj !== null
      ? marketObj.modalPriceInrPerQuintal ?? marketObj.observedPriceInrPerQuintal
      : undefined;
  const hasMarket = typeof modalPrice === 'number';
  const lowerQ = params.question.toLowerCase();
  const isMarketQ =
    lowerQ.includes('sell') ||
    lowerQ.includes('price') ||
    lowerQ.includes('mandi') ||
    lowerQ.includes('বিক্রি') ||
    lowerQ.includes('দাম') ||
    lowerQ.includes('बेच') ||
    lowerQ.includes('भाव');

  const isDiseaseQ =
    lowerQ.includes('pest') ||
    lowerQ.includes('disease') ||
    lowerQ.includes('insect') ||
    lowerQ.includes('পোকা') ||
    lowerQ.includes('রোগ') ||
    lowerQ.includes('कीट') ||
    lowerQ.includes('रोग');

  let recommendation: string;

  if (params.language === 'bn') {
    const locBn = locationPhrase ? `${locationPhrase} এলাকার ` : '';
    if (isDiseaseQ) {
      recommendation = `${locBn}আপনার ${crop} ক্ষেতে সকালবেলা পাতার নিচে দাগ বা পোকার লক্ষণ পরীক্ষা করুন। ভারী বৃষ্টির আগে স্প্রে করা এড়িয়ে চলুন। যদি রোগ বা পোকার আক্রমণ বেশি মনে হয়, অনুগ্রহ করে স্থানীয় কৃষি সম্প্রসারণ আধিকারিকের (Agricultural Extension Officer) পরামর্শ নিন। (ডেমো অফলাইন সহায়ক — লাইভ AI এর জন্য Amazon Bedrock যুক্ত করুন।)`;
    } else if (isMarketQ && hasMarket && typeof marketObj === 'object') {
      recommendation = `উপলব্ধ তথ্য অনুযায়ী ${marketObj.marketName || 'স্থানীয় মান্ডি'}-তে ${crop}-এর পর্যবেক্ষিত দর ₹${modalPrice} প্রতি কুইন্টাল। বাজার দর পরিবর্তনশীল এবং ভবিষ্যতের দামের কোনো নিশ্চয়তা নেই। বিক্রির আগে আশেপাশের মান্ডির দর ও ফসলের মান যাচাই করুন। (ডেমো অফলাইন সহায়ক)`;
    } else if (isMarketQ) {
      recommendation = `এই মুহূর্তে ${locBn}${crop} ফসলের জন্য যাচাইকৃত বাজার দর পাওয়া যায়নি। অনুগ্রহ করে ফসল নেওয়ার আগে সরাসরি নিকটবর্তী মান্ডিতে দর জেনে নিন। (ডেমো অফলাইন সহায়ক)`;
    } else if (riskLevel === 'HIGH') {
      recommendation = `বর্তমান পূর্বাভাস অনুযায়ী ${locBn}আপনার ${crop} ফসলে উচ্চ আবহাওয়া ঝুঁকি রয়েছে। আজই ক্ষেতের জল নিকাশি নালা পরিষ্কার রাখুন এবং ভারী বৃষ্টির আগে সার বা স্প্রে দেবেন না। আবহাওয়ার পূর্বাভাস অনুমান মাত্র—প্রতিদিন সকালে ক্ষেত পরিদর্শন করুন। (ডেমো অফলাইন সহায়ক)`;
    } else {
      recommendation = `বর্তমান তথ্য অনুযায়ী ${locBn}আপনার ${crop} ক্ষেতে নিয়মিত নিড়ানি ও সময়মতো সেচ চালিয়ে যান। সকালবেলা মাটির আর্দ্রতা ও পাতার অবস্থা দেখুন এবং প্রতিদিন ৫ দিনের পূর্বাভাস খেয়াল রাখুন। (ডেমো অফলাইন সহায়ক)`;
    }
  } else if (params.language === 'hi') {
    const locHi = locationPhrase ? `${locationPhrase} क्षेत्र में ` : '';
    if (isDiseaseQ) {
      recommendation = `${locHi}सुबह अपनी ${crop} फसल की निचली पत्तियों पर दाग या कीट के लक्षण जांचें। तेज बारिश से पहले छिड़काव न करें। यदि रोग या कीट गंभीर लगे, तो कृपया अपने नजदीकी कृषि विस्तार अधिकारी (Agricultural Extension Officer) से संपर्क करें। (डेमो ऑफलाइन सहायक — लाइव AI के लिए Amazon Bedrock जोड़ें।)`;
    } else if (isMarketQ && hasMarket && typeof marketObj === 'object') {
      recommendation = `उपलब्ध डेटा के अनुसार ${marketObj.marketName || 'स्थानीय मंडी'} में ${crop} का दर्ज भाव ₹${modalPrice} प्रति क्विंटल है। यह केवल हालिया जानकारी है और भविष्य के भाव की गारंटी नहीं है। बेचने से पहले मंडी भाव और उपज की गुणवत्ता जांच लें। (डेमो ऑफलाइन सहायक)`;
    } else if (isMarketQ) {
      recommendation = `अभी ${locHi}आपकी ${crop} फसल के लिए सत्यापित मंडी भाव उपलब्ध नहीं हैं। उपज ले जाने से पहले अपनी नजदीकी मंडी में ताज़ा भाव की पुष्टि करें। (डेमो ऑफलाइन सहायक)`;
    } else if (riskLevel === 'HIGH') {
      recommendation = `मौजूदा पूर्वानुमान के अनुसार ${locHi}आपकी ${crop} फसल में उच्च मौसम जोखिम है। आज ही खेत की जल निकासी नालियां साफ कर लें और तेज बारिश से पहले खाद या छिड़काव न करें। मौसम पूर्वानुमान एक अनुमान है—रोज़ खेत की जांच करें। (डेमो ऑफलाइन सहायक)`;
    } else {
      recommendation = `वर्तमान जानकारी के अनुसार ${locHi}अपनी ${crop} फसल में नियमित निराई और संतुलित सिंचाई जारी रखें। सुबह मिट्टी की नमी और पत्तियों की जांच करें तथा रोज़ 5 दिन का मौसम देखें। (डेमो ऑफलाइन सहायक)`;
    }
  } else {
    if (isDiseaseQ) {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}, inspect the undersides of leaves early in the morning for spots or insects, and avoid spraying right before heavy rain. If disease or pest damage looks serious or spreads quickly, please contact a qualified local agricultural extension officer for safe treatment advice. (Demo offline fallback — configure Amazon Bedrock for live AI.)`;
    } else if (isMarketQ && hasMarket && typeof marketObj === 'object') {
      recommendation = `${locationPrefixEn}, ${crop} was recently observed at ₹${modalPrice}/quintal in ${marketObj.marketName || 'your local mandi'} (trend: ${marketObj.trendDirection || 'observed'}). Prices change daily and future selling rates are never guaranteed—check crop firmness and compare nearby mandis before transport. (Demo offline fallback)`;
    } else if (isMarketQ) {
      recommendation = `Market price information is currently unavailable for ${crop}${locationPhrase ? ` in ${locationPhrase}` : ''}. Please confirm today's arrival rate at your nearest mandi before harvesting or booking transport. (Demo offline fallback)`;
    } else if (riskLevel === 'HIGH') {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}, current supplied weather shows a HIGH risk alert. Clear blocked drainage channels today, avoid spraying fertilizer before heavy rain, and check your field each morning since forecasts are estimates and cannot guarantee outcomes. (Demo offline fallback)`;
    } else {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}, current weather conditions look manageable. Continue regular weeding, check soil moisture 5 cm deep in the morning, and review the 5-day forecast daily for sudden shifts. (Demo offline fallback)`;
    }
  }

  return {
    recommendation,
    provider: 'demo',
    modelUsed: 'grounded-offline-fallback',
    provenance: 'DEMO',
  };
}
