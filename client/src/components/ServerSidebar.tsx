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
  Check,
  Users,
  Headphones,
  Megaphone,
  LayoutGrid,
  Send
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
import SettingsDialogReact19 from '@/components/SettingsDialogReact19';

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
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);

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
    <div className="w-16 min-w-16 bg-card border-r h-full flex flex-col items-center pt-4 pb-4 relative">
      {/* Diálogo de Configurações */}
      <SettingsDialogReact19
        open={showSettingsDialog}
        onOpenChange={setShowSettingsDialog}
        user={currentUser}
      />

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

      {/* Divisor */}
      <div className="w-8 h-[1px] bg-border mb-4"></div>

      {/* Links de navegação - Ordem: Chat, Campanhas, Contatos, Atendimentos, Disparo em massa, Indicadores */}
      <div className="flex flex-col items-center space-y-2">
        {/* Chat */}
        <SidebarButton 
          icon={<MessageSquare className="w-5 h-5" />}
          isActive={location === '/'}
          onClick={() => navigate('/')}
          tooltipText={t('chat')}
        />
        
        {/* Campanhas */}
        <SidebarButton 
          icon={<LayoutGrid className="w-5 h-5" />}
          isActive={location === '/campanhas'}
          onClick={() => navigate('/campanhas')}
          tooltipText="Campanhas"
        />
        
        {/* Contatos */}
        <SidebarButton 
          icon={<Users className="w-5 h-5" />}
          isActive={location === '/contatos'}
          onClick={() => navigate('/contatos')}
          tooltipText="Contatos"
        />
        
        {/* Atendimentos */}
        <SidebarButton 
          icon={<Headphones className="w-5 h-5" />}
          isActive={location === '/atendimento'}
          onClick={() => navigate('/atendimento')}
          tooltipText="Atendimentos"
        />
        
        {/* Disparo em massa - Novo ícone */}
        <SidebarButton 
          icon={<Megaphone className="w-5 h-5" />}
          isActive={location === '/disparos'}
          onClick={() => navigate('/disparos')}
          tooltipText="Disparo em massa"
        />
        
        {/* Indicadores */}
        <SidebarButton 
          icon={<BarChart className="w-5 h-5" />}
          isActive={location === '/indicadores'}
          onClick={() => navigate('/indicadores')}
          tooltipText="Indicadores"
        />
        
        {/* Departamentos */}
        <SidebarButton 
          icon={<Building2 className="w-5 h-5" />}
          isActive={location === '/departamentos'}
          onClick={() => navigate('/departamentos')}
          tooltipText={t('departments')}
        />
      </div>

      {/* Divisor */}
      <div className="w-8 h-[1px] bg-border my-4"></div>

      {/* Espaçador flexível */}
      <div className="flex-grow"></div>

      {/* Configurações - Agora logo acima do User Profile */}
      <div className="mb-2">
        <SidebarButton 
          icon={<Settings className="w-5 h-5" />}
          isActive={location === '/configuracoes'}
          onClick={() => navigate('/configuracoes')}
          tooltipText={t('settings')}
        />
      </div>

      {/* User Profile Popover - Posicionado no bottom */}
      <div>
        <Popover open={userPopoverOpen} onOpenChange={setUserPopoverOpen}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button className="relative w-12 h-12 rounded-full transition-all duration-200 hover:rounded-2xl overflow-hidden">
                    {currentUser.avatar ? (
                      <img 
                        src={currentUser.avatar} 
                        alt={currentUser.fullName || currentUser.username} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                        {(currentUser.fullName || currentUser.username).charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ${getStatusColor()} border-2 border-white`}></div>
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
                <div className="relative w-14 h-14 rounded-full overflow-hidden">
                  {currentUser.avatar ? (
                    <img 
                      src={currentUser.avatar} 
                      alt={currentUser.fullName || currentUser.username} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                      {(currentUser.fullName || currentUser.username).charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ${getStatusColor()} border-2 border-white`}></div>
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
    </div>
  );
}