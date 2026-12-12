import { describe, it, expect } from 'vitest';
import { GeminiResponseZodSchema } from '../services/gemini';

describe('Gemini JSON Response Schema Validation', () => {
  it('successfully validates a complete Gemini diagnosis output', () => {
    const validOutput = {
      is_plant: true,
      crop: 'Tomato',
      plant_part: 'leaf',
      status: 'diseased',
      predictions: [
        {
          disease: 'Early Blight',
          scientific_name: 'Alternaria solani',
          confidence: 0.88,
          evidence: 'Concentric ring target board lesions with yellow chlorotic halos'
        },
        {
          disease: 'Septoria Leaf Spot',
          scientific_name: 'Septoria lycopersici',
          confidence: 0.42,
          evidence: 'Small circular spots with dark brown margins'
        }
      ],
      severity: 'moderate',
      image_quality_issues: [],
      recommended_next_photo: 'Take photo of lower leaf undersides'
    };

    const result = GeminiResponseZodSchema.safeParse(validOutput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.crop).toBe('Tomato');
      expect(result.data.predictions[0].confidence).toBe(0.88);
    }
  });

  it('rejects payload with missing required fields or out-of-range confidence', () => {
    const invalidOutput = {
      is_plant: true,
      crop: 'Tomato',
      // missing status, severity, predictions
      confidence: 1.5 // > 1
    };

    const result = GeminiResponseZodSchema.safeParse(invalidOutput);
    expect(result.success).toBe(false);
  });

  it('validates a non-plant detection response', () => {
    const nonPlantOutput = {
      is_plant: false,
      crop: 'Unknown',
      plant_part: 'other',
      status: 'uncertain',
      predictions: [],
      severity: 'low',
      image_quality_issues: ['Image contains machinery/tools, not a crop plant'],
      recommended_next_photo: 'Please point camera at a crop leaf or stem'
    };

    const result = GeminiResponseZodSchema.safeParse(nonPlantOutput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.is_plant).toBe(false);
      expect(result.data.predictions.length).toBe(0);
    }
  });
});
