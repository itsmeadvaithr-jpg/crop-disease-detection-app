import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ShieldCheck, Wifi, WifiOff, Globe } from 'lucide-react';

interface HeaderProps {
  isOnline: boolean;
  lowDataMode: boolean;
  queuedCount: number;
}

export const Header: React.FC<HeaderProps> = ({ isOnline, lowDataMode, queuedCount }) => {
  const { language, setLanguage, t } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  };

  return (
    <header className="sticky top-0 z-40 bg-agri-700 text-white shadow-md px-3 sm:px-6 py-2.5 sm:py-3 border-b-2 border-agri-800">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        {/* App Title & Branding */}
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-agri-100 flex items-center justify-center text-agri-700 font-bold shadow-inner shrink-0">
            <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7 text-agri-700" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black tracking-tight leading-none text-white truncate">
              {t.appName}
            </h1>
            <p className="hidden sm:block text-xs text-agri-100 font-medium truncate mt-0.5">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        {/* Status Indicators & Language Toggle */}
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
          {lowDataMode && (
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-agri-800 text-agri-100 border border-agri-600">
              {t.lowData}
            </span>
          )}

          {/* Queued uploads badge */}
          {queuedCount > 0 && (
            <span
              className="px-2 py-1 rounded-full text-xs font-bold bg-amber-400 text-amber-950 flex items-center gap-1 animate-pulse"
              title="Scans waiting for internet connection"
            >
              ⏳ {queuedCount}
            </span>
          )}

          {/* Network Indicator */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
              isOnline
                ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/40'
                : 'bg-rose-500/30 text-rose-100 border border-rose-400/50'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">{t.online}</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-rose-300" />
                <span>{t.offline}</span>
              </>
            )}
          </div>

          {/* Language Switcher Button */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-agri-800 hover:bg-agri-900 text-agri-50 text-xs font-bold border border-agri-600 active:scale-95 transition-transform"
            aria-label="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-agri-200" />
            <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
