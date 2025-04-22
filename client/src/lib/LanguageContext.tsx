import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language } from '../components/AppSettings';
import { useTranslation } from './translations';

type LanguageContextType = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: any) => string;
};

const defaultLanguage: Language = 'pt-BR';

const LanguageContext = createContext<LanguageContextType>({
  language: defaultLanguage,
  setLanguage: () => {},
  t: () => '',
});

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const { t } = useTranslation(language);
  
  // Carrega o idioma salvo no localStorage quando o componente é montado
  useEffect(() => {
    const storedLanguage = localStorage.getItem('preferred-language') as Language | null;
    if (storedLanguage) {
      setLanguage(storedLanguage);
    }
  }, []);
  
  // Atualiza o localStorage quando o idioma é alterado
  const handleSetLanguage = (newLanguage: Language) => {
    setLanguage(newLanguage);
    localStorage.setItem('preferred-language', newLanguage);
  };
  
  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguageContext() {
  return useContext(LanguageContext);
}