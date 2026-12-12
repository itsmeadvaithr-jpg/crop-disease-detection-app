import { DiseaseCandidate, GeminiPredictionResponse, PlantStatus, SeverityLevel } from '../../types';

export interface LeafPixelMetrics {
  healthyGreenRatio: number;
  chloroticYellowRatio: number;
  rustOrangeRatio: number;
  necroticBrownRatio: number;
  waterSoakedDarkRatio: number;
  powderyWhiteRatio: number;
  lesionTransitionRatio: number;
  avgLuminance: number;
  edgeContrast: number;
}

interface DiseaseProfile {
  disease: string;
  scientificName: string;
  crop: string;
  status: PlantStatus;
  scoreFn: (m: LeafPixelMetrics) => number;
  buildEvidence: (m: LeafPixelMetrics) => string;
}

const DISEASE_PROFILES: DiseaseProfile[] = [
  {
    disease: 'Early Blight',
    scientificName: 'Alternaria solani',
    crop: 'Tomato',
    status: 'diseased',
    scoreFn: (m) =>
      m.necroticBrownRatio * 3.2 +
      m.chloroticYellowRatio * 1.8 +
      m.lesionTransitionRatio * 4.5 +
      (m.healthyGreenRatio > 0.2 ? 0.15 : 0),
    buildEvidence: (m) =>
      `Detected ${(m.necroticBrownRatio * 100).toFixed(1)}% dark brown necrotic lesion area with ${(m.chloroticYellowRatio * 100).toFixed(1)}% surrounding chlorotic yellow halo on green foliage.`
  },
  {
    disease: 'Late Blight',
    scientificName: 'Phytophthora infestans',
    crop: 'Tomato',
    status: 'diseased',
    scoreFn: (m) =>
      m.waterSoakedDarkRatio * 3.4 +
      m.necroticBrownRatio * 1.8 +
      (m.powderyWhiteRatio > 0.02 && m.waterSoakedDarkRatio > 0.05 ? 0.25 : 0),
    buildEvidence: (m) =>
      `Detected ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% dark water-soaked blotches and ${(m.necroticBrownRatio * 100).toFixed(1)}% darkened foliar decay.`
  },
  {
    disease: 'Early Blight',
    scientificName: 'Alternaria solani',
    crop: 'Potato',
    status: 'diseased',
    scoreFn: (m) =>
      m.necroticBrownRatio * 3.0 +
      m.chloroticYellowRatio * 1.7 +
      m.lesionTransitionRatio * 4.0,
    buildEvidence: (m) =>
      `Observed ${(m.necroticBrownRatio * 100).toFixed(1)}% dark necrotic ring spots accompanied by ${(m.chloroticYellowRatio * 100).toFixed(1)}% leaf yellowing.`
  },
  {
    disease: 'Azhukal (Capsule & Rhizome Rot)',
    scientificName: 'Phytophthora meadii',
    crop: 'Cardamom',
    status: 'diseased',
    scoreFn: (m) =>
      m.waterSoakedDarkRatio * 3.3 +
      m.necroticBrownRatio * 2.0 +
      (m.powderyWhiteRatio > 0.02 && m.waterSoakedDarkRatio > 0.04 ? 0.25 : 0),
    buildEvidence: (m) =>
      `Detected ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% dark water-soaked rotting tissue and ${(m.necroticBrownRatio * 100).toFixed(1)}% brownish-black decay.`
  },
  {
    disease: 'Katte (Cardamom Mosaic Virus)',
    scientificName: 'Cardamom mosaic virus',
    crop: 'Cardamom',
    status: 'diseased',
    scoreFn: (m) =>
      m.chloroticYellowRatio * 2.8 +
      m.lesionTransitionRatio * 2.6 +
      (m.healthyGreenRatio > 0.25 ? 0.14 : 0),
    buildEvidence: (m) =>
      `Observed ${(m.chloroticYellowRatio * 100).toFixed(1)}% pale-yellow mosaic streaking alternating with green leaf tissue.`
  },
  {
    disease: 'Cardamom Thrips (Capsule Scab Pest)',
    scientificName: 'Sciothrips cardamomi',
    crop: 'Cardamom',
    status: 'pest_damage',
    scoreFn: (m) =>
      m.necroticBrownRatio * 2.2 +
      m.powderyWhiteRatio * 2.1 +
      m.edgeContrast * 0.02,
    buildEvidence: (m) =>
      `Detected ${(m.necroticBrownRatio * 100).toFixed(1)}% rough brownish-gray scabbing and ${(m.powderyWhiteRatio * 100).toFixed(1)}% silvery feeding streaks.`
  },
  {
    disease: 'Cowpea Aphid & Aphid-Borne Mosaic',
    scientificName: 'Aphis craccivora / CABMV',
    crop: 'Cowpea',
    status: 'pest_damage',
    scoreFn: (m) =>
      m.waterSoakedDarkRatio * 2.4 +
      m.chloroticYellowRatio * 2.3 +
      m.edgeContrast * 0.015,
    buildEvidence: (m) =>
      `Observed ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% dark aphid/sooty-mold clusters and ${(m.chloroticYellowRatio * 100).toFixed(1)}% mosaic yellowing.`
  },
  {
    disease: 'Spotted Pod Borer',
    scientificName: 'Maruca vitrata',
    crop: 'Cowpea',
    status: 'pest_damage',
    scoreFn: (m) =>
      m.necroticBrownRatio * 2.6 +
      m.powderyWhiteRatio * 1.9 +
      m.lesionTransitionRatio * 3.0,
    buildEvidence: (m) =>
      `Detected ${(m.necroticBrownRatio * 100).toFixed(1)}% dark borer frass/entry damage and ${(m.powderyWhiteRatio * 100).toFixed(1)}% pale silk webbing.`
  },
  {
    disease: 'Cowpea Anthracnose & Leaf Spot',
    scientificName: 'Colletotrichum lindemuthianum',
    crop: 'Cowpea',
    status: 'diseased',
    scoreFn: (m) =>
      m.necroticBrownRatio * 3.0 +
      m.lesionTransitionRatio * 3.4 +
      m.chloroticYellowRatio * 1.3,
    buildEvidence: (m) =>
      `Observed ${(m.necroticBrownRatio * 100).toFixed(1)}% sunken dark-brown lesions with sharp margins.`
  },
  {
    disease: 'Downy Mildew',
    scientificName: 'Pseudoperonospora cubensis',
    crop: 'Bitter Gourd',
    status: 'diseased',
    scoreFn: (m) =>
      m.chloroticYellowRatio * 3.1 +
      m.lesionTransitionRatio * 3.2 +
      m.necroticBrownRatio * 1.4,
    buildEvidence: (m) =>
      `Detected ${(m.chloroticYellowRatio * 100).toFixed(1)}% angular yellow vein-bounded spots and ${(m.necroticBrownRatio * 100).toFixed(1)}% necrotic drying.`
  },
  {
    disease: 'Melon Fruit Fly',
    scientificName: 'Zeugodacus cucurbitae',
    crop: 'Bitter Gourd',
    status: 'pest_damage',
    scoreFn: (m) =>
      m.rustOrangeRatio * 3.2 +
      m.waterSoakedDarkRatio * 2.2 +
      m.chloroticYellowRatio * 1.8,
    buildEvidence: (m) =>
      `Observed ${(m.rustOrangeRatio * 100).toFixed(1)}% amber/yellowing puncture rot and ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% soft tissue decay.`
  },
  {
    disease: 'Powdery Mildew',
    scientificName: 'Podosphaera xanthii',
    crop: 'Bitter Gourd',
    status: 'diseased',
    scoreFn: (m) =>
      (m.healthyGreenRatio > 0.2 ? m.powderyWhiteRatio * 4.2 : m.powderyWhiteRatio * 1.8) +
      (m.necroticBrownRatio < 0.05 ? 0.1 : 0),
    buildEvidence: (m) =>
      `Detected ${(m.powderyWhiteRatio * 100).toFixed(1)}% white talcum-like powdery fungal patches on foliage.`
  },
  {
    disease: 'Leaf Rot & Thread Blight',
    scientificName: 'Cylindrocladium / Marasmius spp.',
    crop: 'Nutmeg',
    status: 'diseased',
    scoreFn: (m) =>
      m.necroticBrownRatio * 3.1 +
      m.waterSoakedDarkRatio * 2.5 +
      m.lesionTransitionRatio * 2.8,
    buildEvidence: (m) =>
      `Detected ${(m.necroticBrownRatio * 100).toFixed(1)}% dark brown foliar necrosis and ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% wet blight blotches.`
  },
  {
    disease: 'Fruit Rot & Premature Splitting',
    scientificName: 'Phytophthora / Diplodia natalensis',
    crop: 'Nutmeg',
    status: 'diseased',
    scoreFn: (m) =>
      m.waterSoakedDarkRatio * 3.2 +
      m.rustOrangeRatio * 2.1 +
      m.necroticBrownRatio * 1.9,
    buildEvidence: (m) =>
      `Observed ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% dark water-soaked pericarp rot and ${(m.necroticBrownRatio * 100).toFixed(1)}% tissue browning.`
  },
  {
    disease: 'Scale Insects & Mealybugs',
    scientificName: 'Saissetia nigra / Planococcus spp.',
    crop: 'Nutmeg',
    status: 'pest_damage',
    scoreFn: (m) =>
      m.powderyWhiteRatio * 3.3 +
      m.waterSoakedDarkRatio * 1.9 +
      m.edgeContrast * 0.015,
    buildEvidence: (m) =>
      `Detected ${(m.powderyWhiteRatio * 100).toFixed(1)}% white waxy mealybug clusters and ${(m.waterSoakedDarkRatio * 100).toFixed(1)}% dark sooty mold/scale bumps.`
  },
  {
    disease: 'Panama Wilt (Fusarium Wilt)',
    scientificName: 'Fusarium oxysporum f. sp. cubense',
    crop: 'Banana',
    status: 'diseased',
    scoreFn: (m) =>
      m.chloroticYellowRatio * 3.1 +
      m.necroticBrownRatio * 1.5,
    buildEvidence: (m) =>
      `Detected extensive ${(m.chloroticYellowRatio * 100).toFixed(1)}% foliar yellowing progressing toward necrotic browning.`
  },
  {
    disease: 'Anthracnose / Fruit Rot / Dieback',
    scientificName: 'Colletotrichum capsici',
    crop: 'Chilli',
    status: 'diseased',
    scoreFn: (m) =>
      m.necroticBrownRatio * 2.9 +
      m.waterSoakedDarkRatio * 2.0 +
      m.lesionTransitionRatio * 3.5,
    buildEvidence: (m) =>
      `Detected ${(m.necroticBrownRatio * 100).toFixed(1)}% dark sunken necrotic spots with sharp lesion boundaries.`
  },
  {
    disease: 'Powdery Mildew',
    scientificName: 'Oidium neolycopersici / Erysiphe spp.',
    crop: 'Tomato',
    status: 'diseased',
    scoreFn: (m) =>
      (m.healthyGreenRatio > 0.2 ? m.powderyWhiteRatio * 4.2 : m.powderyWhiteRatio * 1.5) +
      (m.necroticBrownRatio < 0.04 ? 0.1 : 0),
    buildEvidence: (m) =>
      `Detected ${(m.powderyWhiteRatio * 100).toFixed(1)}% white powdery surface patches across green leaf lamina.`
  },
  {
    disease: 'Chlorosis / Nitrogen & Micronutrient Deficiency',
    scientificName: 'Abiotic Nutritional Stress (N / Fe / Zn)',
    crop: 'General',
    status: 'nutrient_deficiency',
    scoreFn: (m) =>
      m.chloroticYellowRatio * 3.2 -
      m.necroticBrownRatio * 1.2 -
      m.lesionTransitionRatio * 1.5,
    buildEvidence: (m) =>
      `Observed ${(m.chloroticYellowRatio * 100).toFixed(1)}% diffuse yellowing across leaf tissue with minimal dark fungal necrosis (${(m.necroticBrownRatio * 100).toFixed(1)}%).`
  }
];

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let h = 0;

  if (d !== 0) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h, s, v };
}

