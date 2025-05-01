import React from 'react';
import { Sun, Moon, Globe } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Language } from '@/components/AppSettings';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CampaignSelector } from '@/components/CampaignSelector';

interface HeaderProps {
  hideCampaignSelector?: boolean;
  showSettings?: boolean;
}

export function Header({ hideCampaignSelector = false, showSettings = true }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguageContext();

  return (
    <header className="bg-background border-b dark:border-gray-800 flex items-center justify-between p-3 h-14">
      <div className="flex items-center">
        <div className="flex items-center">
          <img src="/logo.svg" alt="Boltdesk" className="h-7 mr-2" />
          <span className="text-xl font-bold">Boltdesk</span>
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        {!hideCampaignSelector && <CampaignSelector />}
        
        {/* Seletor de idioma */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <Globe className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setLanguage('pt-BR')} className={language === 'pt-BR' ? 'bg-gray-100 dark:bg-gray-800' : ''}>
              🇧🇷 Português
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLanguage('en-US')} className={language === 'en-US' ? 'bg-gray-100 dark:bg-gray-800' : ''}>
              🇺🇸 English
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setLanguage('es-ES')} className={language === 'es-ES' ? 'bg-gray-100 dark:bg-gray-800' : ''}>
              🇪🇸 Español
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Botão para alternar tema */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>
      </div>
    </header>
  );
}