import type {
  CropRiskAssessment,
  Farm,
  Farmer,
  Language,
  SellingWindowEstimate,
  WeatherSummary,
} from '../../types';
import { getLanguagePromptLabel } from '../../locales';

export type IndianAgriculturalSeason = 'Kharif' | 'Rabi' | 'Zaid';

/**
 * Determines the primary Indian agricultural cropping season from sowing date (or current date).
 * - Kharif (Monsoon): June – October
 * - Rabi (Winter): November – February
 * - Zaid (Summer): March – May
 */
export function detectIndianSeason(sowingDate?: string, referenceDate = new Date()): IndianAgriculturalSeason {
  let month = referenceDate.getMonth() + 1; // 1..12
  if (sowingDate) {
    const parsed = new Date(sowingDate);
    if (!Number.isNaN(parsed.getTime())) {
      month = parsed.getMonth() + 1;
    }
  }
  if (month >= 6 && month <= 10) return 'Kharif';
  if (month >= 11 || month <= 2) return 'Rabi';
  return 'Zaid';
}

export interface LocationAwareFarmContext {
  farmerName: string;
  location: {
    country: string;
    stateCode: string;
    stateName: string;
    districtCode: string;
    districtName: string;
    subdistrictName?: string;
    village?: string;
    pinCode?: string;
    latitude: number;
    longitude: number;
    locationSource: string;
  };
  crop: {
    cropName: string;
    landSizeAcres: number;
    sowingDate?: string;
    season: IndianAgriculturalSeason;
  };
  weatherSummary: Record<string, unknown> | string;
  cropRisk: Record<string, unknown> | string;
  marketPrices: Record<string, unknown> | string;
}

export function buildLocationAwareFarmContext(params: {
  farmer: Farmer;
  farm: Farm;
  weather: WeatherSummary | null;
  risk: CropRiskAssessment | null;
  market: SellingWindowEstimate | null;
}): LocationAwareFarmContext {
  const { farmer, farm, weather, risk, market } = params;
  const season = detectIndianSeason(farm.sowingDate);

  return {
    farmerName: farmer.name,
    location: {
      country: farmer.country || 'India',
      stateCode: farmer.stateCode || '',
      stateName: farmer.stateName || farmer.state,
      districtCode: farmer.districtCode || '',
      districtName: farmer.districtName || farmer.district,
      subdistrictName: farmer.subdistrictName || undefined,
      village: farmer.village || undefined,
      pinCode: farmer.pinCode || undefined,
      latitude: farm.latitude,
      longitude: farm.longitude,
      locationSource: farm.locationSource || 'district-geocoded',
    },
    crop: {
      cropName: farm.cropName,
      landSizeAcres: farm.landSize,
      sowingDate: farm.sowingDate || undefined,
      season,
    },
    weatherSummary: weather
      ? {
          temperatureC: weather.temperature,
          humidityPercent: weather.humidity,
          rainfallMm: weather.rainfall,
          rainfallProbabilityPercent: weather.rainfallProbability,
          windSpeedKmh: weather.windSpeed,
          recordedAt: weather.recordedAt,
          provenance: weather.provenance,
          next3Days: weather.dailyForecast.slice(0, 3),
        }
      : 'Weather unavailable',
    cropRisk: risk
      ? {
          riskLevel: risk.riskLevel,
          scoreOutOf100: risk.score,
          factors: risk.factors,
        }
      : 'Risk unavailable',
    marketPrices:
      market && market.available
        ? {
            marketName: market.marketName,
            district: market.district,
            state: market.state,
            isNearbyMarket: Boolean(market.isNearbyMarket),
            variety: market.variety,
            minPriceInrPerQuintal: market.minPrice,
            maxPriceInrPerQuintal: market.maxPrice,
            modalPriceInrPerQuintal: market.currentPrice,
            unit: market.unit,
            trendDirection: market.trendDirection,
            percentChange7d: market.percentChange7d,
            observedAt: market.observedAt,
            provenance: market.provenance,
          }
        : 'Market price information is currently unavailable for this location.',
  };
}

/**
 * Builds a strict location-aware agricultural prompt for Amazon Bedrock / Gemini.
 * Tailors advice specifically to the farmer's Indian district, state, season, crop,
 * coordinates, and supplied weather/market data without unsupported claims.
 */
export function buildLocationAwarePrompt(params: {
  question: string;
  language: Language;
  context: Record<string, unknown>;
}): string {
  const languageLabel = getLanguagePromptLabel(params.language);

  return [
    `Respond strictly in ${languageLabel}.`,
    'Tailor your advice specifically to the farmer’s exact Indian location (district, state, coordinates, season), crop, land size, sowing date, and the verified weather and market context supplied below.',
    'Do not give generic one-size-fits-all advice. Never make unsupported claims about crop suitability, guaranteed yields, or guaranteed future market prices.',
    'Keep the explanation simple, short (3 to 5 brief sentences or 3 clear numbered points), practical, and affordable for a small Indian farmer.',
    'If weather or market data is missing or marked unavailable in the JSON context, state that clearly instead of guessing.',
    `Supplied Verified Context (JSON): ${JSON.stringify(params.context)}`,
    `Farmer Question: ${params.question}`,
  ].join('\n\n');
}

export interface GroundedDemoAdviceResult {
  recommendation: string;
  provider: 'amazon-bedrock' | 'demo';
  modelUsed: string;
  provenance: 'LIVE' | 'DEMO';
}

/**
 * Strictly grounded deterministic local fallback used ONLY when neither Amazon Bedrock
 * nor Gemini API is configured or when running on a static client-side demo deployment.
 * Always tagged provenance: 'DEMO'. Never fabricates prices, forecasts, or government schemes.
 */
export function buildGroundedDemoAdvice(params: {
  question: string;
  language: Language;
  context: Record<string, unknown>;
}): GroundedDemoAdviceResult {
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
  const locationPrefixEn = locationPhrase
    ? `For your ${crop} plot in ${locationPhrase}`
    : `For your ${crop} plot`;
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
