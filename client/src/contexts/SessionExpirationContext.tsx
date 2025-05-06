import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { log } from '@/lib/utils';
import { LogLevel } from '@/lib/websocket';

interface SessionExpirationContextType {
    sessionExpired: boolean;
    resetSession: () => void;
    setSessionExpired: (expired: boolean) => void;
    setIsVoluntaryLogout: (isVoluntary: boolean) => void;
    startLogout: () => void;
}

const SessionExpirationContext = createContext<SessionExpirationContextType | undefined>(undefined);

export const useSessionExpiration = () => {
    const context = useContext(SessionExpirationContext);
    if (!context) {
        throw new Error('useSessionExpiration must be used within a SessionExpirationProvider');
    }
    return context;
};

export const SessionExpirationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [sessionExpired, setSessionExpired] = useState(false);
    const [isVoluntaryLogout, setIsVoluntaryLogout] = useState(false);
    const [isHandlingSessionExpiration, setIsHandlingSessionExpiration] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { logout, user } = useAuth();

    // Resetar o estado quando o usuário faz login
    useEffect(() => {
        if (user) {
            log(LogLevel.INFO, 'Usuário logado, resetando estado de sessão');
            resetSession();
        }
    }, [user]);

    const resetSession = () => {
        log(LogLevel.INFO, 'Resetando estado da sessão');
        setSessionExpired(false);
        setIsVoluntaryLogout(false);
        setIsHandlingSessionExpiration(false);
        setIsLoggingOut(false);
    };

    // Função para iniciar o processo de logout
    const startLogout = () => {
        log(LogLevel.INFO, 'Iniciando processo de logout');
        setIsLoggingOut(true);
        setIsVoluntaryLogout(true);
        setSessionExpired(true);
    };

    useEffect(() => {
        // Ignorar tratamento de sessão expirada se estiver em processo de logout
        if (isLoggingOut) {
            log(LogLevel.INFO, 'Ignorando tratamento de sessão expirada durante logout');
            return;
        }

        // Evitar múltiplos tratamentos de sessão expirada
        if (sessionExpired && !isHandlingSessionExpiration) {
            setIsHandlingSessionExpiration(true);
            
            log(LogLevel.INFO, `Sessão expirada - Logout ${isVoluntaryLogout ? 'voluntário' : 'automático'}`);
            
            // Limpar dados da sessão mantendo preferências
            const language = localStorage.getItem('preferred-language');
            const theme = localStorage.getItem('theme');
            localStorage.clear();
            sessionStorage.clear();
            if (language) localStorage.setItem('preferred-language', language);
            if (theme) localStorage.setItem('theme', theme);

            // Fazer logout
            logout();

            if (isVoluntaryLogout) {
                // Logout voluntário - apenas redireciona
                log(LogLevel.INFO, 'Redirecionando para login após logout voluntário');
                navigate('/auth');
            } else {
                // Sessão expirada - mostra mensagem e redireciona
                log(LogLevel.WARN, 'Sessão expirada por inatividade');
                toast({
                    title: t('sessionExpired') || 'Sessão expirada',
                    description: t('sessionExpiredDesc') || 'Sua sessão expirou por inatividade. Por favor, faça login novamente.',
                    variant: "destructive"
                });
                navigate('/auth');
            }
        }
    }, [sessionExpired, isVoluntaryLogout, navigate, t, logout, isHandlingSessionExpiration, isLoggingOut]);

    return (
        <SessionExpirationContext.Provider value={{ 
            sessionExpired, 
            resetSession, 
            setSessionExpired,
            setIsVoluntaryLogout,
            startLogout 
        }}>
            {children}
        </SessionExpirationContext.Provider>
    );
}; 