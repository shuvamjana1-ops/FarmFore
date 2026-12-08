#!/usr/bin/env node
/**
 * FarmFore Official India LGD Location Importer & Validator
 *
 * Imports official Government of India Local Government Directory (LGD) CSVs
 * (https://lgdirectory.gov.in/) into structured, versioned JSON files under src/data/india/.
 *
 * Usage:
 *   node scripts/import-india-lgd.mjs --dir /path/to/lgd-csvs --date 2026-12-08
 *
 * Expected CSV files in --dir (standard LGD column headers):
 *   - states*.csv
 *   - districts*.csv
 *   - subdistricts*.csv (optional)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(ROOT_DIR, 'src', 'data', 'india');

// Common English spelling variations and historical names mapped to official LGD codes
// Official LGD spellings remain canonical; aliases only improve searchability.
const STATE_ALIASES = {
  '21': ['Orissa'],
  '34': ['Pondicherry'],
  '5': ['Uttaranchal'],
  '33': ['Tamilnadu'],
  '38': ['Daman and Diu', 'Dadra and Nagar Haveli', 'DNHDD'],
  '7': ['New Delhi', 'NCT of Delhi', 'NCT Delhi'],
  '1': ['J&K', 'Jammu & Kashmir'],
  '35': ['Andaman & Nicobar', 'A&N Islands'],
  '19': ['WB', 'Paschim Banga'],
  '27': ['MH'],
  '9': ['UP'],
  '23': ['MP'],
  '28': ['AP'],
  '36': ['TS'],
  '29': ['KA'],
  '32': ['KL'],
  '24': ['GJ'],
  '3': ['PB'],
  '18': ['AS'],
};

const DISTRICT_ALIASES_BY_NAME = {
  'purba medinipur': ['East Midnapore', 'East Medinipur'],
  'paschim medinipur': ['West Midnapore', 'West Medinipur'],
  'purba bardhaman': ['East Burdwan', 'Bardhaman East', 'Burdwan'],
  'paschim bardhaman': ['West Burdwan', 'Bardhaman West', 'Asansol', 'Durgapur'],
  'north 24 parganas': ['North Twenty Four Parganas', 'Barasat'],
  'south 24 parganas': ['South Twenty Four Parganas', 'Alipore'],
  'cooch behar': ['Koch Bihar'],
  'hooghly': ['Hugli'],
  'howrah': ['Haora'],
  'bengaluru urban': ['Bangalore', 'Bangalore Urban'],
  'bengaluru rural': ['Bangalore Rural'],
  'mysuru': ['Mysore'],
  'belagavi': ['Belgaum'],
  'kalaburagi': ['Gulbarga'],
  'vijayapura': ['Bijapur'],
  'shivamogga': ['Shimoga'],
  'ballari': ['Bellary'],
  'mangaluru': ['Mangalore'],
  'dakshina kannada': ['Mangalore', 'South Canara'],
  'prayagraj': ['Allahabad'],
  'ayodhya': ['Faizabad'],
  'varanasi': ['Banaras', 'Benares', 'Kashi'],
  'chhatrapati sambhajinagar': ['Aurangabad'],
  'dharashiv': ['Osmanabad'],
  'ahilyanagar': ['Ahmadnagar', 'Ahmednagar'],
  'mumbai suburban': ['Bombay Suburban'],
  'mumbai': ['Bombay'],
  'gurugram': ['Gurgaon'],
  'nuh': ['Mewat'],
  'narmadapuram': ['Hoshangabad'],
  'kachchh': ['Kutch'],
  'vadodara': ['Baroda'],
  'thiruvananthapuram': ['Trivandrum'],
  'kozhikode': ['Calicut'],
  'ernakulam': ['Kochi', 'Cochin'],
  'thrissur': ['Trichur'],
  'kollam': ['Quilon'],
  'alappuzha': ['Alleppey'],
  'kannur': ['Cannanore'],
  'palakkad': ['Palghat'],
  'chennai': ['Madras'],
  'thoothukkudi': ['Tuticorin'],
  'tiruchirappalli': ['Trichy'],
  'visakhapatnam': ['Vizag'],
  'sri potti sriramulu nellore': ['Nellore'],
  'ysr kadapa': ['Cuddapah', 'Kadapa'],
  'khordha': ['Bhubaneswar', 'Khurda'],
  'baleshwar': ['Balasore'],
  'jajapur': ['Jajpur'],
  'kendujhar': ['Keonjhar'],
  'anugul': ['Angul'],
  'purbi champaran': ['East Champaran', 'Motihari'],
  'pashchim champaran': ['West Champaran', 'Bettiah'],
  'sas nagar': ['Mohali', 'Sahibzada Ajit Singh Nagar'],
  's.a.s nagar': ['Mohali', 'Sahibzada Ajit Singh Nagar'],
  'leh ladakh': ['Leh'],
};

// State/UT approximate geographic bounding boxes (latMin, latMax, lonMin, lonMax)
// Used strictly for validating geocoded coordinates belong to the selected state/UT (never used as fake weather coordinates).
const STATE_BOUNDS = {
  '35': [6.4, 14.0, 92.0, 94.5], // Andaman & Nicobar
  '28': [12.5, 19.3, 76.6, 84.9], // Andhra Pradesh
  '12': [26.5, 29.6, 91.4, 97.5], // Arunachal Pradesh
  '18': [24.0, 28.1, 89.6, 96.2], // Assam
  '10': [24.2, 27.6, 83.2, 88.4], // Bihar
  '4': [30.6, 30.85, 76.65, 76.9], // Chandigarh
  '22': [17.7, 24.2, 80.1, 84.5], // Chhattisgarh
  '38': [20.0, 20.8, 70.8, 73.3], // Dadra & Nagar Haveli and Daman & Diu
  '7': [28.35, 28.95, 76.8, 77.4], // Delhi
  '30': [14.8, 15.9, 73.6, 74.4], // Goa
  '24': [20.0, 24.8, 68.1, 74.6], // Gujarat
  '6': [27.6, 31.0, 74.4, 77.7], // Haryana
  '2': [30.3, 33.3, 75.5, 79.1], // Himachal Pradesh
  '1': [32.2, 35.2, 73.5, 76.8], // Jammu and Kashmir
  '20': [21.9, 25.4, 83.2, 87.9], // Jharkhand
  '29': [11.5, 18.6, 74.0, 78.7], // Karnataka
  '32': [8.1, 12.9, 74.8, 77.5], // Kerala
  '37': [32.2, 37.2, 75.5, 80.2], // Ladakh
  '31': [8.0, 12.6, 71.5, 74.2], // Lakshadweep
  '23': [21.0, 26.9, 73.9, 82.9], // Madhya Pradesh
  '27': [15.5, 22.1, 72.5, 81.0], // Maharashtra
  '14': [23.8, 25.8, 93.0, 94.8], // Manipur
  '17': [25.0, 26.2, 89.8, 92.9], // Meghalaya
  '15': [21.9, 24.6, 92.2, 93.5], // Mizoram
  '13': [25.1, 27.1, 93.3, 95.3], // Nagaland
  '21': [17.7, 22.7, 81.3, 87.6], // Odisha
  '34': [10.7, 17.0, 75.4, 82.3], // Puducherry (includes Mahe, Yanam, Karaikal)
  '3': [29.5, 32.6, 73.8, 77.0], // Punjab
  '8': [23.0, 30.3, 69.4, 78.3], // Rajasthan
  '11': [27.0, 28.2, 88.0, 89.0], // Sikkim
  '33': [8.0, 13.7, 76.2, 80.4], // Tamil Nadu
  '36': [15.8, 19.9, 77.2, 81.4], // Telangana
  '16': [22.9, 24.6, 91.1, 92.4], // Tripura
  '5': [28.7, 31.5, 77.5, 81.1], // Uttarakhand
  '9': [23.8, 30.5, 77.0, 84.7], // Uttar Pradesh
  '19': [21.4, 27.3, 85.8, 89.9], // West Bengal
};

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const headers = lines[0].split(',').map((s) => s.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const cols = [];
    let cur = '';
    let inQuotes = false;
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (ch === '"') {
        if (inQuotes && line[j + 1] === '"') {
          cur += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    rows.push(obj);
  }
  return rows;
}

function findCsv(dir, prefix) {
  const files = fs.readdirSync(dir);
  const match = files.find((f) => f.toLowerCase().startsWith(prefix) && f.toLowerCase().endsWith('.csv'));
  return match ? path.join(dir, match) : null;
}

function main() {
  const args = process.argv.slice(2);
  const dirFlagIdx = args.indexOf('--dir');
  const dateFlagIdx = args.indexOf('--date');
  const inputDir = dirFlagIdx >= 0 ? args[dirFlagIdx + 1] : '/tmp/lgd/out';
  const datasetDate = dateFlagIdx >= 0 ? args[dateFlagIdx + 1] : new Date().toISOString().slice(0, 10);

  if (!fs.existsSync(inputDir)) {
    console.error(`Input directory does not exist: ${inputDir}`);
    process.exit(1);
  }

  const statesCsvPath = findCsv(inputDir, 'states');
  const districtsCsvPath = findCsv(inputDir, 'districts');
  const subdistrictsCsvPath = findCsv(inputDir, 'subdistricts');

  if (!statesCsvPath || !districtsCsvPath) {
    console.error('Missing required states*.csv or districts*.csv in input directory.');
    process.exit(1);
  }

  const rawStates = parseCsv(fs.readFileSync(statesCsvPath, 'utf8'));
  const rawDistricts = parseCsv(fs.readFileSync(districtsCsvPath, 'utf8'));
  const rawSubdistricts = subdistrictsCsvPath
    ? parseCsv(fs.readFileSync(subdistrictsCsvPath, 'utf8'))
    : [];

  const seenStateCodes = new Set();
  const states = rawStates
    .map((row) => {
      const code = String(row['State Code'] || '').trim();
      const name = String(row['State Name (In English)'] || '').trim();
      const localName = String(row['State Name (In Local)'] || '').trim();
      const typeFlag = String(row['State or UT'] || '').trim().toUpperCase();
      const type = typeFlag === 'U' ? 'UT' : 'STATE';
      const census2011Code = String(row['Census 2011 Code'] || '').trim() || undefined;
      const version = Number(row['State Version'] || 1) || 1;
      const aliases = STATE_ALIASES[code] || [];
      const bounds = STATE_BOUNDS[code];

      if (!code || !name) {
        throw new Error(`Invalid state row: ${JSON.stringify(row)}`);
      }
      if (seenStateCodes.has(code)) {
        throw new Error(`Duplicate State LGD code detected: ${code}`);
      }
      seenStateCodes.add(code);

      return {
        code,
        name,
        localName: localName && localName.toLowerCase() !== name.toLowerCase() ? localName : undefined,
        type,
        version,
        census2011Code,
        ...(aliases.length > 0 ? { aliases } : {}),
        ...(bounds ? { bounds } : {}),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const stateByCode = new Map(states.map((s) => [s.code, s]));

  const seenDistrictCodes = new Set();
  const districts = rawDistricts
    .map((row) => {
      const code = String(row['District Code'] || '').trim();
      const stateCode = String(row['State Code'] || '').trim();
      const name = String(
        row['District Name(In English)'] || row['District Name (In English)'] || ''
      ).trim();
      const census2011Code = String(row['Census 2011 Code'] || '').trim();

      if (!code || !stateCode || !name) {
        throw new Error(`Invalid district row: ${JSON.stringify(row)}`);
      }
      if (!stateByCode.has(stateCode)) {
        throw new Error(`Orphan district ${name} (${code}) references unknown stateCode ${stateCode}`);
      }
      if (seenDistrictCodes.has(code)) {
        throw new Error(`Duplicate District LGD code detected: ${code}`);
      }
      seenDistrictCodes.add(code);

      const aliases = DISTRICT_ALIASES_BY_NAME[name.toLowerCase()] || [];

      return {
        code,
        name,
        stateCode,
        ...(census2011Code && census2011Code !== '0' ? { census2011Code } : {}),
        ...(aliases.length > 0 ? { aliases } : {}),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const districtByCode = new Map(districts.map((d) => [d.code, d]));

  const seenSubdistrictCodes = new Set();
  const subdistricts = rawSubdistricts
    .map((row) => {
      const code = String(row['Sub-district Code'] || '').trim();
      const districtCode = String(row['District Code'] || '').trim();
      const stateCode = String(row['State Code'] || '').trim();
      const name = String(row['Sub-district Name'] || '').trim();

      if (!code || !districtCode || !stateCode || !name) {
        throw new Error(`Invalid subdistrict row: ${JSON.stringify(row)}`);
      }
      if (!districtByCode.has(districtCode)) {
        throw new Error(
          `Orphan subdistrict ${name} (${code}) references unknown districtCode ${districtCode}`
        );
      }
      if (seenSubdistrictCodes.has(code)) {
        throw new Error(`Duplicate Sub-district LGD code detected: ${code}`);
      }
      seenSubdistrictCodes.add(code);

      return {
        code,
        name,
        districtCode,
        stateCode,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const statesCount = states.filter((s) => s.type === 'STATE').length;
  const utCount = states.filter((s) => s.type === 'UT').length;

  if (statesCount !== 28 || utCount !== 8) {
    throw new Error(`Expected 28 States and 8 UTs, found ${statesCount} States and ${utCount} UTs.`);
  }

  const metadata = {
    country: 'India',
    countryCode: 'IN',
    source: 'Local Government Directory (LGD), Ministry of Panchayati Raj, Government of India',
    sourceUrl: 'https://lgdirectory.gov.in/',
    archiveMirror: 'https://github.com/ramSeraph/opendata/releases/tag/lgd-latest',
    datasetVersion: `lgd-${datasetDate}`,
    lastUpdated: datasetDate,
    importedAt: new Date().toISOString(),
    counts: {
      states: statesCount,
      unionTerritories: utCount,
      totalStatesAndUTs: states.length,
      districts: districts.length,
      subdistricts: subdistricts.length,
    },
    validation: {
      duplicateStateCodes: 0,
      duplicateDistrictCodes: 0,
      duplicateSubdistrictCodes: 0,
      orphanDistricts: 0,
      orphanSubdistricts: 0,
    },
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'states.json'), JSON.stringify(states, null, 2) + '\n');
  fs.writeFileSync(path.join(OUTPUT_DIR, 'districts.json'), JSON.stringify(districts) + '\n');
  fs.writeFileSync(path.join(OUTPUT_DIR, 'subdistricts.json'), JSON.stringify(subdistricts) + '\n');
  fs.writeFileSync(path.join(OUTPUT_DIR, 'metadata.json'), JSON.stringify(metadata, null, 2) + '\n');

  console.log('[FarmFore LGD Import] Successfully imported and validated official India LGD dataset:');
  console.log(JSON.stringify(metadata.counts, null, 2));
}

main();
