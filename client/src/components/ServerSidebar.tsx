import React from 'react';
import { useLocation, Link } from 'wouter';
import { useTheme } from 'next-themes';
import { useLanguageContext } from '@/lib/LanguageContext';
import { 
  MessageSquare, 
  Building2, 
  Settings, 
  Moon, 
  Sun, 
  Globe, 
  LogOut,
  BarChart
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/use-auth';

interface SidebarButtonProps {
  icon: React.ReactNode;
  isActive?: boolean;
  onClick?: () => void;
  tooltipText: string;
}

const SidebarButton: React.FC<SidebarButtonProps> = ({ 
  icon, 
  isActive = false, 
  onClick, 
  tooltipText 
}) => {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClick}
            className={`
              w-12 h-12 rounded-full flex items-center justify-center mb-2
              transition-all duration-200 hover:rounded-2xl
              ${isActive 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
              }
            `}
          >
            {icon}
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">
          <p>{tooltipText}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export function ServerSidebar() {
  const [location, navigate] = useLocation();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguageContext();
  const { logoutMutation } = useAuth();

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    setLanguage(language === 'pt-BR' ? 'en-US' : 'pt-BR');
  };

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate('/auth');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  return (
    <div className="w-16 bg-card border-r h-full flex flex-col items-center pt-4 pb-4">
      {/* Logo no topo */}
      <div className="mb-6">
        <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            width="24" 
            height="24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="w-8 h-8"
          >
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        </div>
      </div>

      {/* Divisor */}
      <div className="w-8 h-[1px] bg-border mb-4"></div>

      {/* Links de navegação */}
      <div className="flex flex-col items-center space-y-2">
        <SidebarButton 
          icon={<MessageSquare className="w-5 h-5" />}
          isActive={location === '/'}
          onClick={() => navigate('/')}
          tooltipText={t('chat')}
        />
        
        <SidebarButton 
          icon={<Building2 className="w-5 h-5" />}
          isActive={location === '/departamentos'}
          onClick={() => navigate('/departamentos')}
          tooltipText={t('departments')}
        />
        
        <SidebarButton 
          icon={<BarChart className="w-5 h-5" />}
          isActive={location === '/estatisticas'}
          onClick={() => navigate('/estatisticas')}
          tooltipText={t('statistics')}
        />
      </div>

      {/* Divisor */}
      <div className="w-8 h-[1px] bg-border my-4"></div>

      {/* Configurações */}
      <div className="flex flex-col items-center space-y-2">
        <SidebarButton 
          icon={<Settings className="w-5 h-5" />}
          isActive={location === '/configuracoes'}
          onClick={() => navigate('/configuracoes')}
          tooltipText={t('settings')}
        />
        
        {/* Botão de tema */}
        <SidebarButton 
          icon={theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          onClick={toggleTheme}
          tooltipText={theme === 'dark' ? t('lightTheme') : t('darkTheme')}
        />
        
        {/* Botão de idioma */}
        <SidebarButton 
          icon={<Globe className="w-5 h-5" />}
          onClick={toggleLanguage}
          tooltipText={language === 'pt-BR' ? 'English' : 'Português'}
        />
      </div>

      {/* Espaçador flexível */}
      <div className="flex-grow"></div>

      {/* Botão de logout */}
      <SidebarButton 
        icon={<LogOut className="w-5 h-5" />}
        onClick={handleLogout}
        tooltipText={t('logout')}
      />
    </div>
  );
}