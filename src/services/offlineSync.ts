import { db } from './db';
import { GeminiService } from './gemini';
import { APP_CONFIG } from '../config/appConfig';

/**
 * Background Offline Sync Coordinator
 * Iterates through Dexie's syncQueue when internet connectivity is active and a real cloud key exists,
 * calls Gemini Vision API, updates existing scans from provisional to authoritative,
 * and removes successfully processed items from the queue.
 */
export class OfflineSyncCoordinator {
  private static isSyncing = false;

  public static async processQueue(): Promise<{ processed: number; errors: number }> {
    if (this.isSyncing || !navigator.onLine) {
      return { processed: 0, errors: 0 };
    }

    const settings = await db.settings.get('default');
    const apiKey = settings?.geminiApiKeyEncrypted || APP_CONFIG.defaultGeminiApiKey;

    if (!GeminiService.hasUsableCloudKey(apiKey)) {
      return { processed: 0, errors: 0 };
    }

    this.isSyncing = true;
    const queuedItems = await db.syncQueue.toArray();
    let processed = 0;
    let errors = 0;

    for (const item of queuedItems) {
      try {
        const existingScan = await db.scans.where('uuid').equals(item.uuid).first();
        const outcome = await GeminiService.analyzeCropImageWithSource(
          apiKey,
          item.imageDataBase64,
          settings?.geminiModel || APP_CONFIG.defaultModel,
          existingScan?.crop && existingScan.crop !== 'Unknown' ? existingScan.crop : undefined
        );

        if (outcome.source !== 'gemini') {
          continue;
        }

        const geminiRes = outcome.response;
        const topPrediction = geminiRes.predictions[0] || {
          disease: geminiRes.status === 'healthy' ? 'Healthy Plant' : 'Unspecified Symptom',
          scientific_name: '',
          confidence: geminiRes.status === 'healthy' ? 0.90 : 0.45,
          evidence: 'Normal foliar coloration'
        };

        if (existingScan && existingScan.id) {
          await db.scans.update(existingScan.id, {
            crop: geminiRes.crop,
            plantPart: geminiRes.plant_part,
            status: geminiRes.status,
            primaryDisease: topPrediction.disease,
            scientificName: topPrediction.scientific_name,
            confidence: topPrediction.confidence,
            severity: geminiRes.severity,
            candidates: geminiRes.predictions,
            evidence: topPrediction.evidence,
            imageQualityIssues: geminiRes.image_quality_issues,
            recommendedNextPhoto: geminiRes.recommended_next_photo || null,
            isSynced: true,
            isProvisional: false,
            source: 'gemini'
          });
        }

        if (item.id) {
          await db.syncQueue.delete(item.id);
        }
        processed++;
      } catch (err: any) {
        console.error(`Sync error on item ${item.uuid}:`, err);
        errors++;
        if (item.id) {
          await db.syncQueue.update(item.id, {
            attempts: (item.attempts || 0) + 1,
            lastAttemptAt: Date.now(),
            error: err.message
          });
        }
      }
    }

    this.isSyncing = false;
    return { processed, errors };
  }
}
