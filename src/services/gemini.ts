import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { DiseaseKnowledge, GeminiPredictionResponse, ScanRecord } from '../types';
import { GEMINI_RESPONSE_SCHEMA, GEMINI_VISION_SYSTEM_INSTRUCTION } from '../prompts/visionPrompt';
import { OnDeviceFallbackClassifier } from '../features/scan/OnDeviceFallback';

// Zod schema to enforce strict response validation
export const GeminiResponseZodSchema = z.object({
  is_plant: z.boolean(),
  crop: z.string(),
  plant_part: z.enum(['leaf', 'fruit', 'stem', 'whole_plant', 'other']),
  status: z.enum(['healthy', 'diseased', 'pest_damage', 'nutrient_deficiency', 'uncertain']),
  predictions: z.array(
    z.object({
      disease: z.string(),
      scientific_name: z.string(),
      confidence: z.number().min(0).max(1),
      evidence: z.string()
    })
  ),
  severity: z.enum(['low', 'moderate', 'high']),
  image_quality_issues: z.array(z.string()),
  recommended_next_photo: z.string().nullable().optional()
});

const TreatmentPlanZodSchema = z.object({
  cause: z.string(),
  symptoms: z.array(z.string()).min(1),
  controls: z.object({
    organicCultural: z.array(z.string()).min(1),
    chemicalOptions: z.array(
      z.object({
        activeIngredient: z.string(),
        targetStage: z.string(),
        dosage: z.string(),
        applicationMethod: z.string(),
        sprayTiming: z.string(),
        intervalDays: z.number(),
        phiDays: z.number(),
        reiHours: z.number()
      })
    )
  }),
  safety: z.object({
    ppeRequired: z.array(z.string()),
    mixingHandling: z.array(z.string()),
    storageDisposal: z.array(z.string()),
    environmentalPrecautions: z.object({
      beeProtection: z.string(),
      waterProtection: z.string()
    }),
    firstAid: z.string(),
    poisonHelpline: z.string()
  }),
  disclaimer: z.string()
});

const MODEL_FALLBACK_CHAIN = ['gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-2.5-flash-lite'];

export class QuotaExceededError extends Error {
  public readonly isQuotaError = true;
  constructor(
    message: string = 'Gemini API quota limit exceeded (429). Please enter a new Google AI Studio API key.'
  ) {
    super(message);
    this.name = 'QuotaExceededError';
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof QuotaExceededError || (err as any)?.isQuotaError) return true;
  const msg = `${(err as any)?.message || err}`.toLowerCase();
  const status = (err as any)?.status;
  return (
    status === 429 ||
    msg.includes('429') ||
    msg.includes('exceeded your current quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit')
  );
}

export interface AnalysisOutcome {
  response: GeminiPredictionResponse;
  source: 'gemini' | 'on-device-fallback';
  quotaExceeded?: boolean;
}

export class GeminiService {
  /**
   * Check whether a real user/env Gemini API key is configured (not the dummy placeholder).
   */
  public static hasUsableCloudKey(apiKey?: string): boolean {
    if (!apiKey) return false;
    const trimmed = apiKey.trim();
    return (
      trimmed.length >= 20 &&
      !trimmed.includes('SYSTEM_DEFAULT')
    );
  }

