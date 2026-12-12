import Dexie, { Table } from 'dexie';
import { 
  ScanRecord, 
  DiseaseHotspot, 
  WeatherData, 
  GovScheme, 
  SyncQueueItem, 
  UserSettings 
} from '../types';
import { APP_CONFIG } from '../config/appConfig';

export class CropGuardDB extends Dexie {
  scans!: Table<ScanRecord, number>;
  hotspots!: Table<DiseaseHotspot, number>;
  cachedWeather!: Table<WeatherData, number>;
  schemes!: Table<GovScheme, string>;
  syncQueue!: Table<SyncQueueItem, number>;
  settings!: Table<UserSettings, string>;

  constructor() {
    super('CropGuardDatabase');

    // Schema definition
    // Note: primary keys and indexed fields
    this.version(1).stores({
      scans: '++id, uuid, createdAt, crop, status, primaryDisease, confidence, isSynced, isProvisional',
      hotspots: '++id, clusterId, disease, dominantSeverity, lastReportedAt',
      cachedWeather: '++id, fetchedAt',
      schemes: 'id, category, lastVerified',
      syncQueue: '++id, uuid, timestamp, attempts',
      settings: 'id'
    });
  }
}

export const db = new CropGuardDB();

// Initialize default settings if not already present
export async function initializeSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('default');
  if (existing) {
    if (!existing.geminiApiKeyEncrypted || existing.geminiApiKeyEncrypted.includes('SYSTEM_DEFAULT')) {
      existing.geminiApiKeyEncrypted = APP_CONFIG.defaultGeminiApiKey;
      await db.settings.put(existing);
    }
    return existing;
  }

  const defaultSettings: UserSettings = {
    id: 'default',
    geminiApiKeyEncrypted: APP_CONFIG.defaultGeminiApiKey,
    geminiModel: APP_CONFIG.defaultModel,
    confidenceThreshold: APP_CONFIG.defaultConfidenceThreshold,
    language: 'en',
    lowDataMode: false,
    offlineFallbackEnabled: true,
    voiceTtsEnabled: true,
    defaultState: 'All',
    farmLocation: {
      latitude: 20.5937,
      longitude: 78.9629,
      name: 'Default Farm'
    }
  };

  await db.settings.put(defaultSettings);
  return defaultSettings;
}
