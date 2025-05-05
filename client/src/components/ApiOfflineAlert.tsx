import React from 'react';
import { AlertCircle, WifiOff, RefreshCw } from 'lucide-react';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Button } from '@/components/ui/button';

interface ApiOfflineAlertProps {
  onRetry?: () => void;
  mini?: boolean;
}

const ApiOfflineAlert: React.FC<ApiOfflineAlertProps> = ({ 
  onRetry, 
  mini = false 
}) => {
  const { t } = useLanguageContext();

  if (mini) {
    return (
      <div className="m-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <AlertCircle className="h-5 w-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-red-800 dark:text-red-300">{t('apiOffline.title')}</h4>
            <p className="text-xs text-red-700 dark:text-red-400 mt-1">{t('apiOffline.description')}</p>
            {onRetry && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onRetry} 
                className="mt-2 h-7 text-xs text-red-600 hover:text-red-700 dark:text-red-400 hover:dark:text-red-300 p-0"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                {t('apiOffline.retry')}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 max-w-md w-full text-center">
        <div className="mb-4 flex justify-center">
          <div className="rounded-full bg-red-100 dark:bg-red-900/30 p-3">
            <WifiOff className="h-8 w-8 text-red-500 dark:text-red-400" />
          </div>
        </div>
        
        <div className="mb-6 flex justify-center">
          <img 
            src="/assets/BoltContactDark.png" 
            alt="Boltdesk" 
            className="h-16 w-auto hidden dark:block" 
          />
          <img 
            src="/assets/BoltContactLight.png" 
            alt="Boltdesk" 
            className="h-16 w-auto block dark:hidden" 
          />
        </div>
        
        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
          {t('apiOffline.title')}
        </h2>
        
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          {t('apiOffline.description')}
        </p>
        
        {onRetry && (
          <Button 
            variant="default" 
            onClick={onRetry} 
            className="bg-primary hover:bg-primary/90 text-white"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            {t('apiOffline.retry')}
          </Button>
        )}
        
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
          {t('apiOffline.contact')}
        </p>
      </div>
    </div>
  );
};

export default ApiOfflineAlert;