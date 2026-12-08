import React from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../locales';
import { useI18n } from '../hooks/useI18n';
import type { Language } from '../types';

interface LanguageSelectorProps {
  compact?: boolean;
  value?: Language;
  onChange?: (lang: Language) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  compact = false,
  value,
  onChange,
}) => {
  const { language, setLanguage } = useI18n();
  const activeLanguage = value ?? language;

  const handleSelect = (code: Language) => {
    setLanguage(code);
    onChange?.(code);
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-xl bg-[#174D38]/90 border border-[#5EBE97]/24 hover:border-[#5EBE97]/50 transition-colors min-w-0 ${
        compact
          ? 'px-2 py-0.5 max-w-[6.75rem] min-[390px]:max-w-[8.25rem] sm:max-w-[11rem]'
          : 'px-3 py-1.5 w-full sm:w-auto'
      }`}
    >
      <Globe
        className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#5EBE97] shrink-0`}
        aria-hidden="true"
      />
      <select
        aria-label="Preferred language"
        value={activeLanguage}
        onChange={(e) => handleSelect(e.target.value as Language)}
        className={`bg-transparent text-[#D6F7E8] font-medium focus:outline-none cursor-pointer min-w-0 truncate ${
          compact ? 'text-xs min-h-[2.25rem] pr-1 w-full' : 'text-sm min-h-[2.5rem] w-full pr-2'
        }`}
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option
            key={opt.code}
            value={opt.code}
            className="bg-[#0E3B2E] text-[#D6F7E8]"
          >
            {opt.code === 'en' ? opt.nativeLabel : `${opt.nativeLabel} (${opt.englishLabel})`}
          </option>
        ))}
      </select>
    </div>
  );
};
