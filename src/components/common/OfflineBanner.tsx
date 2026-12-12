import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface OfflineBannerProps {
  isOnline: boolean;
  queuedCount: number;
  onSyncNow?: () => void;
  isSyncing?: boolean;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  isOnline,
  queuedCount,
  onSyncNow,
  isSyncing = false
}) => {
  const { t } = useLanguage();

  if (isOnline && queuedCount === 0) {
    return null;
  }

  return (
    <div className="bg-amber-500 text-amber-950 px-3 sm:px-6 py-2 text-xs sm:text-sm font-semibold border-b border-amber-600 shadow-sm">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          {!isOnline ? (
            <>
              <WifiOff className="w-4 h-4 text-amber-950 shrink-0 animate-bounce" />
              <span>{t.offline}: Operating with cached data & on-device offline analysis.</span>
            </>
          ) : (
            <span>{queuedCount} scan(s) queued for sync with Gemini AI.</span>
          )}
        </div>

        {isOnline && queuedCount > 0 && onSyncNow && (
          <button
            onClick={onSyncNow}
            disabled={isSyncing}
            className="flex items-center gap-1 bg-amber-900 text-white text-xs px-3 py-1.5 rounded-lg font-bold hover:bg-amber-800 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Sync Now</span>
          </button>
        )}
      </div>
    </div>
  );
};
