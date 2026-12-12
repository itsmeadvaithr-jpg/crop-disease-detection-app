import React, { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Download,
  Locate,
  AlertTriangle,
  CheckCircle,
  Info,
  TrendingUp,
  X
} from 'lucide-react';
import { db, initializeSettings } from '../../services/db';
import { GeoService } from '../../services/geo';
import { HotspotClusteringEngine } from '../../utils/clustering';
import { DiseaseHotspot } from '../../types';
import { cacheMapTilesForRegion } from './OfflineTileCache';
import { useLanguage } from '../../i18n/LanguageContext';
import { currentRegion } from '../../config/regionConfig';

// Fix Leaflet marker icons in React/Vite
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});
L.Marker.prototype.options.icon = defaultIcon;

export const HotspotMapView: React.FC = () => {
  const { t } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const farmMarkerRef = useRef<L.Marker | null>(null);
  const hotspotLayersRef = useRef<L.LayerGroup | null>(null);
  const scanLayersRef = useRef<L.LayerGroup | null>(null);
  const hasCenteredSavedLocationRef = useRef<boolean>(false);
  const isDraggingMarkerRef = useRef<boolean>(false);

  const [selectedHotspot, setSelectedHotspot] = useState<DiseaseHotspot | null>(null);
  const [isCachingTiles, setIsCachingTiles] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<{ current: number; total: number } | null>(null);
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const scans = useLiveQuery(() => db.scans.toArray(), []) || [];
  const storedHotspots = useLiveQuery(() => db.hotspots.toArray(), []) || [];

  const farmLat = settings?.farmLocation?.latitude || currentRegion.defaultCenter[0];
  const farmLon = settings?.farmLocation?.longitude || currentRegion.defaultCenter[1];

  // 1. Initialize Leaflet Map & handle resize cleanly
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [farmLat, farmLon],
      zoom: 12,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const hotspotGroup = L.layerGroup().addTo(map);
    hotspotLayersRef.current = hotspotGroup;
    const scanGroup = L.layerGroup().addTo(map);
    scanLayersRef.current = scanGroup;

    const marker = L.marker([farmLat, farmLon], {
      draggable: true
    }).addTo(map);

    marker
      .bindPopup(`<b>Farm Location Pin</b><br/>Drag or tap anywhere to relocate your farm.`);
    farmMarkerRef.current = marker;

    marker.on('dragstart', () => {
      isDraggingMarkerRef.current = true;
    });

    marker.on('dragend', async () => {
      isDraggingMarkerRef.current = false;
      const pos = marker.getLatLng();
      await updateFarmLocation(pos.lat, pos.lng);
    });

    map.on('click', async (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      await updateFarmLocation(e.latlng.lat, e.latlng.lng);
    });

    mapInstanceRef.current = map;

    // Ensure Leaflet renders cleanly across mobile/desktop viewport transitions
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(resizeTimer);
      hasCenteredSavedLocationRef.current = false;
      map.remove();
      mapInstanceRef.current = null;
      farmMarkerRef.current = null;
      hotspotLayersRef.current = null;
      scanLayersRef.current = null;
    };
  }, []);

  // Keep marker & map centered on the persisted farmLocation once Dexie settings load
  useEffect(() => {
    const map = mapInstanceRef.current;
    const marker = farmMarkerRef.current;
    if (!map || !marker || !settings?.farmLocation || isDraggingMarkerRef.current) return;

    const { latitude, longitude } = settings.farmLocation;
    marker.setLatLng([latitude, longitude]);

    if (!hasCenteredSavedLocationRef.current) {
      map.setView([latitude, longitude], map.getZoom());
      hasCenteredSavedLocationRef.current = true;
    }
  }, [settings?.farmLocation?.latitude, settings?.farmLocation?.longitude]);

  const updateFarmLocation = async (lat: number, lon: number) => {
    const existing = await db.settings.get('default');
    if (!existing) {
      await initializeSettings();
    }
    await db.settings.update('default', {
      farmLocation: {
        latitude: lat,
        longitude: lon,
        name: 'My Farm'
      }
    });
  };

  // 2. Re-compute DBSCAN Clusters when scans change
  useEffect(() => {
    if (!scans || scans.length === 0) {
      db.hotspots.clear();
      return;
    }

    const calculatedHotspots = HotspotClusteringEngine.clusterDiseaseEvents(scans, 500, 3, 30);

    db.hotspots.clear().then(() => {
      if (calculatedHotspots.length > 0) {
        db.hotspots.bulkPut(calculatedHotspots);
      }
    });
  }, [scans.length, farmLat, farmLon]);

  // 3. Render Hotspot Circles on Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = hotspotLayersRef.current;
    if (!map || !group) return;

    group.clearLayers();

    storedHotspots.forEach((spot) => {
      const color =
        spot.dominantSeverity === 'high'
          ? '#dc2626'
          : spot.dominantSeverity === 'moderate'
          ? '#f59e0b'
          : '#16a34a';

      const circle = L.circle([spot.latitude, spot.longitude], {
        color,
        fillColor: color,
        fillOpacity: 0.35,
        radius: spot.radiusMeters,
        weight: 2
      });

      circle.on('click', () => {
        setSelectedHotspot(spot);
      });

      circle.bindTooltip(
        `<b>${spot.disease}</b><br/>Cases: ${spot.caseCount} | Severity: ${spot.dominantSeverity}`,
        { permanent: false, direction: 'top' }
      );

      group.addLayer(circle);

      const centerMarker = L.circleMarker([spot.latitude, spot.longitude], {
        radius: 6,
        color: '#ffffff',
        fillColor: color,
        fillOpacity: 1,
        weight: 2
      });
      centerMarker.on('click', () => setSelectedHotspot(spot));
      group.addLayer(centerMarker);
    });
  }, [storedHotspots]);

  // 4. Render individual geo-tagged scans so every scan is immediately visible on the map
  useEffect(() => {
    const group = scanLayersRef.current;
    if (!group) return;

    group.clearLayers();

    scans.forEach((scan) => {
      if (!scan.location) return;
      const color =
        scan.status === 'healthy'
          ? '#16a34a'
          : scan.severity === 'high'
          ? '#dc2626'
          : scan.severity === 'moderate'
          ? '#f59e0b'
          : '#0284c7';

      const scanDot = L.circleMarker([scan.location.latitude, scan.location.longitude], {
        radius: 7,
        color: '#ffffff',
        fillColor: color,
        fillOpacity: 0.9,
        weight: 2
      });

      const pct = Math.round((scan.confidence || 0) * 100);
      const dateStr = new Date(scan.createdAt).toLocaleDateString();
      scanDot.bindPopup(
        `<b>${scan.crop}: ${scan.primaryDisease}</b><br/>Confidence: ${pct}% | Severity: ${scan.severity}<br/><span style="color:#64748b">${dateStr}</span>`
      );
      group.addLayer(scanDot);
    });
  }, [scans]);

  const handleLocateMe = async () => {
    setIsLocating(true);
    try {
      const pos = await GeoService.getCurrentPosition();
      if (mapInstanceRef.current && farmMarkerRef.current) {
        mapInstanceRef.current.setView([pos.latitude, pos.longitude], 14);
        farmMarkerRef.current.setLatLng([pos.latitude, pos.longitude]);
        await updateFarmLocation(pos.latitude, pos.longitude);
      }
    } catch (err: any) {
      alert(`Location access failed: ${err.message || 'Please enable GPS permissions.'}`);
    } finally {
      setIsLocating(false);
    }
  };

  const handleCacheTiles = async () => {
    setIsCachingTiles(true);
    setCacheProgress({ current: 0, total: 100 });
    setCacheMessage(null);

    try {
      const result = await cacheMapTilesForRegion(farmLat, farmLon, (curr, total) => {
        setCacheProgress({ current: curr, total });
      });
      setCacheMessage(`Success: ${result.cachedCount} offline map tiles downloaded!`);
    } catch (err: any) {
      setCacheMessage(`Tile caching note: ${err.message || 'Complete'}`);
    } finally {
      setIsCachingTiles(false);
      setTimeout(() => setCacheMessage(null), 5000);
    }
  };

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto space-y-4">
      {/* Top Map Controls */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-agri-700 shrink-0" />
            <span>{t.map.title}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tap map to select farm location ({farmLat.toFixed(4)}°, {farmLon.toFixed(4)}°).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 active:scale-95 transition-all"
            title="Use current GPS"
          >
            <Locate className={`w-4 h-4 text-agri-700 ${isLocating ? 'animate-spin' : ''}`} />
            <span>GPS Locate</span>
          </button>

          <button
            onClick={handleCacheTiles}
            disabled={isCachingTiles}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-agri-700 hover:bg-agri-800 text-white text-xs font-extrabold shadow-sm active:scale-95 transition-all disabled:opacity-50"
          >
            <Download className={`w-4 h-4 ${isCachingTiles ? 'animate-bounce' : ''}`} />
            <span>{isCachingTiles ? 'Saving...' : t.map.cacheTilesBtn}</span>
          </button>
        </div>
      </div>

      {cacheProgress && isCachingTiles && (
        <div className="bg-agri-50 border border-agri-200 p-2.5 rounded-xl text-xs font-bold text-agri-800 flex items-center justify-between">
          <span>Downloading offline map tiles for your farm area...</span>
          <span>
            {cacheProgress.current} / {cacheProgress.total}
          </span>
        </div>
      )}

      {cacheMessage && (
        <div className="bg-emerald-50 border border-emerald-300 p-2.5 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{cacheMessage}</span>
        </div>
      )}

      {/* Responsive Desktop Split: Map (left 2/3) + Hotspot Panel (right 1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Embedded Leaflet Map */}
        <div className="lg:col-span-2 relative w-full h-[360px] sm:h-[440px] lg:h-[540px] rounded-2xl overflow-hidden border-2 border-slate-300 shadow-md">
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* Floating Map Legend */}
          <div className="absolute bottom-3 left-3 z-[500] bg-white/95 backdrop-blur-sm p-2.5 sm:p-3 rounded-xl shadow-lg border border-slate-200 text-xs space-y-1">
            <div className="font-extrabold text-slate-800 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-agri-700" />
              <span>Hotspot Severity</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block"></span>
              <span>High</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
              <span>Moderate</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block"></span>
              <span>Low</span>
            </div>
          </div>
        </div>

        {/* Side Panel: Active Hotspots List & Selected Detail */}
        <div className="space-y-4">
          {selectedHotspot && (
            <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-agri-400 shadow-lg space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-6 h-6 shrink-0 ${
                      selectedHotspot.dominantSeverity === 'high'
                        ? 'text-rose-600'
                        : selectedHotspot.dominantSeverity === 'moderate'
                        ? 'text-amber-500'
                        : 'text-emerald-600'
                    }`}
                  />
                  <div>
                    <h3 className="text-base font-black text-slate-900">{selectedHotspot.disease}</h3>
                    <p className="text-xs text-slate-500">Radius: ~{selectedHotspot.radiusMeters}m</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedHotspot(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Cases</span>
                  <span className="text-sm font-black text-slate-800">{selectedHotspot.caseCount}</span>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Severity</span>
                  <span className="text-sm font-black uppercase text-amber-700">
                    {selectedHotspot.dominantSeverity}
                  </span>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Trend</span>
                  <span className="text-sm font-black text-slate-800 flex items-center justify-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
                    {selectedHotspot.trend}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-amber-50 p-3 rounded-xl border border-amber-200 font-medium">
                ⚠️ <b>Recommended Action:</b> Inspect nearby fields for early foliar lesions. Avoid overhead sprinkler irrigation and apply recommended controls if spores are spreading.
              </p>
            </div>
          )}

          {/* Active Clusters Directory */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-2.5">
            <h3 className="text-sm font-black text-slate-800">
              {t.map.clusterCount} ({storedHotspots.length})
            </h3>
            {storedHotspots.length === 0 ? (
              <p className="text-xs text-slate-500">
                No clusters detected yet (requires ≥3 same-disease scans within 500m).
              </p>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {storedHotspots.map((spot) => (
                  <button
                    key={spot.clusterId}
                    onClick={() => {
                      setSelectedHotspot(spot);
                      mapInstanceRef.current?.setView([spot.latitude, spot.longitude], 14);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors text-xs ${
                      selectedHotspot?.clusterId === spot.clusterId
                        ? 'bg-agri-50 border-agri-500'
                        : 'bg-slate-50 border-slate-200 hover:border-agri-300'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span className="truncate">{spot.disease}</span>
                      <span className="text-rose-700 shrink-0">{spot.caseCount} cases</span>
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      Severity: {spot.dominantSeverity} • Trend: {spot.trend}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
