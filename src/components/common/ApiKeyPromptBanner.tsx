import React, { useState } from 'react';
import { Key, Sparkles, AlertTriangle, X } from 'lucide-react';
import { GeminiService } from '../../services/gemini';
import { db, initializeSettings } from '../../services/db';

interface ApiKeyPromptBannerProps {
  title?: string;
  message?: string;
  onKeySaved?: (newKey: string) => void;
  onDismiss?: () => void;
}

export const ApiKeyPromptBanner: React.FC<ApiKeyPromptBannerProps> = ({
  title = 'Gemini API Quota Limit Reached (429)',
  message = 'Your current Gemini API key has exceeded its daily or rate limit. Enter a new Google AI Studio API key to continue using Cloud AI.',
  onKeySaved,
  onDismiss
}) => {
  const [newKey, setNewKey] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleVerifyAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newKey.trim();
    if (!trimmed) return;

    setIsVerifying(true);
    setErrorMsg(null);
    try {
      const result = await GeminiService.testApiKey(trimmed);
      if (!result.valid) {
        setErrorMsg(result.error || 'The entered API key is invalid or also rate-limited.');
        return;
      }

      const existing = await db.settings.get('default');
      if (!existing) {
        await initializeSettings();
      }
      await db.settings.update('default', { geminiApiKeyEncrypted: trimmed });
      setNewKey('');
      if (onKeySaved) {
        onKeySaved(trimmed);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to verify API key.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 space-y-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs sm:text-sm font-black text-amber-950">{title}</h4>
            <p className="text-xs text-amber-900 mt-0.5">{message}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="p-1 rounded-lg text-amber-700 hover:bg-amber-100"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleVerifyAndSave} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Key className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
          <input
            type="password"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="Paste new Google AI Studio API key (AIza...)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-amber-300 bg-white focus:border-agri-600 focus:outline-none text-xs font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={isVerifying || !newKey.trim()}
          className="px-4 py-2 rounded-xl bg-agri-700 hover:bg-agri-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isVerifying ? 'Verifying...' : 'Save & Retry'}</span>
        </button>
      </form>

      {errorMsg && <p className="text-xs font-semibold text-rose-700">{errorMsg}</p>}
    </div>
  );
};
