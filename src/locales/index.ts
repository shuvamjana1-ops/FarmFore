import type { Language } from '../types';
import { enTranslations, type TranslationDictionary } from './en/translations';
import { bnTranslations } from './bn/translations';
import { hiTranslations } from './hi/translations';

export interface LanguageOption {
  code: Language;
  nativeLabel: string;
  englishLabel: string;
  intlLocale: string;
  fullUiTranslated: boolean;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', intlLocale: 'en-IN', fullUiTranslated: true },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', intlLocale: 'bn-IN', fullUiTranslated: true },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', intlLocale: 'hi-IN', fullUiTranslated: true },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi', intlLocale: 'mr-IN', fullUiTranslated: false },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', intlLocale: 'ta-IN', fullUiTranslated: false },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', intlLocale: 'te-IN', fullUiTranslated: false },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', intlLocale: 'kn-IN', fullUiTranslated: false },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam', intlLocale: 'ml-IN', fullUiTranslated: false },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', intlLocale: 'gu-IN', fullUiTranslated: false },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi', intlLocale: 'pa-IN', fullUiTranslated: false },
  { code: 'or', nativeLabel: 'ଓଡ଼ିଆ', englishLabel: 'Odia', intlLocale: 'or-IN', fullUiTranslated: false },
  { code: 'as', nativeLabel: 'অসমীয়া', englishLabel: 'Assamese', intlLocale: 'as-IN', fullUiTranslated: false },
];

export const SUPPORTED_LANGUAGES = LANGUAGE_OPTIONS.map((l) => l.code);

export function isSupportedLanguage(val: unknown): val is Language {
  return typeof val === 'string' && SUPPORTED_LANGUAGES.includes(val as Language);
}

export function getLanguageOption(code: Language): LanguageOption {
  return LANGUAGE_OPTIONS.find((l) => l.code === code) || LANGUAGE_OPTIONS[0];
}

export function getLanguagePromptLabel(code: Language): string {
  const opt = getLanguageOption(code);
  return opt.code === 'en' ? 'English' : `${opt.englishLabel} (${opt.nativeLabel})`;
}

// Regional greeting overrides where standard greetings are unambiguous;
// official administrative identifiers always remain canonical English LGD spellings.
function withGreeting(welcome: string): TranslationDictionary {
  return {
    ...enTranslations,
    dashboard: {
      ...enTranslations.dashboard,
      welcome,
    },
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: enTranslations,
  bn: bnTranslations,
  hi: hiTranslations,
  mr: withGreeting('नमस्कार'),
  ta: withGreeting('வணக்கம்'),
  te: withGreeting('నమస్కారం'),
  kn: withGreeting('ನಮಸ್ಕಾರ'),
  ml: withGreeting('നമസ്കാരം'),
  gu: withGreeting('નમસ્તે'),
  pa: withGreeting('ਸਤ ਸ੍ਰੀ ਅਕਾਲ'),
  or: withGreeting('ନମସ୍କାର'),
  as: withGreeting('নমস্কাৰ'),
};

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{{${key}}}`
  );
}
