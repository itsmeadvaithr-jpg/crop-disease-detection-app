import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, LanguageCode } from './translations';
import { db } from '../services/db';

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  t: typeof translations['en'];
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLangState] = useState<LanguageCode>('en');

  useEffect(() => {
    // Load persisted language from settings
    db.settings.get('default').then(settings => {
      if (settings?.language) {
        setLangState(settings.language);
      }
    });
  }, []);

  const setLanguage = async (newLang: LanguageCode) => {
    setLangState(newLang);
    const existing = await db.settings.get('default');
    if (existing) {
      await db.settings.update('default', { language: newLang });
    }
  };

  const currentTranslations = translations[language] || translations.en;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: currentTranslations }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
