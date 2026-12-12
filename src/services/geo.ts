import { GeoLocation } from '../types';

/**
 * Geolocation and Privacy Protection Service
 */
export class GeoService {
  /**
   * Get current device coordinates with timeout and fallback
   */
  public static async getCurrentPosition(): Promise<GeoLocation> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject(new Error('Geolocation is not supported by your browser'));
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            altitude: pos.coords.altitude
          });
        },
        (err) => {
          reject(err);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  }

  /**
   * Privacy Protection: Snap exact coordinates to a coarse grid (~1 km)
   * to ensure farm privacy when aggregating disease events into shared hotspots.
   */
  public static snapToCoarseGrid(lat: number, lon: number, precision: number = 0.0025): { lat: number; lon: number } {
    return {
      lat: Math.round(lat / precision) * precision,
      lon: Math.round(lon / precision) * precision
    };
  }

  /**
   * Calculate distance in meters between two lat/lon coordinates using Haversine formula
   */
  public static calculateDistanceMeters(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371000; // Earth radius in meters
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
