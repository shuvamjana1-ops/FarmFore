import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Language } from '../types';
import { TRANSLATIONS, interpolate, isSupportedLanguage } from '../locales';
import type { TranslationDictionary } from '../locales/en/translations';

interface I18nContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationDictionary;
  format: (template: string, vars: Record<string, string | number>) => string;
  isInitialized: boolean;
}

const DEFAULT_I18N_VALUE: I18nContextValue = {
  language: 'en',
  setLanguage: () => {},
  t: TRANSLATIONS.en,
  format: interpolate,
  isInitialized: false,
};

const I18nContext = createContext<I18nContextValue>(DEFAULT_I18N_VALUE);

const STORAGE_KEY = 'farmfore_preferred_language';

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, language);
      } catch {
        // ignore storage access issues
      }
    }
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    if (isSupportedLanguage(lang)) {
      setLanguageState(lang);
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      t: TRANSLATIONS[language] ?? TRANSLATIONS.en,
      format: interpolate,
      isInitialized: true,
    }),
    [language, setLanguage]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
