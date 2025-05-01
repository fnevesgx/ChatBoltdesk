import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useContext } from 'react';
import { LanguageContext } from '@/lib/LanguageContext';

const ApiOfflineMessage = () => {
  const { t } = useContext(LanguageContext);

  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] bg-background">
      <div className="max-w-md text-center p-6 rounded-lg border border-border bg-card shadow-sm">
        <div className="flex justify-center mb-4">
          <div className="h-24 w-24 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
            <AlertTriangle size={48} />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold mb-2">{t('apiOffline.title', 'Serviço Indisponível')}</h2>
        
        <p className="text-muted-foreground mb-4">
          {t('apiOffline.description', 'Não foi possível conectar ao serviço RuBOT. Verifique sua conexão de internet ou tente novamente mais tarde.')}
        </p>
        
        <div className="flex flex-col space-y-3">
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md transition-colors"
          >
            {t('apiOffline.retry', 'Tentar Novamente')}
          </button>
          
          <a 
            href="https://rubot.com.br/contato" 
            target="_blank" 
            rel="noopener noreferrer"
            className="px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/90 rounded-md transition-colors"
          >
            {t('apiOffline.contact', 'Contatar Suporte')}
          </a>
        </div>
      </div>
    </div>
  );
};

export default ApiOfflineMessage;