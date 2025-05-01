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
          {/* Logo SVG embutido diretamente */}
          <svg width="36" height="36" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-9 w-9 mr-2">
            {/* Raio estilizado */}
            <path d="M15 8C15 8 9 14 9 20C9 26 15 38 15 38L30 18L18 20L27 4C27 4 21 8 15 8Z" fill="#FFB627" stroke="#FFB627" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M11 20C11 16 15 10 15 10C15 10 19 12 21 20C23 28 15 36 15 36C15 36 11 24 11 20Z" fill="#FFCB5B" stroke="#FFCB5B" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            
            {/* Letra B estilizada */}
            <path d="M35 12H41C42.1046 12 43 12.8954 43 14V20C43 21.1046 42.1046 22 41 22H37C35.8954 22 35 22.8954 35 24V34C35 35.1046 35.8954 36 37 36H41C42.1046 36 43 35.1046 43 34V28C43 26.8954 42.1046 26 41 26H37" fill="none" stroke="#000039" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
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