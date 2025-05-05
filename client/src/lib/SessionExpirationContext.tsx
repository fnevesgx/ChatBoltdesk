import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'wouter';

// Interface de contexto
interface SessionExpirationContextType {
  sessionExpired: boolean;
  setSessionExpired: (expired: boolean) => void;
  handleSessionExpired: () => void;
  handleLogout: () => void; // Nova função para lidar com logout voluntário
  resetSessionExpired: () => void;
}

// Criando o contexto com valores padrão
const SessionExpirationContext = createContext<SessionExpirationContextType>({
  sessionExpired: false,
  setSessionExpired: () => {},
  handleSessionExpired: () => {},
  handleLogout: () => {}, // Implementação vazia para o valor padrão
  resetSessionExpired: () => {},
});

// Hook para usar o contexto em componentes
export const useSessionExpiration = () => useContext(SessionExpirationContext);

// Provider que será usado para envolver a aplicação
export const SessionExpirationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionExpired, setSessionExpired] = useState(false);
  const [, setLocation] = useLocation();

  // Função para lidar com a expiração de sessão
  const handleSessionExpired = () => {
    console.log('Sessão RuBOT expirada! Redirecionando para a página de sessão expirada...');
    setSessionExpired(true);
    // Redirecionar para a página de sessão expirada
    setLocation('/session-expired');
  };
  
  // Função para lidar com logout voluntário
  const handleLogout = () => {
    console.log('Logout voluntário realizado. Redirecionando para a página de login...');
    setSessionExpired(false);
    // Redirecionar diretamente para a página de login
    setLocation('/auth');
  };

  // Função para resetar o estado de sessão expirada
  const resetSessionExpired = () => {
    setSessionExpired(false);
  };

  // Valor do contexto
  const contextValue: SessionExpirationContextType = {
    sessionExpired,
    setSessionExpired,
    handleSessionExpired,
    handleLogout,
    resetSessionExpired,
  };

  return (
    <SessionExpirationContext.Provider value={contextValue}>
      {children}
    </SessionExpirationContext.Provider>
  );
};