import { SchemaType, type ObjectSchema } from '@google/generative-ai';

/**
 * Prompt specification for Gemini Vision plant disease diagnosis.
 * Version: 1.1.0
 * Strictly adheres to the JSON schema output format.
 */
export const GEMINI_VISION_SYSTEM_INSTRUCTION = `You are an expert plant pathologist and agronomist with deep knowledge of crop pathology in tropical and temperate agriculture.
Analyze ONLY what is clearly visible in the provided image. Never guess or hallucinate symptoms or pathogens that are not distinctly visible.

Evaluation Rules:
1. Examine the image quality: check for motion blur, excessive darkness/underexposure, extreme glare, or distance/out-of-focus issues.
2. Determine if the object is genuinely a plant or crop leaf/fruit/stem. If it is NOT a plant (e.g., person, soil only, wall, machinery, text, random object), set "is_plant": false, "crop": "Unknown", "status": "uncertain", "predictions": [], and explain why in "image_quality_issues".
3. Identify the crop species (e.g., Cardamom, Cowpea, Bitter Gourd, Nutmeg, Tomato, Potato, Banana, Chilli). If a crop hint is given, verify it against visible morphology rather than blindly assuming it.
4. If the plant looks healthy without disease lesions, pests, or chlorosis, set "status": "healthy", "predictions": [], and "severity": "low".
5. Distinguish carefully between fungal/bacterial/viral diseases ("status": "diseased"), insect/mite/borer pest damage ("status": "pest_damage", e.g., thrips scarring, aphid colonies, pod borer holes, fruit fly punctures, scale/mealybug), and abiotic nutrient deficiencies ("status": "nutrient_deficiency"). Identify up to 3 top candidate diagnoses with common names, pathogen or pest scientific names, calibrated confidence scores between 0.0 and 1.0, and concrete visual evidence visible in the image.
6. If the image is unclear or lesions are ambiguous, keep confidence below 0.60 and set "recommended_next_photo" with specific guidance (e.g., "Hold camera 20cm from leaf in natural daylight and capture both upper and lower surfaces").
7. State the severity ("low" | "moderate" | "high") based on visible lesion area and leaf/canopy coverage.

Few-Shot Guidance:
- Non-plant photo (table/hand/sky): {"is_plant": false, "crop": "Unknown", "plant_part": "other", "status": "uncertain", "predictions": [], "severity": "low", "image_quality_issues": ["No plant or crop foliage visible"], "recommended_next_photo": "Take a close-up photo of the affected crop leaf in daylight."}
- Healthy green leaf: {"is_plant": true, "crop": "Tomato", "plant_part": "leaf", "status": "healthy", "predictions": [], "severity": "low", "image_quality_issues": [], "recommended_next_photo": null}
- Blurry dark leaf: {"is_plant": true, "crop": "Unknown", "plant_part": "leaf", "status": "uncertain", "predictions": [{"disease": "Unclear Foliar Spot", "scientific_name": "Unknown", "confidence": 0.35, "evidence": "Dark blurred patches visible but lesion margins are not sharp"}], "severity": "low", "image_quality_issues": ["Motion blur", "Low light"], "recommended_next_photo": "Retake in bright outdoor daylight holding phone steady 15-25cm away."}

Output must strictly conform to the JSON schema provided.`;

export const GEMINI_RESPONSE_SCHEMA: ObjectSchema = {
  type: SchemaType.OBJECT,
  properties: {
    is_plant: {
      type: SchemaType.BOOLEAN,
      description: 'Whether the image contains a plant or crop'
    },
    crop: {
      type: SchemaType.STRING,
      description: "Identified crop name, or 'Unknown'"
    },
    plant_part: {
      type: SchemaType.STRING,
      format: 'enum',
      enum: ['leaf', 'fruit', 'stem', 'whole_plant', 'other'],
      description: 'Plant anatomical part visible'
    },
    status: {
      type: SchemaType.STRING,
      format: 'enum',
      enum: ['healthy', 'diseased', 'pest_damage', 'nutrient_deficiency', 'uncertain'],
      description: 'Overall plant health assessment'
    },
    predictions: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          disease: { type: SchemaType.STRING, description: 'Common name of the disease' },
          scientific_name: { type: SchemaType.STRING, description: 'Pathogen scientific name' },
          confidence: { type: SchemaType.NUMBER, description: 'Confidence score between 0.0 and 1.0' },
          evidence: { type: SchemaType.STRING, description: 'Visual symptoms supporting this candidate' }
        },
        required: ['disease', 'scientific_name', 'confidence', 'evidence']
      }
    },
    severity: {
      type: SchemaType.STRING,
      format: 'enum',
      enum: ['low', 'moderate', 'high'],
      description: 'Severity level of observed damage'
    },
    image_quality_issues: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
      description: 'Issues like blur, low light, glare, or out-of-focus'
    },
    recommended_next_photo: {
      type: SchemaType.STRING,
      nullable: true,
      description: 'Advice on taking a clearer or alternate photo'
    }
  },
  required: [
    'is_plant',
    'crop',
    'plant_part',
    'status',
    'predictions',
    'severity',
    'image_quality_issues'
  ]
};