/**
 * Deterministic pixel-level leaf & lesion feature extractor.
 * Uses an offscreen HTML5 Canvas in browser environments; returns null if DOM Canvas is unavailable.
 */
export async function extractLeafPixelMetrics(
  base64DataUrl: string
): Promise<LeafPixelMetrics | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const totalPixels = size * size;

        const pixelClass = new Uint8Array(totalPixels);
        // 0 = background/other, 1 = healthyGreen, 2 = chloroticYellow, 3 = rustOrange, 4 = necroticBrown, 5 = waterSoakedDark, 6 = powderyWhite

        let healthyGreen = 0;
        let chloroticYellow = 0;
        let rustOrange = 0;
        let necroticBrown = 0;
        let waterSoakedDark = 0;
        let powderyWhite = 0;
        let lumSum = 0;

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const pIdx = y * size + x;
            const i = pIdx * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            lumSum += lum;

            const { h, s, v } = rgbToHsv(r, g, b);
            const inCenter = x > size * 0.12 && x < size * 0.88 && y > size * 0.12 && y < size * 0.88;

            if (h >= 70 && h <= 168 && s >= 0.16 && v >= 0.15 && g >= r * 0.98 && g > b) {
              healthyGreen++;
              pixelClass[pIdx] = 1;
            } else if (h >= 42 && h < 70 && s >= 0.22 && v >= 0.28) {
              chloroticYellow++;
              pixelClass[pIdx] = 2;
            } else if (h >= 16 && h < 42 && s >= 0.48 && v >= 0.36) {
              rustOrange++;
              pixelClass[pIdx] = 3;
            } else if (((h >= 0 && h < 42) || h >= 335) && s >= 0.18 && v >= 0.08 && v < 0.58) {
              necroticBrown++;
              pixelClass[pIdx] = 4;
            } else if (inCenter && v < 0.16 && s < 0.45 && lum < 45) {
              waterSoakedDark++;
              pixelClass[pIdx] = 5;
            } else if (inCenter && s < 0.15 && v > 0.75 && lum > 185) {
              powderyWhite++;
              pixelClass[pIdx] = 6;
            }
          }
        }

        // Measure edge sharpness and green-to-lesion transitions
        let edgeSum = 0;
        let lesionTransitions = 0;
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size - 1; x++) {
            const p1 = y * size + x;
            const p2 = p1 + 1;
            const i1 = p1 * 4;
            const i2 = p2 * 4;
            const l1 = 0.299 * data[i1] + 0.587 * data[i1 + 1] + 0.114 * data[i1 + 2];
            const l2 = 0.299 * data[i2] + 0.587 * data[i2 + 1] + 0.114 * data[i2 + 2];
            edgeSum += Math.abs(l1 - l2);

            const c1 = pixelClass[p1];
            const c2 = pixelClass[p2];
            if ((c1 === 1 && c2 >= 2 && c2 <= 5) || (c2 === 1 && c1 >= 2 && c1 <= 5)) {
              lesionTransitions++;
            }
          }
        }

        resolve({
          healthyGreenRatio: healthyGreen / totalPixels,
          chloroticYellowRatio: chloroticYellow / totalPixels,
          rustOrangeRatio: rustOrange / totalPixels,
          necroticBrownRatio: necroticBrown / totalPixels,
          waterSoakedDarkRatio: waterSoakedDark / totalPixels,
          powderyWhiteRatio: powderyWhite / totalPixels,
          lesionTransitionRatio: lesionTransitions / totalPixels,
          avgLuminance: lumSum / totalPixels,
          edgeContrast: edgeSum / totalPixels
        });
      } catch {
        resolve(null);
      }
    };
    img.src = base64DataUrl;
  });
}

