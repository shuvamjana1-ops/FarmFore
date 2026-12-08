import type { IndiaState, LocationSource } from '../../types';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
  getDistrictByCode,
  getStateByCode,
  normalizeLocationQuery,
} from '../location/locationService';
import { areCoordinatesValidForState } from '../location/locationValidation';
import { KNOWN_DISTRICTS } from '../../utils/locations';

export interface GeocodeRequest {
  stateCode?: string;
  stateName?: string;
  districtCode?: string;
  districtName?: string;
  subdistrictName?: string;
  village?: string;
  pinCode?: string;
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  locationSource: LocationSource;
  matchedLabel: string;
  validatedForState: boolean;
}

interface OpenMeteoGeoItem {
  name?: string;
  latitude?: number;
  longitude?: number;
  country_code?: string;
  admin1?: string;
  admin2?: string;
  admin3?: string;
}

const geocodeCache = new Map<string, { value: GeocodeResult; expiresAt: number }>();
const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function matchesAdminName(candidate?: string, target?: string, aliases: string[] = []): boolean {
  if (!candidate || !target) return false;
  const c = normalizeLocationQuery(candidate);
  const t = normalizeLocationQuery(target);
  if (c === t || c.includes(t) || t.includes(c)) return true;
  return aliases.some((a) => {
    const na = normalizeLocationQuery(a);
    return c === na || c.includes(na) || na.includes(c);
  });
}

async function queryOpenMeteoGeocoding(
  searchName: string,
  state?: IndiaState
): Promise<{ lat: number; lon: number; label: string } | null> {
  const clean = searchName.trim();
  if (!clean) return null;

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', clean);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  url.searchParams.set('countryCode', 'IN');

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
      if (!res.ok) return null;
      const json = (await res.json()) as { results?: OpenMeteoGeoItem[] };
      const results = (json.results || []).filter(
        (item) =>
          item.country_code === 'IN' &&
          typeof item.latitude === 'number' &&
          typeof item.longitude === 'number'
      );

      if (results.length === 0) return null;

      // Prefer a result whose admin1 matches the selected state AND falls within state bounds
      if (state) {
        const stateMatched = results.find(
          (item) =>
            areCoordinatesValidForState(item.latitude!, item.longitude!, state) &&
            matchesAdminName(item.admin1, state.name, state.aliases)
        );
        if (stateMatched) {
          return {
            lat: Number(stateMatched.latitude!.toFixed(4)),
            lon: Number(stateMatched.longitude!.toFixed(4)),
            label: [stateMatched.name, stateMatched.admin2, stateMatched.admin1]
              .filter(Boolean)
              .join(', '),
          };
        }

        // Next accept any Indian match validated inside the state's geographic bounding box
        const boundsMatched = results.find((item) =>
          areCoordinatesValidForState(item.latitude!, item.longitude!, state)
        );
        if (boundsMatched) {
          return {
            lat: Number(boundsMatched.latitude!.toFixed(4)),
            lon: Number(boundsMatched.longitude!.toFixed(4)),
            label: [boundsMatched.name, boundsMatched.admin2, boundsMatched.admin1]
              .filter(Boolean)
              .join(', '),
          };
        }

        return null;
      }

      const first = results[0];
      return {
        lat: Number(first.latitude!.toFixed(4)),
        lon: Number(first.longitude!.toFixed(4)),
        label: [first.name, first.admin2, first.admin1].filter(Boolean).join(', '),
      };
    } catch {
      if (attempt === 1) return null;
    }
  }
  return null;
}

/**
 * Resolves a farmer's selected Indian location into validated latitude/longitude coordinates.
 * Resolution priority:
 * 1. Village (if provided) validated within selected State/UT bounds
 * 2. Subdistrict / Block (if provided) validated within selected State/UT bounds
 * 3. District (official LGD name or common alias) validated within selected State/UT bounds
 * 4. Curated verified district-level representative coordinate (only for exact district match)
 *
 * IMPORTANT: Never silently uses a state capital as a substitute for an unrecognized district.
 */
