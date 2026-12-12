// System & environment configurations
export const APP_CONFIG = {
  // Built-in Gemini API key (can be overridden via VITE_GEMINI_API_KEY in .env)
  defaultGeminiApiKey: ((import.meta as any).env?.VITE_GEMINI_API_KEY as string) || '',
  defaultModel: 'gemini-2.5-flash',
  defaultConfidenceThreshold: 0.60,
  defaultLanguage: 'en' as const
};
