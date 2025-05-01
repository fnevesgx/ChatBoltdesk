import React from 'react';
import { Sun, Moon, Globe, ChevronDown } from 'lucide-react';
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
// Importar o logo como uma imagem
import BoltdeskLogo from '@/assets/boltdesk-logo.svg';

interface HeaderProps {
  hideCampaignSelector?: boolean;
  showSettings?: boolean;
}

export function Header({ hideCampaignSelector = false, showSettings = true }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguageContext();

  // Lista de idiomas disponíveis
  const languages = [
    { code: 'pt-BR', label: 'Português' },
    { code: 'en-US', label: 'English' },
    { code: 'es-ES', label: 'Español' }
  ];
  
  // Obter o nome do idioma atual
  const currentLanguageName = languages.find(lang => lang.code === language)?.label || 'Português';

  return (
    <header className="bg-background border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 h-14">
      {/* Logo e nome da aplicação */}
      <div className="flex items-center">
        <div className="flex items-center">
          <img src={BoltdeskLogo} alt="Boltdesk" className="h-8 mr-2" />
          <span className="text-xl font-bold text-primary">Boltdesk</span>
        </div>
      </div>
      
      {/* Seletores e controles */}
      <div className="flex items-center space-x-3">
        {/* Seletor de campanha - sempre visível em todas as telas */}
        <CampaignSelector />
        
        {/* Seletor de tema com toggle switch estilo iOS */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-full p-1">
          <button 
            className={`p-1 rounded-full ${theme === 'light' ? 'bg-white text-amber-500 shadow-sm' : 'text-gray-400'}`}
            onClick={() => setTheme('light')}
            aria-label="Tema claro"
          >
            <Sun className="h-4 w-4" />
          </button>
          <button 
            className={`p-1 rounded-full ${theme === 'dark' ? 'bg-gray-700 text-blue-400 shadow-sm' : 'text-gray-400'}`}
            onClick={() => setTheme('dark')}
            aria-label="Tema escuro"
          >
            <Moon className="h-4 w-4" />
          </button>
        </div>
        
        {/* Seletor de idioma com texto e dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="flex items-center gap-1">
              <span>{currentLanguageName}</span>
              <ChevronDown className="h-4 w-4" />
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
      </div>
    </header>
  );
}