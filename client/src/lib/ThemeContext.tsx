import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTheme } from "next-themes";

type ThemeContextType = {
  theme: string;
  setTheme: (theme: string) => void;
  isMounted: boolean;
};

// Criando o contexto com valores padrão
const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  setTheme: () => {},
  isMounted: false,
});

export const ThemeContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMounted, setIsMounted] = useState(false);
  const { theme, setTheme: setNextTheme } = useTheme();
  const [currentTheme, setCurrentTheme] = useState('light');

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

  // Sincronizar com o servidor e detectar preferência do navegador quando o componente for montado
  useEffect(() => {
    setIsMounted(true);
    
    // Verificar se há um tema armazenado em cookie ou usar a preferência do navegador
    const storedTheme = getCookie('theme');
    
    if (storedTheme) {
      // Usar tema armazenado
      setNextTheme(storedTheme);
      setCurrentTheme(storedTheme);
    } else {
      // Detectar preferência do navegador
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setNextTheme('dark');
        setCurrentTheme('dark');
      } else {
        setNextTheme('light');
        setCurrentTheme('light');
      }
    }
    
    // Configurar listener para mudanças na preferência do sistema
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (!getCookie('theme')) { // Só muda automaticamente se o usuário não definiu manualmente
        const newTheme = e.matches ? 'dark' : 'light';
        setNextTheme(newTheme);
        setCurrentTheme(newTheme);
      }
    };
    
    // Adicionar listener com verificação de compatibilidade
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
    }
    
    return () => {
      // Remover listener ao desmontar
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleChange);
      }
    };
  }, [theme, setNextTheme]);

  // Função para alterar o tema e salvar localmente e no servidor
  const handleSetTheme = async (newTheme: string) => {
    setNextTheme(newTheme);
    setCurrentTheme(newTheme);
    
    // Salvar a preferência em cookies
    setCookie('theme', newTheme);
    
    // Salvar preferência do usuário no servidor (se estiver autenticado)
    // Nota: isso é opcional e pode ser implementado quando o usuário estiver autenticado
    try {
      // Verifica se o usuário está autenticado antes de tentar salvar no servidor
      const userResponse = await fetch('/api/user');
      if (userResponse.ok) {
        const user = await userResponse.json();
        const userId = user.id;
        
        const response = await fetch(`/api/users/${userId}/theme`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ theme: newTheme }),
        });
        
        if (!response.ok) {
          console.error('Não foi possível salvar a preferência de tema no servidor');
        }
      }
    } catch (error) {
      console.error('Erro ao salvar tema:', error);
      // Falha silenciosa - o tema ainda funciona localmente
    }
  };

  const contextValue = {
    theme: currentTheme || 'light',
    setTheme: handleSetTheme,
    isMounted,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useThemeContext = () => useContext(ThemeContext);