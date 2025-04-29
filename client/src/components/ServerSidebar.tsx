import React, { useState } from 'react';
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
  BarChart,
  UserCircle,
  ChevronRight,
  PanelRight,
  Check
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { User } from '@shared/schema';
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from '@/hooks/use-auth';

interface ServerSidebarProps {
  currentUser: User;
}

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

export function ServerSidebar({ currentUser }: ServerSidebarProps) {
  const [location, navigate] = useLocation();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguageContext();
  const { logoutMutation } = useAuth();
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);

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

  // Status do usuário (cores e texto)
  const getStatusColor = () => {
    if (!currentUser.status) return 'bg-gray-400';
    
    switch (currentUser.status.toLowerCase()) {
      case 'available':
      case 'disponível':
      case 'online':
        return 'bg-green-500';
      case 'away':
      case 'ausente':
        return 'bg-yellow-500';
      case 'busy':
      case 'ocupado':
        return 'bg-red-500';
      case 'offline':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  const getStatusText = () => {
    if (!currentUser.status) return t('offline');
    
    switch (currentUser.status.toLowerCase()) {
      case 'available':
      case 'disponível':
      case 'online':
        return t('available');
      case 'away':
      case 'ausente':
        return t('away');
      case 'busy':
      case 'ocupado':
        return t('busy');
      case 'offline':
        return t('offline');
      default:
        return currentUser.status;
    }
  };

  return (
    <div className="w-16 bg-card border-r h-full flex flex-col items-center pt-4 pb-4 relative">
      {/* Menu de Configurações Dropdown (canto superior direito) */}
      <div className="absolute top-4 right-2">
        <DropdownMenu>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <button className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground">
                    <Settings className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{t('preferences')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <DropdownMenuContent side="right" align="end" className="min-w-[180px]">
            <DropdownMenuLabel>{t('preferences')}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            {/* Opções de Tema */}
            <DropdownMenuItem onClick={() => setTheme('light')} className="flex items-center justify-between">
              <div className="flex items-center">
                <Sun className="w-4 h-4 mr-2" />
                <span>{t('lightTheme')}</span>
              </div>
              {theme === 'light' && <Check className="w-4 h-4" />}
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={() => setTheme('dark')} className="flex items-center justify-between">
              <div className="flex items-center">
                <Moon className="w-4 h-4 mr-2" />
                <span>{t('darkTheme')}</span>
              </div>
              {theme === 'dark' && <Check className="w-4 h-4" />}
            </DropdownMenuItem>
            
            <DropdownMenuSeparator />
            
            {/* Opções de Idioma */}
            <DropdownMenuItem onClick={() => setLanguage('pt-BR')} className="flex items-center justify-between">
              <div className="flex items-center">
                <Globe className="w-4 h-4 mr-2" />
                <span>Português</span>
              </div>
              {language === 'pt-BR' && <Check className="w-4 h-4" />}
            </DropdownMenuItem>
            
            <DropdownMenuItem onClick={() => setLanguage('en-US')} className="flex items-center justify-between">
              <div className="flex items-center">
                <Globe className="w-4 h-4 mr-2" />
                <span>English</span>
              </div>
              {language === 'en-US' && <Check className="w-4 h-4" />}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Logo no topo */}
      <div className="mb-2">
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

      {/* User Profile Popover */}
      <div className="mb-4">
        <Popover open={userPopoverOpen} onOpenChange={setUserPopoverOpen}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button className="relative w-12 h-12 rounded-full bg-muted hover:bg-muted/80 transition-all duration-200 hover:rounded-2xl overflow-hidden">
                    {currentUser.avatar ? (
                      <img 
                        src={currentUser.avatar} 
                        alt={currentUser.fullName || currentUser.username} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserCircle className="w-full h-full p-2 text-muted-foreground" />
                    )}
                    <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ${getStatusColor()} border-2 border-card`}></div>
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{t('profile')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <PopoverContent side="right" className="w-80 p-0 mr-1">
            <div className="flex flex-col">
              {/* Header com avatar e nome */}
              <div className="p-4 bg-primary/10 flex items-center space-x-3">
                <div className="relative w-14 h-14 rounded-full overflow-hidden bg-muted">
                  {currentUser.avatar ? (
                    <img 
                      src={currentUser.avatar} 
                      alt={currentUser.fullName || currentUser.username} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserCircle className="w-full h-full p-2 text-muted-foreground" />
                  )}
                  <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ${getStatusColor()} border-2 border-card`}></div>
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{currentUser.fullName || currentUser.username}</h3>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <span className={`inline-block w-2 h-2 rounded-full ${getStatusColor()} mr-2`}></span>
                    {getStatusText()}
                  </div>
                </div>
              </div>
              
              {/* Dados do usuário */}
              <div className="p-4 space-y-3">
                {currentUser.email && (
                  <div className="flex items-center text-sm">
                    <span className="text-muted-foreground w-24">{t('email')}:</span>
                    <span className="font-medium">{currentUser.email}</span>
                  </div>
                )}
                {currentUser.phone && (
                  <div className="flex items-center text-sm">
                    <span className="text-muted-foreground w-24">{t('phone')}:</span>
                    <span className="font-medium">{currentUser.phone}</span>
                  </div>
                )}
                {currentUser.company && (
                  <div className="flex items-center text-sm">
                    <span className="text-muted-foreground w-24">{t('company')}:</span>
                    <span className="font-medium">{currentUser.company}</span>
                  </div>
                )}
                {currentUser.location && (
                  <div className="flex items-center text-sm">
                    <span className="text-muted-foreground w-24">{t('location')}:</span>
                    <span className="font-medium">{currentUser.location}</span>
                  </div>
                )}
              </div>
              
              {/* Botões de ação */}
              <div className="p-3 border-t flex justify-between">
                <button 
                  onClick={handleLogout}
                  className="flex items-center justify-center space-x-1 text-sm text-destructive px-3 py-1 rounded-md hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('logout')}</span>
                </button>
                
                <button 
                  onClick={() => setUserPopoverOpen(false)}
                  className="px-3 py-1 text-sm text-muted-foreground hover:bg-muted rounded-md transition-colors"
                >
                  {t('close')}
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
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
      </div>

      {/* Espaçador flexível */}
      <div className="flex-grow"></div>
    </div>
  );
}