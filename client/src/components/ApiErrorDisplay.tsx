import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useLanguageContext } from '@/lib/LanguageContext';

interface ApiErrorDisplayProps {
  onRetry?: () => void;
}

const ApiErrorDisplay: React.FC<ApiErrorDisplayProps> = ({ onRetry }) => {
  const { t } = useLanguageContext();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-4">
      <div className="bg-muted/30 rounded-full p-4 mb-4">
        <WifiOff className="h-12 w-12 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-medium mb-3 text-destructive">
        {t('apiOffline.title') || 'Serviço temporariamente indisponível'}
      </h3>
      <p className="text-muted-foreground max-w-md mb-6">
        {t('apiOffline.description') || 'Não foi possível conectar ao serviço de mensagens. Verifique sua conexão com a internet ou tente novamente mais tarde.'}
      </p>
      
      {/* Imagem ilustrativa */}
      <div className="w-full max-w-sm mx-auto mb-8">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 500 250" 
          className="w-full h-auto opacity-80"
        >
          <rect x="50" y="50" width="400" height="150" rx="15" fill="#f1f5f9" />
          <rect x="80" y="80" width="340" height="20" rx="5" fill="#e2e8f0" />
          <rect x="80" y="115" width="280" height="20" rx="5" fill="#e2e8f0" />
          <rect x="80" y="150" width="200" height="20" rx="5" fill="#e2e8f0" />
          <path d="M20,120 L480,120" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5,5" />
          <circle cx="250" cy="180" r="30" fill="#fecaca" opacity="0.7" />
          <path d="M235,180 L265,180 M250,165 L250,195" stroke="#ef4444" strokeWidth="3" />
        </svg>
      </div>
      
      <Button 
        variant="outline" 
        onClick={handleRetry}
        className="bg-primary/10 hover:bg-primary/20 border-primary/20"
      >
        <RefreshCw className="h-4 w-4 mr-2" />
        {t('apiOffline.retry') || 'Tentar novamente'}
      </Button>
    </div>
  );
};

export default ApiErrorDisplay;