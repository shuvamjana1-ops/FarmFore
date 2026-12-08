import type {
  IndiaDistrict,
  IndiaState,
  IndiaSubdistrict,
  LocationSelection,
} from '../../types';

// India national bounding box (with small coastal/island margin covering Andaman, Nicobar, Lakshadweep, Ladakh)
export const INDIA_BOUNDS = {
  latMin: 6.3,
  latMax: 37.6,
  lonMin: 67.8,
  lonMax: 97.6,
} as const;

export interface DatasetValidationReport {
  valid: boolean;
  statesCount: number;
  utCount: number;
  districtsCount: number;
  subdistrictsCount: number;
  duplicateStateCodes: string[];
  duplicateDistrictCodes: string[];
  duplicateSubdistrictCodes: string[];
  orphanDistricts: string[];
  orphanSubdistricts: string[];
  errors: string[];
}

/**
 * Validates complete administrative hierarchy integrity of the India LGD dataset.
 */
export function validateIndiaLocationDataset(params: {
  states: IndiaState[];
  districts: IndiaDistrict[];
  subdistricts?: IndiaSubdistrict[];
}): DatasetValidationReport {
  const { states, districts, subdistricts = [] } = params;
  const errors: string[] = [];

  const stateCodeSet = new Set<string>();
  const duplicateStateCodes: string[] = [];
  for (const s of states) {
    if (stateCodeSet.has(s.code)) {
      duplicateStateCodes.push(s.code);
    }
    stateCodeSet.add(s.code);
  }

  const statesCount = states.filter((s) => s.type === 'STATE').length;
  const utCount = states.filter((s) => s.type === 'UT').length;
  if (statesCount !== 28) {
    errors.push(`Expected 28 Indian States, found ${statesCount}.`);
  }
  if (utCount !== 8) {
    errors.push(`Expected 8 Indian Union Territories, found ${utCount}.`);
  }
  if (duplicateStateCodes.length > 0) {
    errors.push(`Duplicate state codes found: ${duplicateStateCodes.join(', ')}`);
  }

  const districtCodeSet = new Set<string>();
  const duplicateDistrictCodes: string[] = [];
  const orphanDistricts: string[] = [];
  const districtStateMap = new Map<string, string>();

  for (const d of districts) {
    if (districtCodeSet.has(d.code)) {
      duplicateDistrictCodes.push(d.code);
    }
    districtCodeSet.add(d.code);
    districtStateMap.set(d.code, d.stateCode);
    if (!stateCodeSet.has(d.stateCode)) {
      orphanDistricts.push(`${d.name} (${d.code}) -> state ${d.stateCode}`);
    }
  }

  if (duplicateDistrictCodes.length > 0) {
    errors.push(`Duplicate district codes found: ${duplicateDistrictCodes.slice(0, 10).join(', ')}`);
  }
  if (orphanDistricts.length > 0) {
    errors.push(`Orphan districts found: ${orphanDistricts.slice(0, 10).join(', ')}`);
  }

  const subCodeSet = new Set<string>();
  const duplicateSubdistrictCodes: string[] = [];
  const orphanSubdistricts: string[] = [];

  for (const sd of subdistricts) {
    if (subCodeSet.has(sd.code)) {
      duplicateSubdistrictCodes.push(sd.code);
    }
    subCodeSet.add(sd.code);
    const parentState = districtStateMap.get(sd.districtCode);
    if (!parentState || parentState !== sd.stateCode) {
      orphanSubdistricts.push(`${sd.name} (${sd.code}) -> district ${sd.districtCode}`);
    }
  }

  if (duplicateSubdistrictCodes.length > 0) {
    errors.push(
      `Duplicate subdistrict codes found: ${duplicateSubdistrictCodes.slice(0, 10).join(', ')}`
    );
  }
  if (orphanSubdistricts.length > 0) {
    errors.push(`Orphan subdistricts found: ${orphanSubdistricts.slice(0, 10).join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    statesCount,
    utCount,
    districtsCount: districts.length,
    subdistrictsCount: subdistricts.length,
    duplicateStateCodes,
    duplicateDistrictCodes,
    duplicateSubdistrictCodes,
    orphanDistricts,
    orphanSubdistricts,
    errors,
  };
}

/**
 * Validates that a lat/lon pair lies within India and (when state bounds are known)
 * within the selected state/UT bounding box with a small border margin.
 */
export function areCoordinatesValidForState(
  latitude: number,
  longitude: number,
  state?: IndiaState | null,
  marginDeg = 0.65
): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;

  const inIndia =
    latitude >= INDIA_BOUNDS.latMin &&
    latitude <= INDIA_BOUNDS.latMax &&
    longitude >= INDIA_BOUNDS.lonMin &&
    longitude <= INDIA_BOUNDS.lonMax;

  if (!inIndia) return false;

  if (state?.bounds) {
    const [latMin, latMax, lonMin, lonMax] = state.bounds;
    return (
      latitude >= latMin - marginDeg &&
      latitude <= latMax + marginDeg &&
      longitude >= lonMin - marginDeg &&
      longitude <= lonMax + marginDeg
    );
  }

  return true;
}

export function isValidIndianPinCode(pinCode?: string): boolean {
  if (!pinCode || !pinCode.trim()) return true; // optional
  return /^[1-9][0-9]{5}$/.test(pinCode.trim());
}

export function validateLocationSelection(
  selection: Partial<LocationSelection>,
  statesByCode: Map<string, IndiaState>,
  districtsByCode: Map<string, IndiaDistrict>
): { valid: boolean; error?: string } {
  if (!selection.stateCode || !statesByCode.has(selection.stateCode)) {
    return { valid: false, error: 'Please select a valid Indian State or Union Territory.' };
  }
  if (!selection.districtCode || !districtsByCode.has(selection.districtCode)) {
    return { valid: false, error: 'Please select a valid District within the selected State/UT.' };
  }
  const dist = districtsByCode.get(selection.districtCode)!;
  if (dist.stateCode !== selection.stateCode) {
    return {
      valid: false,
      error: `District "${dist.name}" does not belong to the selected State/UT.`,
    };
  }
  if (selection.pinCode && !isValidIndianPinCode(selection.pinCode)) {
    return { valid: false, error: 'PIN code must be a valid 6-digit Indian postal code.' };
  }
  return { valid: true };
}
