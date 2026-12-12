import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, initializeSettings } from './services/db';
import { Header } from './components/common/Header';
import { BottomNav, DesktopSideNav, ActiveTab } from './components/common/BottomNav';
import { OfflineBanner } from './components/common/OfflineBanner';
import { OfflineSyncCoordinator } from './services/offlineSync';
import { ScanView } from './features/scan/ScanView';
import { DashboardView } from './features/dashboard/DashboardView';
import { HotspotMapView } from './features/hotspots/HotspotMapView';
import { AdvisorView } from './features/advisor/AdvisorView';
import { WeatherView } from './features/weather/WeatherView';
import { SchemesView } from './features/schemes/SchemesView';
import { SettingsView } from './features/settings/SettingsView';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scan');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [advisorTarget, setAdvisorTarget] = useState<{ disease?: string; crop?: string }>({});

  // Monitor network status & auto sync
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      OfflineSyncCoordinator.processQueue().catch(console.error);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    initializeSettings()
      .then(() => {
        if (navigator.onLine) {
          OfflineSyncCoordinator.processQueue().catch(console.error);
        }
      })
      .catch(console.error);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const queuedItems = useLiveQuery(() => db.syncQueue.toArray(), []) || [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const handleSyncNow = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    try {
      await OfflineSyncCoordinator.processQueue();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleNavigateToTreatment = (diseaseName: string, cropName?: string) => {
    setAdvisorTarget({ disease: diseaseName, crop: cropName });
    setActiveTab('advisor');
  };

  return (
    <div className="flex flex-col min-h-screen bg-agri-50 text-slate-900">
      {/* Top Header */}
      <Header
        isOnline={isOnline}
        lowDataMode={!!settings?.lowDataMode}
        queuedCount={queuedItems.length}
      />

      {/* Offline Status & Sync Alert */}
      <OfflineBanner
        isOnline={isOnline}
        queuedCount={queuedItems.length}
        onSyncNow={handleSyncNow}
        isSyncing={isSyncing}
      />

      {/* Responsive Desktop Shell: Left Sidebar + Main Content */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
        <DesktopSideNav activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Main Feature View (extra bottom padding only on mobile where BottomNav is visible) */}
        <main className="flex-1 min-w-0 pb-24 md:pb-8">
          {activeTab === 'scan' && (
            <ScanView onNavigateToTreatment={handleNavigateToTreatment} />
          )}
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'map' && <HotspotMapView />}
          {activeTab === 'advisor' && (
            <AdvisorView
              initialDisease={advisorTarget.disease}
              initialCrop={advisorTarget.crop}
            />
          )}
          {activeTab === 'weather' && <WeatherView />}
          {activeTab === 'schemes' && <SchemesView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Fixed Bottom Navigation (Mobile only < 768px) */}
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};
