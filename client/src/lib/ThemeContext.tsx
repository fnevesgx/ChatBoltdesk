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

  // Sincronizar com o servidor apenas quando o componente for montado
  useEffect(() => {
    setIsMounted(true);
    setCurrentTheme(theme || 'light');
  }, [theme]);

  // Função para alterar o tema e salvar no servidor
  const handleSetTheme = async (newTheme: string) => {
    setNextTheme(newTheme);
    setCurrentTheme(newTheme);
    
    // Salvar preferência do usuário no servidor (assumindo que userId é 1 para o exemplo)
    const userId = 1; // No mundo real isto viria de um contexto de autenticação
    try {
      const response = await fetch(`/api/users/${userId}/theme`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ theme: newTheme }),
      });
      
      if (!response.ok) {
        console.error('Não foi possível salvar a preferência de tema');
      }
    } catch (error) {
      console.error('Erro ao salvar tema:', error);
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