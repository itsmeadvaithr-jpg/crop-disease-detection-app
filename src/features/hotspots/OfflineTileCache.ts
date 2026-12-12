/**
 * Offline OpenStreetMap Tile Cacher
 * Downloads tiles for zoom levels 11 to 14 in a ~15-20km bounding box
 * around the user's saved farm location into the CacheStorage API.
 */
export async function cacheMapTilesForRegion(
  centerLat: number,
  centerLon: number,
  onProgress?: (progress: number, total: number) => void
): Promise<{ success: boolean; cachedCount: number }> {
  if (!('caches' in window)) {
    throw new Error('CacheStorage API is not supported in this browser.');
  }

  const cache = await caches.open('osm-tiles-cache');
  const zoomLevels = [11, 12, 13]; // Reasonable radius for offline tiles without bloat
  const tileUrls: string[] = [];

  for (const zoom of zoomLevels) {
    const centerTileX = lon2tile(centerLon, zoom);
    const centerTileY = lat2tile(centerLat, zoom);

    // 3x3 grid around center tile
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const x = centerTileX + dx;
        const y = centerTileY + dy;
        const sub = ['a', 'b', 'c'][Math.abs((x + y) % 3)];
        tileUrls.push(`https://${sub}.tile.openstreetmap.org/${zoom}/${x}/${y}.png`);
      }
    }
  }

  let cachedCount = 0;
  for (let i = 0; i < tileUrls.length; i++) {
    const url = tileUrls[i];
    try {
      const match = await cache.match(url);
      if (!match) {
        const response = await fetch(url, { mode: 'cors' });
        if (response.ok) {
          await cache.put(url, response);
          cachedCount++;
        }
      }
    } catch (e) {
      // Ignore individual tile fetch error in offline/flaky network
    }
    if (onProgress) {
      onProgress(i + 1, tileUrls.length);
    }
  }

  return { success: true, cachedCount };
}

function lon2tile(lon: number, zoom: number) {
  return Math.floor(((lon + 180) / 360) * Math.pow(2, zoom));
}

function lat2tile(lat: number, zoom: number) {
  return Math.floor(
    ((1 -
      Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) /
        Math.PI) /
      2) *
      Math.pow(2, zoom)
  );
}
