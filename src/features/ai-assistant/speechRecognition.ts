import type { Language } from '../../types';
import { getLanguageOption } from '../../locales';

export type SpeechVoiceLanguage = 'en' | 'bn' | 'hi';

export interface VoiceLocaleConfig {
  code: Language;
  bcp47: string;
  nativeName: string;
  englishName: string;
  promptHint: string;
}

export const PRIMARY_VOICE_LANGUAGES: ReadonlyArray<VoiceLocaleConfig> = [
  {
    code: 'en',
    bcp47: 'en-IN',
    nativeName: 'English',
    englishName: 'English',
    promptHint: 'Indian English agricultural question',
  },
  {
    code: 'bn',
    bcp47: 'bn-IN',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    promptHint: 'Bengali (বাংলা) agricultural question in Bengali script',
  },
  {
    code: 'hi',
    bcp47: 'hi-IN',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    promptHint: 'Hindi (हिन्दी) agricultural question in Devanagari script',
  },
];

export function resolveVoiceLocaleConfig(language: Language): VoiceLocaleConfig {
  const primary = PRIMARY_VOICE_LANGUAGES.find((item) => item.code === language);
  if (primary) return primary;

  const opt = getLanguageOption(language);
  return {
    code: opt.code,
    bcp47: opt.intlLocale || 'en-IN',
    nativeName: opt.nativeLabel,
    englishName: opt.englishLabel,
    promptHint: `${opt.englishLabel} (${opt.nativeLabel}) agricultural question`,
  };
}

export function mergeRecognizedSpeech(
  baseText: string,
  finalTranscript: string,
  interimTranscript = ''
): string {
  const parts = [baseText.trim(), finalTranscript.trim(), interimTranscript.trim()].filter(Boolean);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function mapSpeechErrorMessage(
  errorCode: string,
  language: Language
): string {
  const code = (errorCode || '').toLowerCase().trim();

  if (code === 'not-allowed' || code === 'permission-denied' || code === 'service-not-allowed') {
    if (language === 'bn') {
      return 'মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজারে মাইক্রোফোন অনুমতি চালু করুন।';
    }
    if (language === 'hi') {
      return 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक्रोफ़ोन अनुमति चालू करें।';
    }
    return 'Microphone access was denied. Please allow microphone permission in your browser.';
  }

  if (code === 'no-speech') {
    if (language === 'bn') {
      return 'কোনো কথা শোনা যায়নি। অনুগ্রহ করে মাইক্রোফোনের কাছে স্পষ্টভাবে বলুন।';
    }
    if (language === 'hi') {
      return 'कोई आवाज़ नहीं सुनाई दी। कृपया माइक्रोफ़ोन के पास स्पष्ट रूप से बोलें।';
    }
    return 'No speech was detected. Please speak clearly near your microphone and try again.';
  }

  if (code === 'audio-capture' || code === 'not-found') {
    if (language === 'bn') {
      return 'কোনো মাইক্রোফোন খুঁজে পাওয়া যায়নি। অনুগ্রহ করে আপনার ডিভাইসের মাইক্রোফোন পরীক্ষা করুন।';
    }
    if (language === 'hi') {
      return 'कोई माइक्रोफ़ोन नहीं मिला। कृपया अपने डिवाइस का माइक्रोफ़ोन जांचें।';
    }
    return 'No working microphone was found on this device.';
  }

  if (language === 'bn') {
    return 'ভয়েস শনাক্ত করা যায়নি। আবার চেষ্টা করুন অথবা প্রশ্নটি টাইপ করুন।';
  }
  if (language === 'hi') {
    return 'आवाज़ पहचानी नहीं जा सकी। कृपया पुनः प्रयास करें या अपना सवाल टाइप करें।';
  }
  return 'Unable to recognize speech right now. Please try again or type your question.';
}
