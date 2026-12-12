export type PlantPart = 'leaf' | 'fruit' | 'stem' | 'whole_plant' | 'other';
export type PlantStatus = 'healthy' | 'diseased' | 'pest_damage' | 'nutrient_deficiency' | 'uncertain';
export type SeverityLevel = 'low' | 'moderate' | 'high';

export interface DiseaseCandidate {
  disease: string;
  scientific_name: string;
  confidence: number; // 0 to 1
  evidence: string;
}

export interface GeminiPredictionResponse {
  is_plant: boolean;
  crop: string;
  plant_part: PlantPart;
  status: PlantStatus;
  predictions: DiseaseCandidate[];
  severity: SeverityLevel;
  image_quality_issues: string[];
  recommended_next_photo: string | null;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
}

export interface ScanRecord {
  id?: number;
  uuid: string;
  createdAt: number;
  thumbnailBase64: string;
  originalImageKey?: string;
  crop: string;
  plantPart: PlantPart;
  status: PlantStatus;
  primaryDisease: string;
  scientificName: string;
  confidence: number; // 0 to 1
  severity: SeverityLevel;
  candidates: DiseaseCandidate[];
  evidence: string;
  imageQualityIssues: string[];
  recommendedNextPhoto: string | null;
  location?: GeoLocation;
  isSynced: boolean;
  isProvisional: boolean; // True if computed via offline fallback
  source: 'gemini' | 'on-device-fallback';
}

export interface DiseaseHotspot {
  id?: number;
  clusterId: string;
  disease: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  caseCount: number;
  severityScore: number; // 1 to 5
  dominantSeverity: SeverityLevel;
  trend: 'rising' | 'stable' | 'falling';
  lastReportedAt: number;
  sampleEventIds: string[];
}

export interface TreatmentControls {
  organicCultural: string[];
  chemicalOptions: {
    activeIngredient: string;
    targetStage: string;
    dosage: string;
    applicationMethod: string;
    sprayTiming: string;
    intervalDays: number;
    phiDays: number; // Pre-Harvest Interval in days
    reiHours: number; // Re-Entry Interval in hours
  }[];
}

export interface TreatmentSafety {
  ppeRequired: string[];
  mixingHandling: string[];
  storageDisposal: string[];
  environmentalPrecautions: {
    beeProtection: string;
    waterProtection: string;
  };
  firstAid: string;
  poisonHelpline: string;
}

export interface DiseaseKnowledge {
  id: string;
  crop: string;
  diseaseName: string;
  scientificName: string;
  cause: string;
  symptoms: string[];
  controls: TreatmentControls;
  safety: TreatmentSafety;
  disclaimer: string;
  isCurated: boolean; // true = curated offline DB, false = Gemini enriched
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  currentTemp: number;
  tempMax: number;
  tempMin: number;
  humidity: number;
  weatherCode: number;
  weatherText: string;
  windSpeed: number;
  precipitationProb: number;
  forecastDaily: {
    date: string;
    tempMax: number;
    tempMin: number;
    precipitationProb: number;
    humidity: number;
    weatherCode: number;
  }[];
  diseaseRiskFactors: {
    fungalRisk: 'low' | 'medium' | 'high';
    bacterialRisk: 'low' | 'medium' | 'high';
    pestRisk: 'low' | 'medium' | 'high';
    sprayRecommendation: 'favorable' | 'caution_wind' | 'avoid_rain' | 'unfavorable';
    adviceNotes: string;
  };
  fetchedAt: number;
}

export interface GovScheme {
  id: string;
  name: string;
  category: 'insurance' | 'subsidy' | 'credit' | 'equipment' | 'soil_health' | 'training';
  benefits: string;
  eligibility: string;
  documentsRequired: string[];
  howToApply: string;
  officialLink: string;
  deadline: string;
  lastVerified: string;
  applicableStates: string[]; // ["All", "Kerala", "Punjab", etc.]
  targetCrops: string[];
  minLandAcre?: number;
  maxLandAcre?: number;
}

export interface SyncQueueItem {
  id?: number;
  uuid: string;
  imageDataBase64: string;
  location?: GeoLocation;
  timestamp: number;
  attempts: number;
  lastAttemptAt?: number;
  error?: string;
}

export interface UserSettings {
  id?: string; // 'default'
  geminiApiKeyEncrypted?: string;
  geminiModel: string;
  confidenceThreshold: number; // default 0.60
  language: 'en' | 'hi';
  lowDataMode: boolean;
  offlineFallbackEnabled: boolean;
  voiceTtsEnabled: boolean;
  farmLocation?: {
    latitude: number;
    longitude: number;
    name: string;
  };
  defaultState: string;
}
