import type { AppRoute } from '../types';
import { getPathForRoute } from './routing';

export interface RouteSeoMetadata {
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow';
  canonicalPath: string;
}

const ROUTE_SEO: Record<AppRoute, { title: string; description: string; publicIndexable: boolean }> = {
  landing: {
    title: 'FarmFore | AI-Powered Smart Farming Platform',
    description:
      'FarmFore is an AI-powered smart farming platform helping farmers monitor weather risks, understand local market prices, and receive actionable farming advice in their language.',
    publicIndexable: true,
  },
  dashboard: {
    title: 'Dashboard | FarmFore',
    description:
      'Your personalized FarmFore field overview with district weather risk, nearby mandi trends, and daily crop guidance.',
    publicIndexable: false,
  },
  weather: {
    title: 'Weather Intelligence | FarmFore',
    description:
      'Real-time weather monitoring, rainfall forecasts, and crop risk alerts tailored to your farm location across India.',
    publicIndexable: true,
  },
  market: {
    title: 'Smart Market Insights | FarmFore',
    description:
      'Explore local agricultural mandi prices, district market comparisons, and crop price trends across India.',
    publicIndexable: true,
  },
  assistant: {
    title: 'FarmFore AI Assistant | FarmFore',
    description:
      'Ask practical farming questions and receive personalized weather, crop care, and market guidance in your preferred Indian language.',
    publicIndexable: true,
  },
  login: {
    title: 'Login | FarmFore',
    description:
      'Sign in to your FarmFore account to access your personalized Indian district weather alerts, mandi prices, and AI crop guidance.',
    publicIndexable: false,
  },
  register: {
    title: 'Create Your Account | FarmFore',
    description:
      'Create a FarmFore account to monitor weather risks, compare local mandi prices, and receive plain-language farming advice across India.',
    publicIndexable: false,
  },
  onboarding: {
    title: 'My Farm Profile | FarmFore',
    description:
      'Manage your Indian state, district, village, primary crop, land size, and preferred language on FarmFore.',
    publicIndexable: false,
  },
  notifications: {
    title: 'Alerts & Notifications | FarmFore',
    description:
      'Review weather risk alerts, crop care reminders, and market updates tailored to your farm.',
    publicIndexable: false,
  },
  about: {
    title: 'About FarmFore | FarmFore',
    description:
      'Learn how FarmFore helps smallholder farmers across India manage weather risks, compare district mandi prices, and get local-language AI crop guidance.',
    publicIndexable: true,
  },
  help: {
    title: 'Help Center | FarmFore',
    description:
      'Practical guides for setting up your farm profile, understanding Open-Meteo weather risks, reading AGMARKNET mandi data, and using FarmFore AI.',
    publicIndexable: true,
  },
  contact: {
    title: 'Contact | FarmFore',
    description:
      'Get in touch with the FarmFore team for farmer onboarding support, district data questions, or agricultural partnership inquiries.',
    publicIndexable: true,
  },
  privacy: {
    title: 'Privacy Policy | FarmFore',
    description:
      'How FarmFore handles farmer account details, farm location coordinates, and offline storage transparently and responsibly.',
    publicIndexable: true,
  },
  terms: {
    title: 'Terms of Service | FarmFore',
    description:
      'Terms governing use of FarmFore weather forecasts, mandi price insights, and AI agricultural recommendations.',
    publicIndexable: true,
  },
  'not-found': {
    title: 'Page Not Found | FarmFore',
    description:
      'The requested page could not be found on FarmFore. Return to the home page to explore weather intelligence, market insights, and farming advice.',
    publicIndexable: false,
  },
};

export function getRouteSeo(route: AppRoute, isAuthenticated = false): RouteSeoMetadata {
  const entry = ROUTE_SEO[route] ?? ROUTE_SEO['not-found'];
  // Authenticated workspaces and private routes must never be indexed
  const shouldIndex =
    entry.publicIndexable &&
    !(isAuthenticated && (route === 'weather' || route === 'market' || route === 'assistant'));

  return {
    title: entry.title,
    description: entry.description,
    robots: shouldIndex ? 'index, follow' : 'noindex, nofollow',
    canonicalPath: getPathForRoute(route),
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyRouteSeo(route: AppRoute, isAuthenticated = false): RouteSeoMetadata {
  const meta = getRouteSeo(route, isAuthenticated);
  if (typeof document === 'undefined') return meta;

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  upsertCanonical(canonicalUrl);
  upsertMeta('property', 'og:url', canonicalUrl);

  return meta;
}