/**
 * Pure deterministic classifier from extracted leaf metrics (exposed for unit testing).
 */
export function classifyFromLeafMetrics(
  metrics: LeafPixelMetrics,
  cropHint?: string
): GeminiPredictionResponse {
  const qualityIssues: string[] = [];
  if (metrics.avgLuminance < 40) {
    qualityIssues.push('Image is too dark or underexposed');
  }
  if (metrics.edgeContrast < 3.0) {
    qualityIssues.push('Image appears blurry or lacks sharp focus');
  }

  const normalizedCropHint = cropHint && cropHint !== 'Auto' ? cropHint.trim() : undefined;
  const vegetationRatio =
    metrics.healthyGreenRatio +
    metrics.chloroticYellowRatio +
    metrics.rustOrangeRatio +
    metrics.necroticBrownRatio * 0.6;

  // Non-plant detection: negligible green/chlorotic foliage present
  if (metrics.healthyGreenRatio < 0.05 && vegetationRatio < 0.10) {
    return {
      is_plant: false,
      crop: 'Unknown',
      plant_part: 'other',
      status: 'uncertain',
      predictions: [],
      severity: 'low',
      image_quality_issues: [
        ...qualityIssues,
        'No plant or green crop foliage detected in the frame'
      ],
      recommended_next_photo:
        'Center a single crop leaf in bright outdoor daylight and retake the photo.'
    };
  }

  const lesionTotal =
    metrics.necroticBrownRatio +
    metrics.rustOrangeRatio +
    metrics.waterSoakedDarkRatio +
    metrics.chloroticYellowRatio * 0.75 +
    (metrics.healthyGreenRatio > 0.25 ? metrics.powderyWhiteRatio * 0.6 : 0);

  // Healthy plant detection: predominantly healthy green foliage with minimal lesions
  if (metrics.healthyGreenRatio >= 0.35 && lesionTotal < 0.035) {
    const healthyConf = Math.min(0.93, Math.max(0.75, 0.75 + metrics.healthyGreenRatio * 0.2));
    return {
      is_plant: true,
      crop: normalizedCropHint || 'Crop Plant',
      plant_part: 'leaf',
      status: 'healthy',
      predictions: [
        {
          disease: 'Healthy Plant',
          scientific_name: 'No pathogen detected',
          confidence: Number(healthyConf.toFixed(2)),
          evidence: `Foliage shows ${(metrics.healthyGreenRatio * 100).toFixed(0)}% healthy green chlorophyll with negligible spots or chlorosis (${(lesionTotal * 100).toFixed(1)}%).`
        }
      ],
      severity: 'low',
      image_quality_issues: qualityIssues,
      recommended_next_photo: null
    };
  }

  // Score candidate diseases deterministically from visual symptom metrics + optional crop hint
  const scored = DISEASE_PROFILES.map((profile) => {
    let rawScore = Math.max(0.01, profile.scoreFn(metrics));

    // Apply moderate crop consistency weighting when the farmer specified a crop
    // without letting the dropdown completely override strong visual symptom evidence.
    if (normalizedCropHint) {
      if (profile.crop.toLowerCase() === normalizedCropHint.toLowerCase()) {
        rawScore *= 1.35;
      } else if (
        profile.disease === 'Powdery Mildew' ||
        profile.disease.includes('Chlorosis')
      ) {
        // Broad-host syndromes remain plausible across crops
        rawScore *= 1.05;
      } else {
        rawScore *= 0.80;
      }
    }

    return { profile, rawScore };
  }).sort((a, b) => b.rawScore - a.rawScore);

  const topScore = scored[0].rawScore;
  const secondScore = scored[1]?.rawScore ?? 0;
  const margin = Math.max(0, topScore - secondScore);

  // Calibrate confidence smoothly from feature strength, margin over runner-up, and image quality
  let qualityPenalty = 0;
  if (metrics.avgLuminance < 40) qualityPenalty += 0.18;
  if (metrics.edgeContrast < 3.0) qualityPenalty += 0.15;
  if (!normalizedCropHint) qualityPenalty += 0.05; // slightly lower confidence when crop isn't confirmed

  const featureStrength = topScore / (topScore + 0.55);
  const marginBonus = topScore > 0 ? Math.min(0.14, (margin / topScore) * 0.22) : 0;
  const baseConfidence = 0.42 + featureStrength * 0.36 + marginBonus;
  const topConfidence = Math.max(0.32, Math.min(0.89, baseConfidence - qualityPenalty));

  const candidates: DiseaseCandidate[] = scored.slice(0, 3).map((entry, idx) => {
    const ratio = topScore > 0 ? entry.rawScore / topScore : 0.5;
    const conf =
      idx === 0
        ? topConfidence
        : Math.max(0.15, Math.min(topConfidence - 0.08, topConfidence * ratio * 0.85));

    const cropLabel =
      normalizedCropHint && entry.profile.disease.includes('Chlorosis')
        ? normalizedCropHint
        : entry.profile.crop;

    const diseaseLabel =
      normalizedCropHint &&
      (entry.profile.disease === 'Powdery Mildew' || entry.profile.disease.includes('Chlorosis'))
        ? entry.profile.disease
        : `${entry.profile.crop} ${entry.profile.disease}`.replace(
            `${entry.profile.crop} ${entry.profile.crop}`,
            entry.profile.crop
          );

    return {
      disease: idx === 0 ? entry.profile.disease : diseaseLabel,
      scientific_name: entry.profile.scientificName,
      confidence: Number(conf.toFixed(2)),
      evidence: entry.profile.buildEvidence(metrics)
    };
  });

  // Determine severity from total affected lesion coverage relative to leaf tissue
  const leafCoverageDenom = Math.max(0.15, metrics.healthyGreenRatio + lesionTotal);
  const infectedShare = lesionTotal / leafCoverageDenom;
  let severity: SeverityLevel = 'low';
  if (infectedShare >= 0.30 || metrics.necroticBrownRatio + metrics.waterSoakedDarkRatio >= 0.18) {
    severity = 'high';
  } else if (infectedShare >= 0.10) {
    severity = 'moderate';
  }

  const bestProfile = scored[0].profile;
  const isBroadHost =
    bestProfile.disease === 'Powdery Mildew' || bestProfile.disease.includes('Chlorosis');
  const cropMismatch =
    Boolean(normalizedCropHint) &&
    !isBroadHost &&
    bestProfile.crop.toLowerCase() !== normalizedCropHint!.toLowerCase();

  if (cropMismatch) {
    qualityIssues.push(
      `Visual symptoms match ${bestProfile.crop} (${bestProfile.disease}) rather than selected crop "${normalizedCropHint}".`
    );
  }

  const resolvedCrop = cropMismatch
    ? bestProfile.crop
    : normalizedCropHint || bestProfile.crop;

  return {
    is_plant: true,
    crop: resolvedCrop,
    plant_part: 'leaf',
    status: topConfidence < 0.50 ? 'uncertain' : bestProfile.status,
    predictions: candidates,
    severity,
    image_quality_issues: qualityIssues,
    recommended_next_photo:
      topConfidence < 0.60
        ? 'Select the crop type above or retake a sharp, sunlit close-up of the affected leaf.'
        : null
  };
}

/**
 * On-Device Pixel-Based Classifier for offline mode and provisional analysis.
 * Deterministic and reproducible: identical images always yield identical results.
 */
export class OnDeviceFallbackClassifier {
  public static async predict(
    imagePreviewBase64: string,
    cropHint?: string
  ): Promise<GeminiPredictionResponse> {
    const metrics = await extractLeafPixelMetrics(imagePreviewBase64);

    if (!metrics) {
      return {
        is_plant: true,
        crop: cropHint && cropHint !== 'Auto' ? cropHint : 'Unknown',
        plant_part: 'leaf',
        status: 'uncertain',
        predictions: [
          {
            disease: 'Uncertain Foliar Symptom',
            scientific_name: 'Needs inspection',
            confidence: 0.45,
            evidence: 'Unable to extract visual features in this environment; verify online or consult an agriculture officer.'
          }
        ],
        severity: 'low',
        image_quality_issues: ['Visual pixel inspection unavailable in current environment'],
        recommended_next_photo: 'Retry scan when online for full Gemini Vision pathology analysis.'
      };
    }

    return classifyFromLeafMetrics(metrics, cropHint);
  }
}
