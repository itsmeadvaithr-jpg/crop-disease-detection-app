import { describe, it, expect } from 'vitest';
import { classifyFromLeafMetrics, LeafPixelMetrics } from '../features/scan/OnDeviceFallback';

describe('Deterministic On-Device Leaf Classifier', () => {
  it('rejects non-plant images (e.g., indoor object / sky / dark frame)', () => {
    const nonPlantMetrics: LeafPixelMetrics = {
      healthyGreenRatio: 0.01,
      chloroticYellowRatio: 0.01,
      rustOrangeRatio: 0.0,
      necroticBrownRatio: 0.02,
      waterSoakedDarkRatio: 0.05,
      powderyWhiteRatio: 0.1,
      lesionTransitionRatio: 0.0,
      avgLuminance: 120,
      edgeContrast: 10
    };

    const result = classifyFromLeafMetrics(nonPlantMetrics);
    expect(result.is_plant).toBe(false);
    expect(result.predictions.length).toBe(0);
    expect(result.status).toBe('uncertain');
  });

  it('accurately detects healthy green crop leaves', () => {
    const healthyMetrics: LeafPixelMetrics = {
      healthyGreenRatio: 0.88,
      chloroticYellowRatio: 0.01,
      rustOrangeRatio: 0.0,
      necroticBrownRatio: 0.005,
      waterSoakedDarkRatio: 0.0,
      powderyWhiteRatio: 0.0,
      lesionTransitionRatio: 0.002,
      avgLuminance: 135,
      edgeContrast: 8
    };

    const result = classifyFromLeafMetrics(healthyMetrics, 'Tomato');
    expect(result.is_plant).toBe(true);
    expect(result.status).toBe('healthy');
    expect(result.crop).toBe('Tomato');
    expect(result.severity).toBe('low');
    expect(result.predictions[0].confidence).toBeGreaterThanOrEqual(0.8);
  });

  it('deterministically identifies Early Blight on brown necrotic spots with yellow halos', () => {
    const earlyBlightMetrics: LeafPixelMetrics = {
      healthyGreenRatio: 0.68,
      chloroticYellowRatio: 0.10,
      rustOrangeRatio: 0.0,
      necroticBrownRatio: 0.14,
      waterSoakedDarkRatio: 0.01,
      powderyWhiteRatio: 0.0,
      lesionTransitionRatio: 0.08,
      avgLuminance: 115,
      edgeContrast: 15
    };

    const res1 = classifyFromLeafMetrics(earlyBlightMetrics, 'Tomato');
    const res2 = classifyFromLeafMetrics(earlyBlightMetrics, 'Tomato');

    // Reproducible identical results
    expect(res1).toEqual(res2);
    expect(res1.is_plant).toBe(true);
    expect(res1.status).toBe('diseased');
    expect(res1.crop).toBe('Tomato');
    expect(res1.predictions[0].disease).toBe('Early Blight');
    expect(res1.predictions[0].scientific_name).toBe('Alternaria solani');
    expect(res1.predictions[0].confidence).toBeGreaterThan(0.65);
  });

  it('identifies Melon Fruit Fly pest damage on Bitter Gourd when amber-orange puncture rot dominates', () => {
    const fruitFlyMetrics: LeafPixelMetrics = {
      healthyGreenRatio: 0.45,
      chloroticYellowRatio: 0.14,
      rustOrangeRatio: 0.22,
      necroticBrownRatio: 0.02,
      waterSoakedDarkRatio: 0.05,
      powderyWhiteRatio: 0.0,
      lesionTransitionRatio: 0.07,
      avgLuminance: 140,
      edgeContrast: 12
    };

    const result = classifyFromLeafMetrics(fruitFlyMetrics, 'Bitter Gourd');
    expect(result.is_plant).toBe(true);
    expect(result.crop).toBe('Bitter Gourd');
    expect(result.status).toBe('pest_damage');
    expect(result.predictions[0].disease).toBe('Melon Fruit Fly');
  });

  it('drops confidence and flags quality issues on blurry/dark images', () => {
    const darkBlurryMetrics: LeafPixelMetrics = {
      healthyGreenRatio: 0.30,
      chloroticYellowRatio: 0.08,
      rustOrangeRatio: 0.0,
      necroticBrownRatio: 0.05,
      waterSoakedDarkRatio: 0.03,
      powderyWhiteRatio: 0.0,
      lesionTransitionRatio: 0.01,
      avgLuminance: 25,
      edgeContrast: 1.8
    };

    const result = classifyFromLeafMetrics(darkBlurryMetrics);
    expect(result.image_quality_issues.length).toBeGreaterThanOrEqual(2);
    expect(result.predictions[0].confidence).toBeLessThan(0.60);
  });
});
