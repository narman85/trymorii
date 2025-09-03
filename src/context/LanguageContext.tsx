import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, Language, TranslationKey } from '@/i18n/translations';

interface LanguageContextType {
  currentLanguage: Language;
  setCurrentLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem('language');
    console.log('🔍 LanguageProvider init - stored language:', stored);
    return (stored as Language) || 'EN';
  });

  const handleLanguageChange = (language: Language) => {
    console.log('🔄 Language changing from', currentLanguage, 'to', language);
    setCurrentLanguage(language);
  };

  useEffect(() => {
    console.log('💾 Saving language to localStorage:', currentLanguage);
    localStorage.setItem('language', currentLanguage);
  }, [currentLanguage]);

  const t = (key: TranslationKey): string => {
    return translations[currentLanguage][key] || translations.EN[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ currentLanguage, setCurrentLanguage: handleLanguageChange, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};