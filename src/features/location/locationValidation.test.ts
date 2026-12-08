import test from 'node:test';
import assert from 'node:assert/strict';
import statesData from '../../data/india/states.json';
import districtsData from '../../data/india/districts.json';
import subdistrictsData from '../../data/india/subdistricts.json';
import metadataData from '../../data/india/metadata.json';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
  formatFullIndianLocation,
  getAllStatesAndUTs,
  getDistrictsByStateCode,
  getDistrictsCodeMap,
  getLocationDatasetMetadata,
  getStatesCodeMap,
  searchDistricts,
  searchStates,
} from './locationService';
import {
  areCoordinatesValidForState,
  validateIndiaLocationDataset,
  validateLocationSelection,
} from './locationValidation';
import { fetchLocationMarketIntelligence } from '../market/marketService';
import {
  buildLocationAwareFarmContext,
  buildLocationAwarePrompt,
  detectIndianSeason,
} from '../recommendations/locationAwareAI';
import { buildGroundedDemoAdvice } from '../../services/bedrockService';
import type { Farm, Farmer, IndiaDistrict, IndiaState, IndiaSubdistrict } from '../../types';

const states = statesData as IndiaState[];
const districts = districtsData as IndiaDistrict[];
const subdistricts = subdistrictsData as IndiaSubdistrict[];

// Check 1 & 2: All 28 Indian states and all 8 Union Territories present with official LGD codes
test('1 & 2. India LGD dataset contains exactly 28 States and 8 Union Territories with 0 integrity errors', () => {
  const report = validateIndiaLocationDataset({ states, districts, subdistricts });
  assert.equal(report.valid, true, `Dataset errors: ${report.errors.join('; ')}`);
  assert.equal(report.statesCount, 28);
  assert.equal(report.utCount, 8);
  assert.equal(getAllStatesAndUTs().length, 36);
  assert.equal(report.duplicateStateCodes.length, 0);
  assert.equal(report.duplicateDistrictCodes.length, 0);
  assert.equal(report.duplicateSubdistrictCodes.length, 0);
  assert.equal(report.orphanDistricts.length, 0);
  assert.equal(report.orphanSubdistricts.length, 0);
  assert.ok(report.districtsCount >= 750, `Expected >= 750 official districts, got ${report.districtsCount}`);
  assert.ok(report.subdistrictsCount >= 6000, `Expected >= 6000 subdistricts, got ${report.subdistrictsCount}`);

  // Verify key official states & UTs exist
  assert.ok(findStateByNameOrAlias('West Bengal'));
  assert.ok(findStateByNameOrAlias('Maharashtra'));
  assert.ok(findStateByNameOrAlias('Ladakh'));
  assert.ok(findStateByNameOrAlias('Andaman and Nicobar Islands'));
  assert.ok(findStateByNameOrAlias('Dadra and Nagar Haveli and Daman and Diu'));

  const meta = getLocationDatasetMetadata();
  assert.equal(meta.counts.states, 28);
  assert.equal(meta.counts.unionTerritories, 8);
  assert.equal(meta.lastUpdated, metadataData.lastUpdated);
});

// Check 3 & 4: State-to-district filtering & cascading relationship validation
test('3 & 4. District filtering strictly matches parent state and rejects mismatched state/district pairs', () => {
  const wb = findStateByNameOrAlias('West Bengal');
  const mh = findStateByNameOrAlias('Maharashtra');
  assert.ok(wb && mh);

  const wbDistricts = getDistrictsByStateCode(wb.code);
  const mhDistricts = getDistrictsByStateCode(mh.code);

  assert.ok(wbDistricts.length >= 23, 'West Bengal should have >= 23 official districts');
  assert.ok(mhDistricts.length >= 36, 'Maharashtra should have >= 36 official districts');
  assert.ok(wbDistricts.every((d) => d.stateCode === wb.code));
  assert.ok(mhDistricts.every((d) => d.stateCode === mh.code));

  const purbaMedinipur = findDistrictByNameOrAlias('Purba Medinipur', wb.code);
  const nashik = findDistrictByNameOrAlias('Nashik', mh.code);
  assert.ok(purbaMedinipur && nashik);

  // Valid pair
  const validSelection = validateLocationSelection(
    {
      country: 'India',
      stateCode: wb.code,
      stateName: wb.name,
      districtCode: purbaMedinipur.code,
      districtName: purbaMedinipur.name,
      pinCode: '721636',
    },
    getStatesCodeMap(),
    getDistrictsCodeMap()
  );
  assert.equal(validSelection.valid, true);

  // Mismatched pair (Maharashtra district under West Bengal state) must fail validation
  const mismatchedSelection = validateLocationSelection(
    {
      country: 'India',
      stateCode: wb.code,
      stateName: wb.name,
      districtCode: nashik.code,
      districtName: nashik.name,
    },
    getStatesCodeMap(),
    getDistrictsCodeMap()
  );
  assert.equal(mismatchedSelection.valid, false);
});

