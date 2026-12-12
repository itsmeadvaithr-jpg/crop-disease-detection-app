export interface RegionConfig {
  countryCode: string;
  countryName: string;
  defaultCenter: [number, number]; // [lat, lng]
  defaultZoom: number;
  kisanCallCenterNumber: string;
  emergencyPoisonHelpline: string;
  nationalAgriPortalUrl: string;
  statesList: string[];
  popularCrops: string[];
}

export const INDIA_REGION_CONFIG: RegionConfig = {
  countryCode: 'IN',
  countryName: 'India',
  defaultCenter: [20.5937, 78.9629],
  defaultZoom: 5,
  kisanCallCenterNumber: '1800-180-1551',
  emergencyPoisonHelpline: '1800-116-117 (National Poisons Info Centre)',
  nationalAgriPortalUrl: 'https://farmer.gov.in',
  statesList: [
    'All',
    'Andhra Pradesh',
    'Assam',
    'Bihar',
    'Gujarat',
    'Haryana',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Tamil Nadu',
    'Telangana',
    'Uttar Pradesh',
    'West Bengal'
  ],
  popularCrops: [
    'Cardamom',
    'Cowpea',
    'Bitter Gourd',
    'Nutmeg',
    'Tomato',
    'Potato',
    'Banana',
    'Chilli'
  ]
};

export const currentRegion = INDIA_REGION_CONFIG;