  /**
   * Validate if the provided API key works against live Gemini API
   */
  public static async testApiKey(apiKey: string): Promise<{ valid: boolean; error?: string }> {
    if (!apiKey || apiKey.trim().length < 10) {
      return { valid: false, error: 'Key is too short or empty' };
    }
    if (apiKey.includes('SYSTEM_DEFAULT')) {
      return { valid: false, error: 'Placeholder key cannot access Gemini Cloud. Paste a Google AI Studio key (AIza...).' };
    }

    const genAI = new GoogleGenerativeAI(apiKey.trim());
    let lastError = 'Invalid API Key';

    for (const modelName of MODEL_FALLBACK_CHAIN) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent('Reply with OK');
        const response = await result.response;
        if (response.text()) {
          return { valid: true };
        }
      } catch (err: any) {
        lastError = err.message || 'API validation error';
        if (err.status === 429 || lastError.includes('429')) {
          return { valid: false, error: 'Rate limit reached (429). Key appears valid, please wait a moment.' };
        }
        if (lastError.includes('API_KEY_INVALID') || lastError.toLowerCase().includes('invalid api key')) {
          return { valid: false, error: 'API key is invalid. Please verify it in Google AI Studio.' };
        }
      }
    }

    return { valid: false, error: lastError };
  }

  /**
   * Run Gemini Vision Disease Diagnosis on a base64 image with Zod validation,
   * one automatic retry on malformed output, and deterministic on-device fallback.
   */
  public static async analyzeCropImage(
    apiKey: string,
    base64DataUrl: string,
    modelName: string = 'gemini-2.5-flash',
    cropHint?: string
  ): Promise<GeminiPredictionResponse> {
    const outcome = await this.analyzeCropImageWithSource(apiKey, base64DataUrl, modelName, cropHint);
    return outcome.response;
  }

  public static async analyzeCropImageWithSource(
    apiKey: string,
    base64DataUrl: string,
    modelName: string = 'gemini-2.5-flash',
    cropHint?: string
  ): Promise<AnalysisOutcome> {
    if (!this.hasUsableCloudKey(apiKey) || !navigator.onLine) {
      const localRes = await OnDeviceFallbackClassifier.predict(base64DataUrl, cropHint);
      return { response: localRes, source: 'on-device-fallback' };
    }

    const match = base64DataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) {
      throw new Error('Invalid image base64 format');
    }
    const mimeType = match[1];
    const base64Data = match[2];

    const genAI = new GoogleGenerativeAI(apiKey.trim());
    const modelsToTry = [modelName, ...MODEL_FALLBACK_CHAIN.filter((m) => m !== modelName)];

    const cropContext =
      cropHint && cropHint !== 'Auto'
        ? `Farmer indicates this crop may be: ${cropHint}. Verify visibly against the image.`
        : 'Identify the crop species automatically from visible leaf/plant features.';

    const prompt = `Analyze this crop or plant image. ${cropContext} Determine if it is a plant, identify the crop species and plant part, diagnose any diseases/pests/deficiencies, evaluate severity, report any image blur/lighting defects, and output strictly formatted JSON matching the schema.`;

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType
      }
    };

    let sawQuotaError = false;

    for (const candidateModel of modelsToTry) {
      // Up to 2 attempts per model (initial + 1 retry on JSON/Zod failure)
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const model = genAI.getGenerativeModel({
            model: candidateModel,
            systemInstruction: GEMINI_VISION_SYSTEM_INSTRUCTION,
            generationConfig: {
              responseMimeType: 'application/json',
              responseSchema: GEMINI_RESPONSE_SCHEMA,
              temperature: 0.1
            }
          });

          const result = await model.generateContent([prompt, imagePart]);
          const response = await result.response;
          let cleanedJson = response.text().trim();

          if (cleanedJson.startsWith('```json')) {
            cleanedJson = cleanedJson.replace(/^```json/, '').replace(/```$/, '').trim();
          } else if (cleanedJson.startsWith('```')) {
            cleanedJson = cleanedJson.replace(/^```/, '').replace(/```$/, '').trim();
          }

          const parsed = JSON.parse(cleanedJson);
          const validation = GeminiResponseZodSchema.safeParse(parsed);
          if (validation.success) {
            return {
              response: validation.data as GeminiPredictionResponse,
              source: 'gemini'
            };
          }
          console.warn(`Attempt ${attempt + 1} Zod validation failed on ${candidateModel}:`, validation.error);
        } catch (err: any) {
          const msg = `${err?.message || err}`;
          // If 404 model not found, break inner retry loop and try next model
          if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
            break;
          }
          if (isQuotaExceededError(err)) {
            sawQuotaError = true;
            break; // try next fallback model before giving up
          }
          console.warn(`Gemini Vision attempt ${attempt + 1} error on ${candidateModel}:`, err);
        }
      }
    }

    // Safe deterministic fallback if cloud calls fail
    const localRes = await OnDeviceFallbackClassifier.predict(base64DataUrl, cropHint);
    return { response: localRes, source: 'on-device-fallback', quotaExceeded: sawQuotaError };
  }

  /**
   * Interactive Farmer Chat Assistant with Scan Context
   */
  public static async chatWithAssistant(
    apiKey: string,
    history: Array<{ role: 'user' | 'model'; parts: string }>,
    userMessage: string,
    latestScan?: ScanRecord,
    modelName: string = 'gemini-2.5-flash'
  ): Promise<string> {
    if (!this.hasUsableCloudKey(apiKey)) {
      throw new Error('Gemini API key is not configured. Please add your free Google AI Studio API key.');
    }
    if (!navigator.onLine) {
      throw new Error('You appear to be offline. Please check your internet connection to use Gemini AI.');
    }

    const genAI = new GoogleGenerativeAI(apiKey.trim());
    let contextPrompt = `You are "CropGuard Assistant", a helpful, empathetic agricultural advisor for smallholder farmers.
Answer farmer questions in practical, easy-to-understand language.
Focus on organic/cultural solutions first, then safe chemical options with active ingredients and PPE precautions.
Keep responses concise, well-structured with bullet points, and actionable in field conditions.
Always advise consulting local agricultural extension officers before applying synthetic pesticides.`;

    if (latestScan) {
      contextPrompt += `\n\nLATEST SCAN CONTEXT:
The farmer recently scanned a plant:
- Crop: ${latestScan.crop}
- Diagnosis: ${latestScan.primaryDisease} (${latestScan.scientificName || 'N/A'})
- Severity: ${latestScan.severity}
- Confidence: ${(latestScan.confidence * 100).toFixed(0)}%
- Visual Evidence: ${latestScan.evidence || 'N/A'}
Use this context to inform your answers if relevant.`;
    }

    const modelsToTry = [modelName, ...MODEL_FALLBACK_CHAIN.filter((m) => m !== modelName)];
    let lastErrorMessage = 'Failed to get a response from Gemini API.';
    let sawQuotaError = false;
    for (const candidateModel of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({
          model: candidateModel,
          systemInstruction: contextPrompt
        });

        const formattedHistory = history.map((item) => ({
          role: item.role,
          parts: [{ text: item.parts }]
        }));

        const chat = model.startChat({ history: formattedHistory });
        const result = await chat.sendMessage(userMessage);
        const response = await result.response;
        return response.text();
      } catch (err: any) {
        const msg = `${err?.message || err}`;
        lastErrorMessage = msg;
        if (isQuotaExceededError(err)) {
          sawQuotaError = true;
          continue;
        }
        if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
          continue;
        }
        console.warn('Gemini chat error:', err);
        break;
      }
    }

    if (sawQuotaError) {
      throw new QuotaExceededError();
    }
    throw new Error(lastErrorMessage);
  }

  /**
   * Generate an AI-tailored, crop- and scan-specific treatment & control plan using Gemini.
   */
  public static async generateTreatmentPlan(
    apiKey: string,
    scan: ScanRecord,
    modelName: string = 'gemini-2.5-flash'
  ): Promise<DiseaseKnowledge> {
    if (!this.hasUsableCloudKey(apiKey)) {
      throw new Error('Gemini API key is not configured. Add a valid key in Settings to generate AI treatment solutions.');
    }
    if (!navigator.onLine) {
      throw new Error('You are offline. Connect to the internet to generate an AI treatment solution.');
    }

    const genAI = new GoogleGenerativeAI(apiKey.trim());
    const modelsToTry = [modelName, ...MODEL_FALLBACK_CHAIN.filter((m) => m !== modelName)];

    const prompt = `Generate a precise, field-ready agricultural treatment and control plan as JSON for the following scanned crop diagnosis:
- Crop: ${scan.crop}
- Plant Part: ${scan.plantPart}
- Diagnosis Status: ${scan.status}
- Primary Disease or Pest: ${scan.primaryDisease}
- Scientific Name: ${scan.scientificName || 'Unknown'}
- Severity: ${scan.severity}
- Visual Evidence Observed: ${scan.evidence || 'N/A'}

Requirements:
1. Tailor every recommendation specifically to ${scan.crop} and ${scan.primaryDisease} at ${scan.severity} severity.
2. Provide practical organic/cultural/biological controls first (including specific bio-agents, botanical sprays, traps, or sanitation).
3. Provide 1-2 realistic, approved chemical/IPM options with exact active ingredient, target stage, dosage per liter of water, application method, spray timing, intervalDays (number), phiDays (number), and reiHours (number). If it is a viral disease, focus chemical options on the insect vector (e.g., aphids/whiteflies/thrips).
4. Include realistic PPE, bee/water environmental precautions, first aid, and helpline (1800-116-117).
5. Return ONLY valid JSON matching this structure:
{
  "cause": "string",
  "symptoms": ["string"],
  "controls": {
    "organicCultural": ["string"],
    "chemicalOptions": [
      {
        "activeIngredient": "string",
        "targetStage": "string",
        "dosage": "string",
        "applicationMethod": "string",
        "sprayTiming": "string",
        "intervalDays": 7,
        "phiDays": 7,
        "reiHours": 24
      }
    ]
  },
  "safety": {
    "ppeRequired": ["string"],
    "mixingHandling": ["string"],
    "storageDisposal": ["string"],
    "environmentalPrecautions": {
      "beeProtection": "string",
      "waterProtection": "string"
    },
    "firstAid": "string",
    "poisonHelpline": "1800-116-117"
  },
  "disclaimer": "string"
}`;

    let lastError = 'Failed to generate AI treatment plan.';
    let sawQuotaError = false;
    for (const candidateModel of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({
          model: candidateModel,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        });

        const result = await model.generateContent(prompt);
        let cleaned = result.response.text().trim();
        if (cleaned.startsWith('```json')) {
          cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
        } else if (cleaned.startsWith('```')) {
          cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim();
        }

        const parsed = JSON.parse(cleaned);
        const validated = TreatmentPlanZodSchema.safeParse(parsed);
        if (validated.success) {
          return {
            id: `ai_${scan.uuid}`,
            crop: scan.crop,
            diseaseName: scan.primaryDisease,
            scientificName: scan.scientificName || '',
            ...validated.data,
            isCurated: false
          };
        }
        lastError = 'AI returned an unexpected treatment format.';
      } catch (err: any) {
        const msg = `${err?.message || err}`;
        lastError = msg;
        if (isQuotaExceededError(err)) {
          sawQuotaError = true;
          continue;
        }
        if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
          continue;
        }
        break;
      }
    }

    if (sawQuotaError) {
      throw new QuotaExceededError();
    }
    throw new Error(lastError);
  }

  /**
   * High-accuracy agronomic knowledge generator
   */
  public static generateAgronomicResponse(question: string, latestScan?: ScanRecord): string {
    const lower = question.toLowerCase();

    if (
      latestScan &&
      (lower.includes('treat') ||
        lower.includes('cure') ||
        lower.includes('spray') ||
        lower.includes('organic') ||
        lower.includes('how'))
    ) {
      return (
        `### Recommended Treatment for ${latestScan.crop} (${latestScan.primaryDisease})\n\n` +
        `**1. Organic & Cultural Controls (Preferred First):**\n` +
        `- Prune and burn all severely affected lower foliage showing necrotic lesions.\n` +
        `- Spray Neem Seed Kernel Extract (NSKE 5%) or *Trichoderma viride* (10 g/L) to prevent spore spread.\n` +
        `- Shift to drip irrigation to keep the leaf canopy completely dry.\n\n` +
        `**2. Targeted Chemical Treatment:**\n` +
        `- **Active Ingredient:** Mancozeb 75% WP @ 2.0 - 2.5 g/L water OR Azoxystrobin 18.2% + Difenoconazole 11.4% SC @ 1.0 ml/L.\n` +
        `- **Spray Timing:** Apply early morning under calm wind (<10 km/h) before temperatures rise.\n` +
        `- **Pre-Harvest Interval (PHI):** Wait at least 7 days before harvesting edible produce.\n\n` +
        `*Safety Reminder:* Always wear gloves and protective mask. Consult your local agriculture extension officer (KVK) for regional advice.`
      );
    }

    if (lower.includes('neem') || lower.includes('nske') || lower.includes('organic')) {
      return (
        `### How to Prepare Neem Seed Kernel Extract (NSKE 5%)\n\n` +
        `1. Take 50 g of good quality dried neem kernels per 1 liter of water.\n` +
        `2. Pound kernels gently to break seeds (avoid grinding into fine flour).\n` +
        `3. Tie in a clean cloth pouch and immerse in 1 liter of water for 12 hours.\n` +
        `4. Squeeze pouch repeatedly until extract turns light milky brown.\n` +
        `5. Add 1 ml of mild liquid soap as sticking agent and mix thoroughly.\n` +
        `6. Spray early morning on upper and lower leaf surfaces for natural pest & fungal deterrence.`
      );
    }

    if (lower.includes('spray') || lower.includes('time') || lower.includes('rain') || lower.includes('wind')) {
      return (
        `### Best Time for Agricultural Spraying\n\n` +
        `- **Optimal Hours:** Early morning (6:30 AM - 9:30 AM) after dew dries, or late evening (4:30 PM - 6:30 PM).\n` +
        `- **Wind Limit:** Spray only when wind speed is below 10-12 km/h to prevent chemical drift.\n` +
        `- **Rain Risk:** Check CropGuard's **Weather** tab — avoid spraying if rain probability is above 40% within 4 hours.\n` +
        `- **Bee Protection:** Never spray open blossoms mid-day when pollinators are actively foraging.`
      );
    }

    if (lower.includes('fertilizer') || lower.includes('soil') || lower.includes('urea')) {
      return (
        `### Soil Health & Fertilizer Guidelines\n\n` +
        `- **Basal Organic Dressing:** Incorporate well-decomposed Farmyard Manure (FYM) or vermicompost @ 10-15 tonnes/ha.\n` +
        `- **Avoid Excess Nitrogen:** Over-applying Urea leads to soft, succulent leaves that attract fungal spores and pests.\n` +
        `- **Bio-fertilizers:** Treat seeds or roots with *Azospirillum* / *Rhizobium* and PSB (Phosphate Solubilizing Bacteria).\n` +
        `- Check the **Schemes** tab in CropGuard to apply for your free Soil Health Card test.`
      );
    }

    if (
      lower.includes('subsid') ||
      lower.includes('scheme') ||
      lower.includes('pm') ||
      lower.includes('drip') ||
      lower.includes('loan')
    ) {
      return (
        `### Available Government Agricultural Schemes\n\n` +
        `- **PM-KISAN:** ₹6,000/year direct income support in 3 installments of ₹2,000.\n` +
        `- **PMKSY Micro-Irrigation:** 45% to 55% subsidy on Drip and Sprinkler irrigation.\n` +
        `- **Kisan Credit Card (KCC):** Crop loans up to ₹3,00,000 at concessional 4% interest.\n` +
        `- **PMFBY Crop Insurance:** Non-preventable crop loss risk coverage at 1.5% - 2% premium.\n\n` +
        `Go to the **Schemes** tab in CropGuard to view details and use the interactive eligibility checklist!`
      );
    }

    return (
      `### CropGuard Field Advisor\n\n` +
      `Here are essential practices for farm crop protection:\n` +
      `- **Field Scouting:** Inspect plant leaf undersides twice weekly for early lesion rings.\n` +
      `- **Sanitation:** Remove and dispose of fallen diseased foliage outside the field perimeter.\n` +
      `- **Spacing:** Ensure adequate plant-to-plant spacing to allow sunlight penetration and airflow.\n` +
      `- Browse the **Advisor** tab anytime for complete symptom guides, active chemical ingredients, and safety precautions!`
    );
  }
}
