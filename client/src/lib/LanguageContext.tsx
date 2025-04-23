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
  
  // Função para obter o valor de um cookie pelo nome
  const getCookie = (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
    return null;
  };

  // Função para definir um cookie
  const setCookie = (name: string, value: string, days: number = 365) => {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = `; expires=${date.toUTCString()}`;
    document.cookie = `${name}=${value}${expires}; path=/; SameSite=Strict`;
  };

  // Detecta o idioma do navegador e carrega o idioma salvo nos cookies quando o componente é montado
  useEffect(() => {
    // Primeiro tenta obter do cookie
    const storedLanguage = getCookie('preferred-language') as Language | null;
    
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
  
  // Atualiza o cookie quando o idioma é alterado
  const handleSetLanguage = (newLanguage: Language) => {
    setLanguage(newLanguage);
    setCookie('preferred-language', newLanguage);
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