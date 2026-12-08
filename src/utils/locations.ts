import { getAllStatesAndUTs } from '../features/location/locationService';

export interface IndianDistrictCoord {
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  defaultMarkets: string[];
}

/**
 * Curated verified representative coordinates for major Indian agricultural districts
 * (used strictly as exact-district offline fallback when Open-Meteo Geocoding is unreachable;
 * live geocoding resolves all 790 districts + villages across all 28 states & 8 UTs).
 */
export const KNOWN_DISTRICTS: IndianDistrictCoord[] = [
  {
    district: 'Purba Bardhaman',
    state: 'West Bengal',
    latitude: 23.2324,
    longitude: 87.8615,
    defaultMarkets: ['Kalna Krishi Mandi', 'Katwa Regulated Market', 'Memari Mandi'],
  },
  {
    district: 'Purba Medinipur',
    state: 'West Bengal',
    latitude: 22.0544,
    longitude: 87.9163,
    defaultMarkets: ['Tamluk Regulated Market', 'Contai Krishi Mandi', 'Egra Market'],
  },
  {
    district: 'Paschim Medinipur',
    state: 'West Bengal',
    latitude: 22.4257,
    longitude: 87.3199,
    defaultMarkets: ['Midnapore Krishi Mandi', 'Ghatal Regulated Market', 'Kharagpur Mandi'],
  },
  {
    district: 'Hooghly',
    state: 'West Bengal',
    latitude: 22.8963,
    longitude: 88.2461,
    defaultMarkets: ['Sheoraphuli Market', 'Tarakeswar Krishi Mandi', 'Singur Sub-Mandi'],
  },
  {
    district: 'Nadia',
    state: 'West Bengal',
    latitude: 23.471,
    longitude: 88.5565,
    defaultMarkets: ['Krishnanagar Mandi', 'Ranaghat Regulated Market', 'Kalyani Haat'],
  },
  {
    district: 'Nashik',
    state: 'Maharashtra',
    latitude: 19.9975,
    longitude: 73.7898,
    defaultMarkets: ['Lasalgaon APMC', 'Pimpalgaon Baswant Mandi', 'Nashik Main APMC'],
  },
  {
    district: 'Pune',
    state: 'Maharashtra',
    latitude: 18.5204,
    longitude: 73.8567,
    defaultMarkets: ['Gultekdi Market Yard', 'Narayangaon Sub-Mandi', 'Baramati APMC'],
  },
  {
    district: 'Varanasi',
    state: 'Uttar Pradesh',
    latitude: 25.3176,
    longitude: 82.9739,
    defaultMarkets: ['Paharia Mandi', 'Chandauli Krishi Mandi', 'Mirzapur Mandi'],
  },
  {
    district: 'Agra',
    state: 'Uttar Pradesh',
    latitude: 27.1767,
    longitude: 78.0081,
    defaultMarkets: ['Sikandra Mandi', 'Khandauli Sub-Mandi', 'Fatehabad Mandi'],
  },
  {
    district: 'Patna',
    state: 'Bihar',
    latitude: 25.5941,
    longitude: 85.1376,
    defaultMarkets: ['Mussalahpur Haat', 'Bihta Krishi Bazar', 'Barh Mandi'],
  },
  {
    district: 'Indore',
    state: 'Madhya Pradesh',
    latitude: 22.7196,
    longitude: 75.8577,
    defaultMarkets: ['Devi Ahilya Bai Holkar Mandi', 'Mhow Krishi Upaj Mandi', 'Dewas Mandi'],
  },
  {
    district: 'Guntur',
    state: 'Andhra Pradesh',
    latitude: 16.3067,
    longitude: 80.4365,
    defaultMarkets: ['Guntur Mirchi Yard', 'Tenali Agricultural Market', 'Mangalagiri Market'],
  },
  {
    district: 'Ludhiana',
    state: 'Punjab',
    latitude: 30.901,
    longitude: 75.8573,
    defaultMarkets: ['Ludhiana New Grain Market', 'Khanna Mandi', 'Jagraon Mandi'],
  },
  {
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    latitude: 11.0168,
    longitude: 76.9558,
    defaultMarkets: ['Pollachi Market', 'Mettupalayam Market', 'Coimbatore Uzhavar Sandhai'],
  },
  {
    district: 'Rajkot',
    state: 'Gujarat',
    latitude: 22.3039,
    longitude: 70.8022,
    defaultMarkets: ['Gondal APMC', 'Rajkot Marketing Yard', 'Jasdan APMC'],
  },
  {
    district: 'Jaipur',
    state: 'Rajasthan',
    latitude: 26.9124,
    longitude: 75.7873,
    defaultMarkets: ['Muhana Mandi', 'Chomu Krishi Upaj Mandi', 'Bassi Mandi'],
  },
  {
    district: 'Mysuru',
    state: 'Karnataka',
    latitude: 12.2958,
    longitude: 76.6394,
    defaultMarkets: ['Mysuru Bandipalya APMC', 'Nanjangud APMC', 'Hunsur APMC'],
  },
  {
    district: 'Thrissur',
    state: 'Kerala',
    latitude: 10.5276,
    longitude: 76.2144,
    defaultMarkets: ['Thrissur Sakthan Market', 'Chalakudy Market', 'Irinjalakuda Market'],
  },
  {
    district: 'Cuttack',
    state: 'Odisha',
    latitude: 20.4625,
    longitude: 85.883,
    defaultMarkets: ['Chhatra Bazar', 'Banki RMC', 'Athagarh Mandi'],
  },
  {
    district: 'Kamrup',
    state: 'Assam',
    latitude: 26.3161,
    longitude: 91.5984,
    defaultMarkets: ['Pamohi Wholesale Market', 'Rangia Market', 'Chaygaon Market'],
  },
  {
    district: 'Leh Ladakh',
    state: 'Ladakh',
    latitude: 34.1526,
    longitude: 77.5771,
    defaultMarkets: ['Leh Main Vegetable Market'],
  },
];

export const SUPPORTED_CROPS = [
  'Rice (Paddy)',
  'Wheat',
  'Tomato',
  'Potato',
  'Onion',
  'Grapes',
  'Mustard',
  'Maize',
  'Cotton',
  'Soybean',
  'Groundnut',
  'Sugarcane',
  'Vegetables',
  'Brinjal',
  'Chilli',
] as const;

export const SUPPORTED_STATES: string[] = getAllStatesAndUTs().map((s) => s.name);

/**
 * Exact-district local coordinate lookup (never substitutes an unrelated state capital).
 */
export function lookupDistrictCoordinates(
  district: string,
  state?: string
): { latitude: number; longitude: number; matched: boolean } {
  const normalizedDistrict = district.trim().toLowerCase();
  const normalizedState = (state || '').trim().toLowerCase();

  const exact = KNOWN_DISTRICTS.find(
    (item) =>
      item.district.toLowerCase() === normalizedDistrict &&
      (!normalizedState || item.state.toLowerCase() === normalizedState)
  );
  if (exact) {
    return { latitude: exact.latitude, longitude: exact.longitude, matched: true };
  }

  return { latitude: 23.2324, longitude: 87.8615, matched: false };
}