// Check 5: Spelling variations & alias search
test('5. Search supports common spelling variations and official aliases', () => {
  const wb = findStateByNameOrAlias('West Bengal')!;
  const ka = findStateByNameOrAlias('Karnataka')!;

  const eastMidnapore = searchDistricts(wb.code, 'East Midnapore');
  assert.ok(
    eastMidnapore.some((d) => d.name === 'Purba Medinipur'),
    'East Midnapore should match Purba Medinipur'
  );

  const bangalore = searchDistricts(ka.code, 'Bangalore');
  assert.ok(
    bangalore.some((d) => d.name.includes('Bengaluru')),
    'Bangalore should match Bengaluru Urban/Rural'
  );

  const orissa = searchStates('Orissa');
  assert.ok(
    orissa.some((s) => s.name === 'Odisha'),
    'Orissa alias should match Odisha'
  );
});

// Check 6: Coordinate bounds validation for India and specific states
test('6. Coordinate validation enforces India and parent state geographic bounds', () => {
  const wb = findStateByNameOrAlias('West Bengal')!;
  const mh = findStateByNameOrAlias('Maharashtra')!;

  assert.equal(areCoordinatesValidForState(22.42, 87.32), true); // Purba Medinipur in India
  assert.equal(areCoordinatesValidForState(19.9975, 73.7898), true); // Nashik in India
  assert.equal(areCoordinatesValidForState(51.5074, -0.1278), false); // London outside India

  assert.equal(areCoordinatesValidForState(22.42, 87.32, wb), true);
  assert.equal(areCoordinatesValidForState(19.9975, 73.7898, wb), false); // Nashik is not in WB
  assert.equal(areCoordinatesValidForState(19.9975, 73.7898, mh), true);
});

// Check 7 & 8: Location-strict market data — nearby markets clearly labelled, never unrelated state substitution
test('7 & 8. Market intelligence strictly scopes to selected location and never substitutes unrelated state prices', async () => {
  // Nashik Grapes -> finds Nashik markets in Maharashtra
  const nashikGrapes = await fetchLocationMarketIntelligence({
    cropName: 'Grapes',
    stateName: 'Maharashtra',
    districtName: 'Nashik',
    mode: 'demo',
    allowDemoFallback: true,
  });
  assert.equal(nashikGrapes.estimate.available, true);
  assert.equal(nashikGrapes.estimate.state, 'Maharashtra');
  assert.equal(nashikGrapes.estimate.district, 'Nashik');
  assert.equal(nashikGrapes.estimate.isNearbyMarket, false);
  assert.ok(
    nashikGrapes.estimate.minPrice !== undefined && nashikGrapes.estimate.maxPrice !== undefined
  );

  // Purba Medinipur Rice -> finds Purba Medinipur mandi in West Bengal
  const medinipurRice = await fetchLocationMarketIntelligence({
    cropName: 'Rice',
    stateName: 'West Bengal',
    districtName: 'Purba Medinipur',
    mode: 'demo',
    allowDemoFallback: true,
  });
  assert.equal(medinipurRice.estimate.available, true);
  assert.equal(medinipurRice.estimate.state, 'West Bengal');
  assert.equal(medinipurRice.estimate.district, 'Purba Medinipur');

  // State with no sample records for Grapes (e.g., Ladakh / Leh) -> MUST return unavailable, never Maharashtra prices
  const ladakhGrapes = await fetchLocationMarketIntelligence({
    cropName: 'Grapes',
    stateName: 'Ladakh',
    districtName: 'Leh Ladakh',
    mode: 'demo',
    allowDemoFallback: true,
  });
  assert.equal(ladakhGrapes.estimate.available, false);
  assert.equal(ladakhGrapes.estimate.comparisons.length, 0);

  // Same state (West Bengal) but different district with no local tomato mandi -> flags nearby WB market clearly
  const bankuraTomato = await fetchLocationMarketIntelligence({
    cropName: 'Tomato',
    stateName: 'West Bengal',
    districtName: 'Bankura',
    mode: 'demo',
    allowDemoFallback: true,
  });
  assert.equal(bankuraTomato.estimate.available, true);
  assert.equal(bankuraTomato.estimate.state, 'West Bengal');
  assert.equal(bankuraTomato.estimate.isNearbyMarket, true);
});

