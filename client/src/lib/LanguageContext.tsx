import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language } from '../components/AppSettings';
import { useTranslation, TranslationKey } from './translations';

type LanguageContextType = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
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
  
  // Detecta o idioma do navegador e carrega o idioma salvo no localStorage quando o componente é montado
  useEffect(() => {
    // Primeiro tenta obter do localStorage
    const storedLanguage = localStorage.getItem('preferred-language') as Language | null;
    
    if (storedLanguage) {
      setLanguage(storedLanguage);
    } else {
      // Se não houver preferência salva, detecta o idioma do navegador
      const browserLanguage = navigator.language;
      
      // Mapeia o idioma do navegador para os idiomas suportados
      if (browserLanguage.startsWith('pt')) {
        setLanguage('pt-BR');
      } else if (browserLanguage.startsWith('es')) {
        setLanguage('es-ES');
      } else if (browserLanguage.startsWith('en')) {
        setLanguage('en-US');
      } else {
        // Padrão para inglês se o idioma não for suportado
        setLanguage('en-US');
        console.log('Idioma do navegador não suportado. Usando inglês como padrão:', browserLanguage);
      }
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