export async function resolveIndianLocationCoordinates(
  request: GeocodeRequest
): Promise<GeocodeResult | null> {
  const state =
    getStateByCode(request.stateCode) || findStateByNameOrAlias(request.stateName);
  const district =
    getDistrictByCode(request.districtCode) ||
    findDistrictByNameOrAlias(request.districtName, state?.code);

  const stateName = state?.name || request.stateName?.trim() || '';
  const districtName = district?.name || request.districtName?.trim() || '';
  const subdistrictName = request.subdistrictName?.trim() || '';
  const village = request.village?.trim() || '';
  const pinCode = request.pinCode?.trim() || '';

  const cacheKey = [
    state?.code || stateName.toLowerCase(),
    district?.code || districtName.toLowerCase(),
    subdistrictName.toLowerCase(),
    village.toLowerCase(),
    pinCode,
  ].join('|');

  const cached = geocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const saveAndReturn = (res: GeocodeResult): GeocodeResult => {
    geocodeCache.set(cacheKey, { value: res, expiresAt: Date.now() + GEOCODE_CACHE_TTL_MS });
    return res;
  };

  // 1. Try Village geocoding first when farmer entered a village
  if (village.length >= 2) {
    const villageHit =
      (await queryOpenMeteoGeocoding(`${village}, ${districtName}`, state)) ||
      (await queryOpenMeteoGeocoding(village, state));
    if (villageHit) {
      return saveAndReturn({
        latitude: villageHit.lat,
        longitude: villageHit.lon,
        locationSource: 'village-geocoded',
        matchedLabel: villageHit.label || `${village}, ${districtName}, ${stateName}`,
        validatedForState: true,
      });
    }
  }

  // 2. Try Subdistrict / Block geocoding when selected
  if (subdistrictName.length >= 2) {
    const subHit =
      (await queryOpenMeteoGeocoding(`${subdistrictName}, ${districtName}`, state)) ||
      (await queryOpenMeteoGeocoding(subdistrictName, state));
    if (subHit) {
      return saveAndReturn({
        latitude: subHit.lat,
        longitude: subHit.lon,
        locationSource: 'subdistrict-geocoded',
        matchedLabel: subHit.label || `${subdistrictName}, ${districtName}, ${stateName}`,
        validatedForState: true,
      });
    }
  }

  // 3. Try District geocoding using official LGD district name and common English aliases
  const districtQueries = [districtName, ...(district?.aliases || [])].filter(Boolean);
  for (const q of districtQueries) {
    const distHit =
      (await queryOpenMeteoGeocoding(q, state)) ||
      (stateName ? await queryOpenMeteoGeocoding(`${q}, ${stateName}`, state) : null);
    if (distHit) {
      return saveAndReturn({
        latitude: distHit.lat,
        longitude: distHit.lon,
        locationSource: 'district-geocoded',
        matchedLabel: distHit.label || `${districtName}, ${stateName}`,
        validatedForState: true,
      });
    }
  }

  // 4. Verified exact district-level representative coordinate (offline / fallback only for exact district match)
  const knownExact = KNOWN_DISTRICTS.find(
    (k) =>
      normalizeLocationQuery(k.district) === normalizeLocationQuery(districtName) &&
      (!stateName || normalizeLocationQuery(k.state) === normalizeLocationQuery(stateName))
  );
  if (knownExact && areCoordinatesValidForState(knownExact.latitude, knownExact.longitude, state)) {
    return saveAndReturn({
      latitude: knownExact.latitude,
      longitude: knownExact.longitude,
      locationSource: 'district-representative',
      matchedLabel: `${knownExact.district}, ${knownExact.state}`,
      validatedForState: true,
    });
  }

  // 5. Try PIN code search as last live geocoding attempt
  if (/^[1-9][0-9]{5}$/.test(pinCode)) {
    const pinHit = await queryOpenMeteoGeocoding(pinCode, state);
    if (pinHit) {
      return saveAndReturn({
        latitude: pinHit.lat,
        longitude: pinHit.lon,
        locationSource: 'pin-geocoded',
        matchedLabel: pinHit.label || `PIN ${pinCode}, ${districtName}, ${stateName}`,
        validatedForState: true,
      });
    }
  }

  // Never substitute state capital coordinates silently
  return null;
}
