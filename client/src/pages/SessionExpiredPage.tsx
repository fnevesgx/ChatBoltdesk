import React from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';
import { useSessionExpiration } from '@/lib/SessionExpirationContext';
import boltdeskLogo from '../assets/boltdesk-logo.svg';
import { useThemeContext } from '@/lib/ThemeContext';

export default function SessionExpiredPage() {
  const [, setLocation] = useLocation();
  const { resetSessionExpired } = useSessionExpiration();
  const { theme } = useThemeContext();

  const handleReturnToLogin = () => {
    // Resetar o estado de sessão expirada
    resetSessionExpired();
    // Redirecionar para a página de login
    setLocation('/auth');
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      <div className="max-w-md w-full bg-card rounded-lg shadow-lg p-8 text-center animate-fade-in">
        <div className="flex justify-center mb-6">
          <img 
            src={boltdeskLogo} 
            alt="Boltdesk Logo" 
            className="h-12 mx-auto" 
          />
        </div>
        
        <h1 className="text-2xl font-bold mb-4 text-primary">Sessão Expirada</h1>
        
        <div className="bg-amber-100 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-md p-4 mb-6">
          <p className="text-amber-800 dark:text-amber-300 text-sm">
            Sua sessão no sistema RuBOT expirou. Por favor, faça login novamente para continuar.
          </p>
        </div>
        
        <p className="text-muted-foreground mb-6">
          Por motivos de segurança, sua sessão foi encerrada após um período de inatividade ou expiração do token de acesso.
        </p>
        
        <Button 
          onClick={handleReturnToLogin}
          className="w-full"
        >
          <LogIn className="mr-2 h-4 w-4" />
          Voltar para o Login
        </Button>
      </div>
    </div>
  );
}