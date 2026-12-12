import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  Camera,
  MapPin,
  LayoutDashboard,
  BookOpen,
  CloudSun,
  Landmark,
  MessageSquare,
  Settings,
  Leaf
} from 'lucide-react';

export type ActiveTab =
  | 'scan'
  | 'dashboard'
  | 'map'
  | 'advisor'
  | 'weather'
  | 'schemes'
  | 'settings';

interface BottomNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

const useNavItems = () => {
  const { t } = useLanguage();
  return [
    { id: 'scan' as ActiveTab, label: t.nav.scan, icon: Camera, primary: true },
    { id: 'dashboard' as ActiveTab, label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'map' as ActiveTab, label: t.nav.map, icon: MapPin },
    { id: 'advisor' as ActiveTab, label: t.nav.advisor, icon: BookOpen },
    { id: 'weather' as ActiveTab, label: t.nav.weather, icon: CloudSun },
    { id: 'schemes' as ActiveTab, label: t.nav.schemes, icon: Landmark },

    { id: 'settings' as ActiveTab, label: t.nav.settings, icon: Settings }
  ];
};

/**
 * Mobile Fixed Bottom Navigation Bar (< 768px).
 * All icons sit cleanly aligned on the same baseline with zero overlap or clipping.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const navItems = useNavItems();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] safe-area-bottom"
    >
      <div className="flex items-center justify-between gap-1 px-2 py-2 overflow-x-auto no-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.primary) {
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center shrink-0 min-w-[58px] h-12 px-2.5 rounded-xl transition-all active:scale-95 ${
                  isActive
                    ? 'bg-agri-700 text-white shadow-sm ring-2 ring-agri-300'
                    : 'bg-agri-600 text-white hover:bg-agri-700 shadow-sm'
                }`}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[10px] font-black leading-none mt-1 truncate max-w-[52px]">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center shrink-0 min-w-[54px] h-12 px-2 rounded-xl transition-colors active:scale-95 ${
                isActive
                  ? 'text-agri-800 font-extrabold bg-agri-100/80 ring-1 ring-agri-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              <span className="text-[10px] font-semibold leading-none mt-1 truncate max-w-[54px] text-center">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

/**
 * Desktop Sidebar Navigation (>= 768px).
 */
export const DesktopSideNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const navItems = useNavItems();
  const { t } = useLanguage();

  return (
    <aside
      aria-label="Desktop Navigation"
      className="hidden md:flex md:flex-col md:w-56 lg:w-64 shrink-0 bg-white border-r border-slate-200 p-4 justify-between sticky top-[62px] h-[calc(100vh-62px)] overflow-y-auto"
    >
      <div className="space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.primary) {
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-extrabold text-sm transition-all mb-3 ${
                  isActive
                    ? 'bg-agri-700 text-white shadow-md ring-2 ring-agri-300'
                    : 'bg-agri-600 text-white hover:bg-agri-700 shadow-sm'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                isActive
                  ? 'bg-agri-50 text-agri-800 font-extrabold border border-agri-200'
                  : 'text-slate-600 font-semibold hover:bg-slate-50 hover:text-slate-900 border border-transparent'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-agri-700 stroke-[2.5]' : 'stroke-2'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 p-3 rounded-xl bg-agri-50 border border-agri-200 text-xs text-agri-900 space-y-1">
        <div className="flex items-center gap-1.5 font-extrabold">
          <Leaf className="w-4 h-4 text-agri-700" />
          <span>{t.appName} PWA</span>
        </div>
        <p className="text-[11px] text-agri-800/80 leading-snug">
          Offline-ready disease diagnosis, farm hotspot radar & weather spray advisor.
        </p>
      </div>
    </aside>
  );
};
