import { describe, it, expect } from 'vitest';
import { HotspotClusteringEngine } from '../utils/clustering';
import { ScanRecord } from '../types';

describe('DBSCAN Hotspot Clustering Engine', () => {
  it('correctly clusters positive disease events within eps threshold', () => {
    const baseLat = 20.5937;
    const baseLon = 78.9629;
    const now = Date.now();

    // 4 points within 200m of each other (should form 1 cluster since minPts=3, eps=500m)
    const scans: ScanRecord[] = [
      {
        uuid: 'scan_1',
        createdAt: now,
        thumbnailBase64: '',
        crop: 'Tomato',
        plantPart: 'leaf',
        status: 'diseased',
        primaryDisease: 'Early Blight',
        scientificName: 'Alternaria solani',
        confidence: 0.85,
        severity: 'high',
        candidates: [],
        evidence: 'Target spot rings',
        imageQualityIssues: [],
        recommendedNextPhoto: null,
        location: { latitude: baseLat, longitude: baseLon },
        isSynced: true,
        isProvisional: false,
        source: 'gemini'
      },
      {
        uuid: 'scan_2',
        createdAt: now - 3600000,
        thumbnailBase64: '',
        crop: 'Tomato',
        plantPart: 'leaf',
        status: 'diseased',
        primaryDisease: 'Early Blight',
        scientificName: 'Alternaria solani',
        confidence: 0.90,
        severity: 'high',
        candidates: [],
        evidence: 'Concentric rings',
        imageQualityIssues: [],
        recommendedNextPhoto: null,
        location: { latitude: baseLat + 0.0003, longitude: baseLon + 0.0003 },
        isSynced: true,
        isProvisional: false,
        source: 'gemini'
      },
      {
        uuid: 'scan_3',
        createdAt: now - 7200000,
        thumbnailBase64: '',
        crop: 'Tomato',
        plantPart: 'leaf',
        status: 'diseased',
        primaryDisease: 'Early Blight',
        scientificName: 'Alternaria solani',
        confidence: 0.80,
        severity: 'moderate',
        candidates: [],
        evidence: 'Lower foliar lesions',
        imageQualityIssues: [],
        recommendedNextPhoto: null,
        location: { latitude: baseLat + 0.0005, longitude: baseLon + 0.0002 },
        isSynced: true,
        isProvisional: false,
        source: 'gemini'
      },
      {
        uuid: 'scan_4',
        createdAt: now - 10800000,
        thumbnailBase64: '',
        crop: 'Tomato',
        plantPart: 'leaf',
        status: 'diseased',
        primaryDisease: 'Early Blight',
        scientificName: 'Alternaria solani',
        confidence: 0.88,
        severity: 'high',
        candidates: [],
        evidence: 'Target ring symptoms',
        imageQualityIssues: [],
        recommendedNextPhoto: null,
        location: { latitude: baseLat + 0.0008, longitude: baseLon + 0.0012 },
        isSynced: true,
        isProvisional: false,
        source: 'gemini'
      }
    ];

    const clusters = HotspotClusteringEngine.clusterDiseaseEvents(scans, 500, 3, 30);

    expect(clusters.length).toBe(1);
    expect(clusters[0].disease).toBe('Early Blight');
    expect(clusters[0].caseCount).toBe(4);
    expect(clusters[0].dominantSeverity).toBe('high');
    expect(clusters[0].radiusMeters).toBeGreaterThanOrEqual(150);
  });

  it('ignores healthy plants and points of different disease types', () => {
    const baseLat = 20.5937;
    const baseLon = 78.9629;
    const now = Date.now();

    const scans: ScanRecord[] = [
      {
        uuid: 'scan_healthy_1',
        createdAt: now,
        thumbnailBase64: '',
        crop: 'Tomato',
        plantPart: 'leaf',
        status: 'healthy',
        primaryDisease: 'None',
        scientificName: '',
        confidence: 0.99,
        severity: 'low',
        candidates: [],
        evidence: '',
        imageQualityIssues: [],
        recommendedNextPhoto: null,
        location: { latitude: baseLat, longitude: baseLon },
        isSynced: true,
        isProvisional: false,
        source: 'gemini'
      },
      {
        uuid: 'scan_cardamom_1',
        createdAt: now,
        thumbnailBase64: '',
        crop: 'Cardamom',
        plantPart: 'leaf',
        status: 'diseased',
        primaryDisease: 'Azhukal (Capsule & Rhizome Rot)',
        scientificName: 'Phytophthora meadii',
        confidence: 0.85,
        severity: 'moderate',
        candidates: [],
        evidence: '',
        imageQualityIssues: [],
        recommendedNextPhoto: null,
        location: { latitude: baseLat, longitude: baseLon },
        isSynced: true,
        isProvisional: false,
        source: 'gemini'
      }
    ];

    // Less than minPts (3), so 0 clusters should be created
    const clusters = HotspotClusteringEngine.clusterDiseaseEvents(scans, 500, 3, 30);
    expect(clusters.length).toBe(0);
  });
});