// Check 9 & 10: Location-aware AI differentiates Purba Medinipur paddy vs Nashik grapes & formats full location
test('9 & 10. Location-aware AI builds distinct location-grounded prompts and fallback guidance', () => {
  const wbFarmer: Farmer = {
    id: 'f-wb',
    name: 'Ramesh',
    email: 'wb@example.com',
    preferredLanguage: 'bn',
    country: 'India',
    stateCode: '19',
    stateName: 'West Bengal',
    districtCode: '317',
    districtName: 'Purba Medinipur',
    village: 'Tamluk',
    district: 'Purba Medinipur',
    state: 'West Bengal',
    createdAt: '2026-07-10T00:00:00Z',
  };
  const wbFarm: Farm = {
    id: 'farm-wb',
    farmerId: 'f-wb',
    cropName: 'Rice',
    landSize: 2.0,
    sowingDate: '2026-07-05',
    latitude: 22.3,
    longitude: 87.92,
    locationSource: 'village-geocoded',
    createdAt: '2026-07-10T00:00:00Z',
  };

  const mhFarmer: Farmer = {
    id: 'f-mh',
    name: 'Suresh',
    email: 'mh@example.com',
    preferredLanguage: 'mr',
    country: 'India',
    stateCode: '27',
    stateName: 'Maharashtra',
    districtCode: '487',
    districtName: 'Nashik',
    village: 'Niphad',
    district: 'Nashik',
    state: 'Maharashtra',
    createdAt: '2026-11-15T00:00:00Z',
  };
  const mhFarm: Farm = {
    id: 'farm-mh',
    farmerId: 'f-mh',
    cropName: 'Grapes',
    landSize: 2.5,
    sowingDate: '2026-11-10',
    latitude: 20.08,
    longitude: 74.1,
    locationSource: 'village-geocoded',
    createdAt: '2026-11-15T00:00:00Z',
  };

  assert.equal(detectIndianSeason('2026-07-05'), 'Kharif');
  assert.equal(detectIndianSeason('2026-11-10'), 'Rabi');
  assert.equal(detectIndianSeason('2026-04-10'), 'Zaid');

  assert.equal(
    formatFullIndianLocation({
      village: 'Tamluk',
      districtName: 'Purba Medinipur',
      stateName: 'West Bengal',
      country: 'India',
    }),
    'Tamluk, Purba Medinipur, West Bengal, India'
  );

  const wbContext = buildLocationAwareFarmContext({
    farmer: wbFarmer,
    farm: wbFarm,
    weather: null,
    risk: null,
    market: null,
  }) as unknown as Record<string, unknown>;
  const mhContext = buildLocationAwareFarmContext({
    farmer: mhFarmer,
    farm: mhFarm,
    weather: null,
    risk: null,
    market: null,
  }) as unknown as Record<string, unknown>;

  const wbPrompt = buildLocationAwarePrompt({
    question: 'What should I do today?',
    language: 'bn',
    context: wbContext,
  });
  const mhPrompt = buildLocationAwarePrompt({
    question: 'What should I do today?',
    language: 'mr',
    context: mhContext,
  });

  assert.ok(wbPrompt.includes('Purba Medinipur') && wbPrompt.includes('Kharif') && wbPrompt.includes('Bengali'));
  assert.ok(mhPrompt.includes('Nashik') && mhPrompt.includes('Rabi') && mhPrompt.includes('Marathi'));
  assert.notEqual(wbPrompt, mhPrompt);

  const wbAdvice = buildGroundedDemoAdvice({
    question: 'What should I do today?',
    language: 'en',
    context: wbContext,
  }).recommendation;
  const mhAdvice = buildGroundedDemoAdvice({
    question: 'What should I do today?',
    language: 'en',
    context: mhContext,
  }).recommendation;
  assert.ok(wbAdvice.includes('Purba Medinipur') && wbAdvice.includes('Rice'));
  assert.ok(mhAdvice.includes('Nashik') && mhAdvice.includes('Grapes'));
  assert.notEqual(wbAdvice, mhAdvice);
});
