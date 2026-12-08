import assert from 'node:assert/strict';
import test from 'node:test';
import { getPathForRoute, isKnownAppPath, resolveRouteFromPath } from './routing';
import { getRouteSeo } from './seo';

test('resolves all known routes and flags unknown paths as not-found', () => {
  assert.equal(resolveRouteFromPath('/'), 'landing');
  assert.equal(resolveRouteFromPath('/login'), 'login');
  assert.equal(resolveRouteFromPath('/register'), 'register');
  assert.equal(resolveRouteFromPath('/dashboard'), 'dashboard');
  assert.equal(resolveRouteFromPath('/weather/'), 'weather');
  assert.equal(resolveRouteFromPath('/market'), 'market');
  assert.equal(resolveRouteFromPath('/ai-assistant'), 'assistant');
  assert.equal(resolveRouteFromPath('/profile'), 'onboarding');
  assert.equal(resolveRouteFromPath('/about'), 'about');
  assert.equal(resolveRouteFromPath('/privacy'), 'privacy');
  assert.equal(resolveRouteFromPath('/terms'), 'terms');
  assert.equal(resolveRouteFromPath('/this-field-does-not-exist'), 'not-found');
  assert.equal(isKnownAppPath('/this-field-does-not-exist'), false);
  assert.equal(isKnownAppPath('/weather'), true);
  assert.equal(getPathForRoute('assistant'), '/ai-assistant');
});

test('returns exact required titles, meta descriptions, and robots directives', () => {
  const landing = getRouteSeo('landing', false);
  assert.equal(landing.title, 'FarmFore | AI-Powered Smart Farming Platform');
  assert.equal(landing.robots, 'index, follow');
  assert.ok(landing.description.includes('AI-powered smart farming platform'));

  const weatherPublic = getRouteSeo('weather', false);
  assert.equal(weatherPublic.title, 'Weather Intelligence | FarmFore');
  assert.equal(weatherPublic.robots, 'index, follow');

  const weatherAuthed = getRouteSeo('weather', true);
  assert.equal(weatherAuthed.robots, 'noindex, nofollow');

  const dashboard = getRouteSeo('dashboard', true);
  assert.equal(dashboard.title, 'Dashboard | FarmFore');
  assert.equal(dashboard.robots, 'noindex, nofollow');

  const register = getRouteSeo('register', false);
  assert.equal(register.title, 'Create Your Account | FarmFore');
  assert.equal(register.robots, 'noindex, nofollow');

  const notFound = getRouteSeo('not-found', false);
  assert.equal(notFound.title, 'Page Not Found | FarmFore');
  assert.equal(notFound.robots, 'noindex, nofollow');
});
