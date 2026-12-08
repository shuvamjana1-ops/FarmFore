import type { Language } from '../types';
import { getLanguageOption } from '../locales';

export function getIntlLocale(language: Language): string {
  return getLanguageOption(language).intlLocale;
}

export function formatCurrencyINR(amount: number, language: Language): string {
  try {
    return new Intl.NumberFormat(getIntlLocale(language), {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₹${Math.round(amount)}`;
  }
}

export function formatShortDate(isoDate: string, language: Language): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat(getIntlLocale(language), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatDayMonth(isoDate: string, language: Language): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat(getIntlLocale(language), {
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatDateTime(isoDate: string, language: Language): string {
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat(getIntlLocale(language), {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatTimeAgo(isoDate: string, language: Language): string {
  try {
    const date = new Date(isoDate);
    const diffMs = Date.now() - date.getTime();
    if (Number.isNaN(diffMs)) return isoDate;
    const diffMin = Math.max(0, Math.floor(diffMs / 60000));
    if (diffMin < 1) return language === 'bn' ? 'এইমাত্র' : language === 'hi' ? 'अभी' : 'Just now';
    if (diffMin < 60) {
      return language === 'bn'
        ? `${diffMin} মিনিট আগে`
        : language === 'hi'
          ? `${diffMin} मिनट पहले`
          : `${diffMin}m ago`;
    }
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) {
      return language === 'bn'
        ? `${diffHr} ঘণ্টা আগে`
        : language === 'hi'
          ? `${diffHr} घंटे पहले`
          : `${diffHr}h ago`;
    }
    const diffDays = Math.floor(diffHr / 24);
    if (diffDays <= 7) {
      return language === 'bn'
        ? `${diffDays} দিন আগে`
        : language === 'hi'
          ? `${diffDays} दिन पहले`
          : `${diffDays}d ago`;
    }
    return formatDateTime(isoDate, language);
  } catch {
    return isoDate;
  }
}
