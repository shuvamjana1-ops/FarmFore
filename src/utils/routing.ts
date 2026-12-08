import type { AppRoute } from '../types';

export const ROUTE_TO_PATH: Record<AppRoute, string> = {
  landing: '/',
  login: '/login',
  register: '/register',
  onboarding: '/profile',
  dashboard: '/dashboard',
  weather: '/weather',
  market: '/market',
  assistant: '/ai-assistant',
  notifications: '/notifications',
  about: '/about',
  help: '/help',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  'not-found': '/404',
};

const PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/': 'landing',
  '/home': 'landing',
  '/login': 'login',
  '/signin': 'login',
  '/auth': 'register',
  '/register': 'register',
  '/signup': 'register',
  '/profile': 'onboarding',
  '/onboarding': 'onboarding',
  '/dashboard': 'dashboard',
  '/weather': 'weather',
  '/market': 'market',
  '/ai-assistant': 'assistant',
  '/assistant': 'assistant',
  '/notifications': 'notifications',
  '/about': 'about',
  '/help': 'help',
  '/contact': 'contact',
  '/privacy': 'privacy',
  '/terms': 'terms',
};

export function normalizePathname(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.split('?')[0].split('#')[0].trim().toLowerCase();
  if (!cleaned || cleaned === '/') return '/';
  return cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
}

export function resolveRouteFromPath(pathname: string): AppRoute {
  const normalized = normalizePathname(pathname);
  return PATH_TO_ROUTE[normalized] ?? 'not-found';
}

export function isKnownAppPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return Object.prototype.hasOwnProperty.call(PATH_TO_ROUTE, normalized);
}

export function getPathForRoute(route: AppRoute): string {
  return ROUTE_TO_PATH[route] ?? '/';
}

export function isPrivateOnlyRoute(route: AppRoute): boolean {
  return route === 'dashboard' || route === 'onboarding' || route === 'notifications';
}
