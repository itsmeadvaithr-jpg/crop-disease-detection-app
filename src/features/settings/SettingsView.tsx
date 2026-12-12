import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Settings,
  Key,
  Sliders,
  Globe,
  Trash2,
  CheckCircle,
  WifiOff,
  ChevronDown,
  ChevronUp,
  Sparkles
} from 'lucide-react';
import { db } from '../../services/db';
import { GeminiService } from '../../services/gemini';

import { useLanguage } from '../../i18n/LanguageContext';

export const SettingsView: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const settings = useLiveQuery(() => db.settings.get('default'), []);

  const [threshold, setThreshold] = useState<number>(0.60);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [showAdvancedKey, setShowAdvancedKey] = useState<boolean>(false);
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [isTestingKey, setIsTestingKey] = useState<boolean>(false);
  const [keyStatusMsg, setKeyStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (settings?.confidenceThreshold !== undefined) {
      setThreshold(settings.confidenceThreshold);
    }
    if (settings?.geminiApiKeyEncrypted !== undefined && !apiKeyInput) {
      setApiKeyInput(settings.geminiApiKeyEncrypted);
    }
  }, [settings?.confidenceThreshold, settings?.geminiApiKeyEncrypted]);

  const hasCloudKey = GeminiService.hasUsableCloudKey(settings?.geminiApiKeyEncrypted);

  const handleSaveAndTestKey = async () => {
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      await db.settings.update('default', { geminiApiKeyEncrypted: '' });
      setKeyStatusMsg({ ok: false, text: 'API key cleared. Using offline pixel analysis.' });
      return;
    }
    setIsTestingKey(true);
    setKeyStatusMsg(null);
    try {
      const res = await GeminiService.testApiKey(trimmed);
      if (res.valid) {
        await db.settings.update('default', { geminiApiKeyEncrypted: trimmed });
        setKeyStatusMsg({ ok: true, text: 'Gemini API key verified and saved!' });
        showNotice('Gemini API key saved!');
      } else {
        setKeyStatusMsg({ ok: false, text: res.error || 'Invalid API key.' });
      }
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleThresholdChange = async (val: number) => {
    setThreshold(val);
    await db.settings.update('default', { confidenceThreshold: val });
    showNotice('Confidence threshold saved!');
  };

  const handleLowDataToggle = async () => {
    const current = !!settings?.lowDataMode;
    await db.settings.update('default', { lowDataMode: !current });
    showNotice(`Low-data mode ${!current ? 'enabled' : 'disabled'}`);
  };

  const handleClearAllData = async () => {
    if (window.confirm(t.settings.clearDataConfirm)) {
      await db.scans.clear();
      await db.hotspots.clear();
      await db.syncQueue.clear();
      await db.cachedWeather.clear();
      if ('caches' in window) {
        await caches.delete('osm-tiles-cache');
      }
      alert('Local scans, cached tiles, and offline data cleared successfully.');
      window.location.reload();
    }
  };

  const showNotice = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 3000);
  };

  return (
    <div className="p-3 sm:p-6 max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-agri-700 shrink-0" />
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">{t.settings.title}</h2>
            <p className="text-xs text-slate-500">App settings & configuration</p>
          </div>
        </div>
      </div>

      {saveNotice && (
        <div className="bg-emerald-50 border border-emerald-300 p-3 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Responsive 2-column grid for settings controls on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Confidence Threshold Configuration */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-agri-700 shrink-0" />
            <div>
              <h3 className="text-sm font-black text-slate-800">{t.settings.thresholdTitle}</h3>
              <p className="text-xs text-slate-500">
                Predictions below this score show a low-confidence caution.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <input
              type="range"
              min="0.40"
              max="0.85"
              step="0.05"
              value={threshold}
              onChange={(e) => handleThresholdChange(parseFloat(e.target.value))}
              className="flex-1 accent-agri-700 cursor-pointer h-2 bg-slate-200 rounded-lg"
            />
            <span className="font-mono font-black text-base text-agri-800 w-12 text-right">
              {(threshold * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Language Selector */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-agri-700 shrink-0" />
            <div>
              <h3 className="text-sm font-black text-slate-800">{t.settings.languageTitle}</h3>
              <p className="text-xs text-slate-500">Select app interface language</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={() => setLanguage('en')}
              className={`min-h-[46px] rounded-xl font-bold text-sm border-2 transition-all ${
                language === 'en'
                  ? 'bg-agri-50 border-agri-600 text-agri-900 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('hi')}
              className={`min-h-[46px] rounded-xl font-bold text-sm border-2 transition-all ${
                language === 'hi'
                  ? 'bg-agri-50 border-agri-600 text-agri-900 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              हिन्दी (Hindi)
            </button>
          </div>
        </div>

        {/* Low-Data Mode Toggle */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-5 h-5 text-slate-600 shrink-0" />
            <div>
              <h3 className="text-sm font-black text-slate-800">{t.settings.lowDataTitle}</h3>
              <p className="text-xs text-slate-500">
                Compress images aggressively and reduce bandwidth.
              </p>
            </div>
          </div>

          <button
            onClick={handleLowDataToggle}
            aria-label="Toggle Low-Data Mode"
            className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${
              settings?.lowDataMode ? 'bg-agri-700' : 'bg-slate-300'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full bg-white block shadow absolute top-1 transition-transform ${
                settings?.lowDataMode ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>

        {/* Gemini Vision AI Key Configuration */}
        <div className="md:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Key className="w-5 h-5 text-agri-700 shrink-0" />
              <div>
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <span>Gemini Vision AI Key</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold uppercase ${
                      hasCloudKey
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {hasCloudKey ? 'Cloud AI Active' : 'Offline Fallback Only'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Required for real AI crop &amp; disease recognition. Without a valid key, scans use basic on-device color heuristics.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowAdvancedKey(!showAdvancedKey)}
              className="flex items-center gap-1 text-xs font-bold text-agri-700 hover:text-agri-800 px-3 py-1.5 rounded-xl bg-agri-50 border border-agri-200 shrink-0"
            >
              <span>{showAdvancedKey ? 'Hide' : 'Configure'}</span>
              {showAdvancedKey ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showAdvancedKey && (
            <div className="pt-2 space-y-2.5 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste your Google AI Studio Gemini API key..."
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 focus:border-agri-600 focus:outline-none text-xs font-mono"
                />
                <button
                  onClick={handleSaveAndTestKey}
                  disabled={isTestingKey}
                  className="px-4 py-2.5 rounded-xl bg-agri-700 hover:bg-agri-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isTestingKey ? 'Verifying...' : 'Verify & Save'}</span>
                </button>
              </div>
              {keyStatusMsg && (
                <p
                  className={`text-xs font-semibold ${
                    keyStatusMsg.ok ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {keyStatusMsg.text}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Data Management & Deletion */}
        <div className="bg-white p-5 rounded-2xl border border-rose-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-rose-700">
            <Trash2 className="w-5 h-5 shrink-0" />
            <h3 className="text-sm font-black">{t.settings.clearData}</h3>
          </div>
          <p className="text-xs text-slate-600">
            Deletes all stored scans, cached map tiles, and offline sync queue from this browser.
          </p>

          <button
            onClick={handleClearAllData}
            className="min-h-[46px] w-full bg-rose-50 hover:bg-rose-100 text-rose-800 font-extrabold text-xs rounded-xl border border-rose-300 active:scale-95 transition-all"
          >
            {t.settings.clearData}
          </button>
        </div>
      </div>
    </div>
  );
};
