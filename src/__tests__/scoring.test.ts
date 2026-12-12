import { describe, it, expect } from 'vitest';

export function evaluateConfidence(score: number, threshold: number = 0.60): {
  label: 'Very Likely' | 'Possible' | 'Uncertain / Low Confidence';
  isBelowThreshold: boolean;
  color: 'green' | 'amber' | 'red';
} {
  if (score >= 0.80) {
    return { label: 'Very Likely', isBelowThreshold: false, color: 'green' };
  } else if (score >= threshold) {
    return { label: 'Possible', isBelowThreshold: false, color: 'amber' };
  } else {
    return { label: 'Uncertain / Low Confidence', isBelowThreshold: true, color: 'red' };
  }
}

describe('Confidence Threshold & Plain-Language Scoring', () => {
  it('correctly categorizes scores above 80% as Very Likely (Green)', () => {
    const res = evaluateConfidence(0.85, 0.60);
    expect(res.label).toBe('Very Likely');
    expect(res.color).toBe('green');
    expect(res.isBelowThreshold).toBe(false);
  });

  it('correctly categorizes scores between threshold (60%) and 80% as Possible (Amber)', () => {
    const res = evaluateConfidence(0.68, 0.60);
    expect(res.label).toBe('Possible');
    expect(res.color).toBe('amber');
    expect(res.isBelowThreshold).toBe(false);
  });

  it('flags predictions below configurable threshold as Uncertain / Low Confidence (Red)', () => {
    const res = evaluateConfidence(0.52, 0.60);
    expect(res.label).toBe('Uncertain / Low Confidence');
    expect(res.color).toBe('red');
    expect(res.isBelowThreshold).toBe(true);
  });

  it('respects a higher custom confidence threshold (e.g. 75%)', () => {
    const res = evaluateConfidence(0.70, 0.75);
    expect(res.isBelowThreshold).toBe(true);
    expect(res.label).toBe('Uncertain / Low Confidence');
  });
});
