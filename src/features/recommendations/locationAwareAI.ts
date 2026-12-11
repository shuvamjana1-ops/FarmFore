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

  const weatherObj = params.context.weatherSummary as
    | {
        temperatureC?: number;
        humidityPercent?: number;
        rainfallMm?: number;
        rainfallProbabilityPercent?: number;
      }
    | string
    | undefined;
  const tempC =
    typeof weatherObj === 'object' && weatherObj !== null && typeof weatherObj.temperatureC === 'number'
      ? Math.round(weatherObj.temperatureC)
      : null;
  const rainProb =
    typeof weatherObj === 'object' &&
    weatherObj !== null &&
    typeof weatherObj.rainfallProbabilityPercent === 'number'
      ? Math.round(weatherObj.rainfallProbabilityPercent)
      : null;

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

  const isSprayOrFertilizerQ =
    lowerQ.includes('spray') ||
    lowerQ.includes('fertilizer') ||
    lowerQ.includes('urea') ||
    lowerQ.includes('স্প্রে') ||
    lowerQ.includes('সার') ||
    lowerQ.includes('छिड़काव') ||
    lowerQ.includes('खाद');

  const isIrrigationOrHeatQ =
    lowerQ.includes('water') ||
    lowerQ.includes('irrigat') ||
    lowerQ.includes('heat') ||
    lowerQ.includes('সেচ') ||
    lowerQ.includes('জল') ||
    lowerQ.includes('सिंचाई') ||
    lowerQ.includes('गर्मी');

  let recommendation: string;

  if (params.language === 'bn') {
    const locBn = locationPhrase ? `${locationPhrase} এলাকার ` : '';
    const tempNoteBn = tempC !== null ? ` (বর্তমান তাপমাত্রা ~${tempC}°C)` : '';
    const rainNoteBn = rainProb !== null ? ` বৃষ্টির সম্ভাবনা প্রায় ${rainProb}%।` : '';
    if (isDiseaseQ) {
      recommendation = `${locBn}আপনার ${crop} ক্ষেতে সকালবেলা পাতার নিচে দাগ বা পোকার লক্ষণ পরীক্ষা করুন। ভারী বৃষ্টির আগে স্প্রে করা এড়িয়ে চলুন। যদি রোগ বা পোকার আক্রমণ বেশি মনে হয়, অনুগ্রহ করে স্থানীয় কৃষি সম্প্রসারণ আধিকারিকের (Agricultural Extension Officer) পরামর্শ নিন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    } else if (isMarketQ && hasMarket && typeof marketObj === 'object') {
      recommendation = `উপলব্ধ তথ্য অনুযায়ী ${marketObj.marketName || 'স্থানীয় মান্ডি'}-তে ${crop}-এর পর্যবেক্ষিত দর ₹${modalPrice} প্রতি কুইন্টাল। বাজার দর পরিবর্তনশীল এবং ভবিষ্যতের দামের কোনো নিশ্চয়তা নেই। বিক্রির আগে আশেপাশের মান্ডির দর ও ফসলের মান যাচাই করুন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    } else if (isMarketQ) {
      recommendation = `এই মুহূর্তে ${locBn}${crop} ফসলের জন্য যাচাইকৃত বাজার দর পাওয়া যায়নি। অনুগ্রহ করে ফসল নেওয়ার আগে সরাসরি নিকটবর্তী মান্ডিতে দর জেনে নিন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    } else if (isSprayOrFertilizerQ) {
      recommendation = `${locBn}আপনার ${crop} ক্ষেতে${tempNoteBn}${rainNoteBn} বৃষ্টির সম্ভাবনা বেশি থাকলে আজ সার বা স্প্রে দেওয়া স্থগিত রাখুন যাতে ওষুধ ধুয়ে নষ্ট না হয়। আকাশ পরিষ্কার থাকলে সকাল বা বিকেলের ঠান্ডা সময়ে পরিমিত মাত্রায় প্রয়োগ করুন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    } else if (isIrrigationOrHeatQ) {
      recommendation = `${locBn}আপনার ${crop} ক্ষেতে${tempNoteBn} মাটির ৫ সেমি নিচে আর্দ্রতা পরীক্ষা করে তবেই সেচ দিন। দুপুরের রোদে সেচ না দিয়ে ভোর বা সন্ধ্যায় হালকা সেচ দিন এবং গোড়ায় খড় বা শুকনো পাতার মালচিং ব্যবহার করুন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    } else if (riskLevel === 'HIGH') {
      recommendation = `বর্তমান পূর্বাভাস অনুযায়ী ${locBn}আপনার ${crop} ফসলে উচ্চ আবহাওয়া ঝুঁকি রয়েছে${tempNoteBn}।${rainNoteBn} আজই ক্ষেতের জল নিকাশি নালা পরিষ্কার রাখুন এবং ভারী বৃষ্টির আগে সার বা স্প্রে দেবেন না। আবহাওয়ার পূর্বাভাস অনুমান মাত্র—প্রতিদিন সকালে ক্ষেত পরিদর্শন করুন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    } else {
      recommendation = `বর্তমান তথ্য অনুযায়ী ${locBn}আপনার ${crop} ক্ষেতে${tempNoteBn} নিয়মিত নিড়ানি ও সময়মতো সেচ চালিয়ে যান।${rainNoteBn} সকালবেলা মাটির আর্দ্রতা ও পাতার অবস্থা দেখুন এবং প্রতিদিন ৫ দিনের পূর্বাভাস খেয়াল রাখুন। (ফ্রি-টিয়ার কৃষি সহায়ক)`;
    }
  } else if (params.language === 'hi') {
    const locHi = locationPhrase ? `${locationPhrase} क्षेत्र में ` : '';
    const tempNoteHi = tempC !== null ? ` (वर्तमान तापमान ~${tempC}°C)` : '';
    const rainNoteHi = rainProb !== null ? ` बारिश की संभावना लगभग ${rainProb}% है।` : '';
    if (isDiseaseQ) {
      recommendation = `${locHi}सुबह अपनी ${crop} फसल की निचली पत्तियों पर दाग या कीट के लक्षण जांचें। तेज बारिश से पहले छिड़काव न करें। यदि रोग या कीट गंभीर लगे, तो कृपया अपने नजदीकी कृषि विस्तार अधिकारी (Agricultural Extension Officer) से संपर्क करें। (फ्री-टियर कृषि सहायक)`;
    } else if (isMarketQ && hasMarket && typeof marketObj === 'object') {
      recommendation = `उपलब्ध डेटा के अनुसार ${marketObj.marketName || 'स्थानीय मंडी'} में ${crop} का दर्ज भाव ₹${modalPrice} प्रति क्विंटल है। यह केवल हालिया जानकारी है और भविष्य के भाव की गारंटी नहीं है। बेचने से पहले मंडी भाव और उपज की गुणवत्ता जांच लें। (फ्री-टियर कृषि सहायक)`;
    } else if (isMarketQ) {
      recommendation = `अभी ${locHi}आपकी ${crop} फसल के लिए सत्यापित मंडी भाव उपलब्ध नहीं हैं। उपज ले जाने से पहले अपनी नजदीकी मंडी में ताज़ा भाव की पुष्टि करें। (फ्री-टियर कृषि सहायक)`;
    } else if (isSprayOrFertilizerQ) {
      recommendation = `${locHi}आपकी ${crop} फसल के लिए${tempNoteHi}${rainNoteHi} यदि बारिश की संभावना अधिक है तो आज खाद या छिड़काव टाल दें ताकि दवा बहकर बर्बाद न हो। मौसम साफ होने पर सुबह या शाम के समय ही संतुलित मात्रा में छिड़काव करें। (फ्री-टियर कृषि सहायक)`;
    } else if (isIrrigationOrHeatQ) {
      recommendation = `${locHi}आपकी ${crop} फसल में${tempNoteHi} मिट्टी की 5 सेमी गहराई तक नमी जांचकर ही सिंचाई करें। दोपहर की तेज धूप में पानी न दें—सुबह जल्दी या शाम को हल्की सिंचाई करें और नमी बचाने के लिए मल्चिंग अपनाएं। (फ्री-टियर कृषि सहायक)`;
    } else if (riskLevel === 'HIGH') {
      recommendation = `मौजूदा पूर्वानुमान के अनुसार ${locHi}आपकी ${crop} फसल में उच्च मौसम जोखिम है${tempNoteHi}।${rainNoteHi} आज ही खेत की जल निकासी नालियां साफ कर लें और तेज बारिश से पहले खाद या छिड़काव न करें। मौसम पूर्वानुमान एक अनुमान है—रोज़ खेत की जांच करें। (फ्री-टियर कृषि सहायक)`;
    } else {
      recommendation = `वर्तमान जानकारी के अनुसार ${locHi}अपनी ${crop} फसल में${tempNoteHi} नियमित निराई और संतुलित सिंचाई जारी रखें।${rainNoteHi} सुबह मिट्टी की नमी और पत्तियों की जांच करें तथा रोज़ 5 दिन का मौसम देखें। (फ्री-टियर कृषि सहायक)`;
    }
  } else {
    const tempNoteEn = tempC !== null ? ` (around ${tempC}°C)` : '';
    const rainNoteEn = rainProb !== null ? ` Rain probability is ~${rainProb}%.` : '';
    if (isDiseaseQ) {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}, inspect the undersides of leaves early in the morning for spots or insects, and avoid spraying right before heavy rain. If disease or pest damage looks serious or spreads quickly, please contact a qualified local agricultural extension officer for safe treatment advice. (Free-tier grounded advisor)`;
    } else if (isMarketQ && hasMarket && typeof marketObj === 'object') {
      recommendation = `${locationPrefixEn}, ${crop} was recently observed at ₹${modalPrice}/quintal in ${marketObj.marketName || 'your local mandi'} (trend: ${marketObj.trendDirection || 'observed'}). Prices change daily and future selling rates are never guaranteed—check crop firmness and compare nearby mandis before transport. (Free-tier grounded advisor)`;
    } else if (isMarketQ) {
      recommendation = `Market price information is currently unavailable for ${crop}${locationPhrase ? ` in ${locationPhrase}` : ''}. Please confirm today's arrival rate at your nearest mandi before harvesting or booking transport. (Free-tier grounded advisor)`;
    } else if (isSprayOrFertilizerQ) {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}${tempNoteEn}.${rainNoteEn} Avoid spraying or top-dressing fertilizer right before likely rain so inputs are not washed away; apply only during calm, dry morning or late-afternoon hours. (Free-tier grounded advisor)`;
    } else if (isIrrigationOrHeatQ) {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}${tempNoteEn}, check soil moisture 5 cm deep before watering. Irrigate lightly early in the morning or evening rather than midday, and use dry straw mulching around roots to conserve moisture. (Free-tier grounded advisor)`;
    } else if (riskLevel === 'HIGH') {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}${tempNoteEn}, current supplied weather shows a HIGH risk alert.${rainNoteEn} Clear blocked drainage channels today, avoid spraying fertilizer before heavy rain, and check your field each morning since forecasts are estimates and cannot guarantee outcomes. (Free-tier grounded advisor)`;
    } else {
      recommendation = `${locationPrefixEn}${seasonSuffixEn}${tempNoteEn}, current weather conditions look manageable.${rainNoteEn} Continue regular weeding, check soil moisture 5 cm deep in the morning, and review the 5-day forecast daily for sudden shifts. (Free-tier grounded advisor)`;
    }
  }

  return {
    recommendation,
    provider: 'demo',
    modelUsed: 'grounded-free-tier-advisor',
    provenance: 'DEMO',
  };
}
