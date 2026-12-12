import { GeoService } from '../services/geo';
import { DiseaseHotspot, ScanRecord, SeverityLevel } from '../types';

export interface DataPoint {
  id: string;
  lat: number;
  lon: number;
  disease: string;
  severity: SeverityLevel;
  timestamp: number;
}

/**
 * Client-Side DBSCAN (Density-Based Spatial Clustering of Applications with Noise)
 * Clusters positive disease events by geographic proximity (default eps ~500m, minPts 3).
 */
export class HotspotClusteringEngine {
  /**
   * Cluster scans by disease type and geographic distance
   */
  public static clusterDiseaseEvents(
    scans: ScanRecord[],
    epsMeters: number = 500,
    minPts: number = 3,
    timeWindowDays: number = 30
  ): DiseaseHotspot[] {
    const cutoffTime = Date.now() - timeWindowDays * 24 * 60 * 60 * 1000;

    // Filter positive diseased scans with valid GPS within the time window
    const eligibleScans = scans.filter(
      (s) =>
        s.status === 'diseased' &&
        s.primaryDisease &&
        s.location &&
        s.createdAt >= cutoffTime
    );

    // Group by primary disease first (clusters form per disease)
    const diseaseGroups = new Map<string, DataPoint[]>();
    for (const scan of eligibleScans) {
      if (!scan.location) continue;
      // Snap to coarse grid for farmer privacy
      const coarse = GeoService.snapToCoarseGrid(scan.location.latitude, scan.location.longitude);
      const pt: DataPoint = {
        id: scan.uuid,
        lat: coarse.lat,
        lon: coarse.lon,
        disease: scan.primaryDisease,
        severity: scan.severity,
        timestamp: scan.createdAt
      };

      const group = diseaseGroups.get(scan.primaryDisease) || [];
      group.push(pt);
      diseaseGroups.set(scan.primaryDisease, group);
    }

    const hotspots: DiseaseHotspot[] = [];

    // Run DBSCAN on each disease group
    for (const [disease, points] of diseaseGroups.entries()) {
      const clusters = this.runDBSCAN(points, epsMeters, minPts);

      for (let i = 0; i < clusters.length; i++) {
        const clusterPoints = clusters[i];
        if (clusterPoints.length < minPts) continue;

        // Calculate centroid
        let sumLat = 0;
        let sumLon = 0;
        let maxDist = 0;
        let highCount = 0;
        let modCount = 0;
        let latestTime = 0;

        for (const p of clusterPoints) {
          sumLat += p.lat;
          sumLon += p.lon;
          if (p.severity === 'high') highCount++;
          if (p.severity === 'moderate') modCount++;
          if (p.timestamp > latestTime) latestTime = p.timestamp;
        }

        const centerLat = sumLat / clusterPoints.length;
        const centerLon = sumLon / clusterPoints.length;

        // Compute radius
        for (const p of clusterPoints) {
          const dist = GeoService.calculateDistanceMeters(centerLat, centerLon, p.lat, p.lon);
          if (dist > maxDist) maxDist = dist;
        }

        const radiusMeters = Math.max(Math.round(maxDist), 150); // min 150m visual radius

        // Determine dominant severity
        let dominantSeverity: SeverityLevel = 'low';
        let severityScore = 2; // 1-5 scale
        if (highCount >= clusterPoints.length * 0.4) {
          dominantSeverity = 'high';
          severityScore = 5;
        } else if (modCount + highCount >= clusterPoints.length * 0.5) {
          dominantSeverity = 'moderate';
          severityScore = 3.5;
        }

        // Determine trend: compare oldest half vs newest half
        const halfTime = (Date.now() + cutoffTime) / 2;
        const recentCount = clusterPoints.filter((p) => p.timestamp > halfTime).length;
        const olderCount = clusterPoints.length - recentCount;
        let trend: 'rising' | 'stable' | 'falling' = 'stable';
        if (recentCount > olderCount * 1.5) trend = 'rising';
        else if (olderCount > recentCount * 1.5) trend = 'falling';

        hotspots.push({
          clusterId: `cluster_${disease.toLowerCase().replace(/\s+/g, '_')}_${i + 1}`,
          disease,
          latitude: centerLat,
          longitude: centerLon,
          radiusMeters,
          caseCount: clusterPoints.length,
          severityScore,
          dominantSeverity,
          trend,
          lastReportedAt: latestTime,
          sampleEventIds: clusterPoints.map((p) => p.id)
        });
      }
    }

    return hotspots;
  }

  private static runDBSCAN(points: DataPoint[], eps: number, minPts: number): DataPoint[][] {
    const visited = new Set<string>();
    const clustered = new Set<string>();
    const clusters: DataPoint[][] = [];

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (visited.has(p.id)) continue;
      visited.add(p.id);

      const neighbors = this.regionQuery(points, p, eps);
      if (neighbors.length < minPts) {
        // Mark as noise for now
        continue;
      }

      // Start a new cluster
      const cluster: DataPoint[] = [p];
      clustered.add(p.id);

      const queue = [...neighbors];
      let qIdx = 0;

      while (qIdx < queue.length) {
        const neighbor = queue[qIdx++];
        if (!visited.has(neighbor.id)) {
          visited.add(neighbor.id);
          const nNeighbors = this.regionQuery(points, neighbor, eps);
          if (nNeighbors.length >= minPts) {
            for (const nn of nNeighbors) {
              if (!queue.some((q) => q.id === nn.id)) {
                queue.push(nn);
              }
            }
          }
        }

        if (!clustered.has(neighbor.id)) {
          clustered.add(neighbor.id);
          cluster.push(neighbor);
        }
      }

      clusters.push(cluster);
    }

    return clusters;
  }

  private static regionQuery(points: DataPoint[], target: DataPoint, eps: number): DataPoint[] {
    const neighbors: DataPoint[] = [];
    for (const p of points) {
      const dist = GeoService.calculateDistanceMeters(target.lat, target.lon, p.lat, p.lon);
      if (dist <= eps) {
        neighbors.push(p);
      }
    }
    return neighbors;
  }
}
