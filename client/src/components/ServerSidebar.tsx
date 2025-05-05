import React, { useState, useEffect } from 'react';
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
  Send,
  Edit,
  KeyRound,
  MessagesSquare,
  CheckSquare,
  Clock as ClockIcon,
  RefreshCw,
  ChevronDown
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
import { useToast } from '@/hooks/use-toast';
import { useBoltApi } from '@/hooks/useBoltApi';
import { useSessionExpiration } from '@/lib/SessionExpirationContext';
import SettingsDialogReact19 from '@/components/SettingsDialogReact19';
import ChangePasswordDialogReact19 from '@/components/ChangePasswordDialogReact19';
import EditProfileDialogReact19 from '@/components/EditProfileDialogReact19';
import FeedbackDialogReact19 from '@/components/FeedbackDialogReact19';
import LogoutConfirmationDialog from '@/components/LogoutConfirmationDialog';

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
  const { toast } = useToast();
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showEditProfileDialog, setShowEditProfileDialog] = useState(false);
  const [showChangePasswordDialog, setShowChangePasswordDialog] = useState(false);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const [userStatus, setUserStatus] = useState<number>(1); // 1 = Online, 2 = Ocupado
  const [menuVisible, setMenuVisible] = useState(false); // Estado para controlar a visibilidade do menu
  const [chatMenuVisible, setChatMenuVisible] = useState(false); // Estado para controlar a visibilidade do menu de chat
  
  // API Boltapi para atualizar status
  const { useUpdateUserStatus } = useBoltApi();
  const updateUserStatusMutation = useUpdateUserStatus();
  
  // Efeito para verificar e configurar o status inicial
  useEffect(() => {
    // Se o usuário tiver um status armazenado, usar este status
    if (currentUser?.clientSettings && typeof currentUser.clientSettings === 'object' && 'userChatStatus' in currentUser.clientSettings) {
      setUserStatus(currentUser.clientSettings.userChatStatus as number);
    } else {
      // Tenta recuperar do localStorage se existir
      const savedStatus = localStorage.getItem('boltdesk_user_status');
      if (savedStatus) {
        setUserStatus(parseInt(savedStatus));
      }
    }
  }, [currentUser]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    setLanguage(language === 'pt-BR' ? 'en-US' : 'pt-BR');
  };
  
  // Função para lidar com o clique em opções do menu e fechar o menu
  const handleMenuAction = (action: () => void | Promise<void>) => {
    return async (e: React.MouseEvent) => {
      e.stopPropagation();
      await action();
      setMenuVisible(false);
    };
  };

  // Função para atualizar o status do usuário
  const handleUpdateStatus = async (status: number) => {
    try {
      if (!currentUser.rubotAuth?.userGuid) {
        toast({
          title: "Erro",
          description: "Não foi possível atualizar o status. Usuário não autenticado.",
          variant: "destructive"
        });
        return;
      }
      
      setUserStatus(status);
      localStorage.setItem('boltdesk_user_status', status.toString());
      
      // Chamar a API para atualizar o status
      await updateUserStatusMutation.mutateAsync({
        userId: currentUser.rubotAuth.userGuid,
        status: status
      });
      
      // Atualizar as configurações do usuário (type-safe)
      if (!currentUser.clientSettings || typeof currentUser.clientSettings !== 'object') {
        currentUser.clientSettings = {};
      }
      
      // Criar uma cópia segura das configurações do usuário
      const updatedSettings = 
        (typeof currentUser.clientSettings === 'object' ? { ...currentUser.clientSettings as object } : {});
      
      // Atualizar o status nas configurações
      (updatedSettings as any).userChatStatus = status;
      
      // Atribuir de volta ao usuário
      currentUser.clientSettings = updatedSettings;
      
      // Feedback visual sobre o novo status
      toast({
        title: t('statusUpdated'),
        description: status === 1 ? t('youAreOnline') : t('youAreBusy'),
      });
    } catch (error: any) {
      console.error("Erro ao atualizar status:", error);
      toast({
        title: t('statusUpdateError'),
        description: error.message || t('statusUpdateErrorDesc'),
        variant: "destructive"
      });
    }
  };

  // Abre o diálogo de confirmação de logout
  const showLogoutPrompt = () => {
    setShowLogoutConfirmation(true);
    setMenuVisible(false); // Fecha o menu ao mostrar a confirmação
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
      {/* Diálogos */}
      <SettingsDialogReact19
        open={showSettingsDialog}
        onOpenChange={setShowSettingsDialog}
        user={currentUser}
      />
      <EditProfileDialogReact19 
        open={showEditProfileDialog}
        onOpenChange={setShowEditProfileDialog}
        user={currentUser}
      />
      <ChangePasswordDialogReact19
        open={showChangePasswordDialog}
        onOpenChange={setShowChangePasswordDialog}
        user={currentUser}
      />
      <FeedbackDialogReact19
        open={showFeedbackDialog}
        onOpenChange={setShowFeedbackDialog}
      />
      
      <LogoutConfirmationDialog
        open={showLogoutConfirmation}
        onOpenChange={setShowLogoutConfirmation}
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
        {/* Chat - Com menu de opções */}
        <div className="relative">
          <SidebarButton 
            icon={<MessageSquare className="w-5 h-5" />}
            isActive={location === '/' || location.startsWith('/?status=')}
            onClick={() => setChatMenuVisible(!chatMenuVisible)}
            tooltipText={t('chat')}
          />
          
          {/* Menu de opções do chat */}
          <div 
            className={`absolute left-[55px] top-0 bg-card dark:bg-card rounded-md shadow-md border border-border transition-opacity duration-200 w-64 z-50 overflow-hidden ${chatMenuVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onMouseEnter={() => setChatMenuVisible(true)}
            onMouseLeave={() => setChatMenuVisible(false)}
          >
            <div className="p-1">
              {/* Todas as conversas */}
              <div 
                className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer rounded-md"
                onClick={() => {
                  navigate('/?status=all');
                  setChatMenuVisible(false);
                }}
              >
                <MessageSquare className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm">{t('allConversations')}</span>
              </div>
              
              {/* Conversas em atendimento */}
              <div 
                className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer rounded-md"
                onClick={() => {
                  navigate('/?status=inProgress');
                  setChatMenuVisible(false);
                }}
              >
                <MessagesSquare className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm">{t('inProgress')}</span>
              </div>
              
              {/* Conversas encerradas */}
              <div 
                className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer rounded-md"
                onClick={() => {
                  navigate('/?status=closed');
                  setChatMenuVisible(false);
                }}
              >
                <CheckSquare className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm">{t('closed')}</span>
              </div>
              
              {/* Conversas em fila */}
              <div 
                className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer rounded-md"
                onClick={() => {
                  navigate('/?status=queue');
                  setChatMenuVisible(false);
                }}
              >
                <ClockIcon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                <span className="text-sm">{t('queue')}</span>
              </div>
            </div>
          </div>
        </div>
        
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
        
        {/* Configurações - novo botão */}
        <SidebarButton 
          icon={<Settings className="w-5 h-5" />}
          isActive={location === '/configuracoes'}
          onClick={() => navigate('/configuracoes')}
          tooltipText={t('settings')}
        />
      </div>

      {/* Divisor */}
      <div className="w-8 h-[1px] bg-border my-4"></div>

      {/* Espaçador flexível */}
      <div className="flex-grow"></div>

      {/* User Profile Popover - Posicionado no bottom - Agora com configurações integradas */}
      <div className="relative">
        {/* Botão do perfil com avatar - Sempre mantém-se redondo */}
        <div 
          className="relative w-12 h-12 rounded-full overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary"
          onMouseEnter={() => setMenuVisible(true)}
        >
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
          <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full ${userStatus === 1 ? 'bg-green-500' : 'bg-red-500'} border-2 border-white shadow-sm`}></div>
        </div>
        
        {/* Menu flutuante completo */}
        <div 
          className={`absolute left-[55px] bottom-0 bg-card dark:bg-card rounded-md shadow-md border border-border transition-opacity duration-200 w-64 z-50 overflow-hidden ${menuVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          onMouseEnter={() => setMenuVisible(true)}
          onMouseLeave={() => setMenuVisible(false)}
        >
          {/* Header com avatar e nome */}
          <div className="px-3 py-2 flex items-center gap-3 border-b">
            <div className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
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
              <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full ${userStatus === 1 ? 'bg-green-500' : 'bg-red-500'} border-2 border-white shadow-sm`}></div>
            </div>
            <div className="flex flex-col">
              <span className="text-base font-medium truncate">{currentUser.username}</span>
            </div>
          </div>
          
          {/* Status options */}
          <div 
            className={`px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer ${userStatus === 1 ? 'bg-orange-50 dark:bg-green-900/30' : ''}`}
            onClick={handleMenuAction(() => handleUpdateStatus(1))}
          >
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-sm">{t('online')}</span>
          </div>
          <div 
            className={`px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer ${userStatus === 2 ? 'bg-orange-50 dark:bg-red-900/30' : ''}`}
            onClick={handleMenuAction(() => handleUpdateStatus(2))}
          >
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span className="text-sm">{t('busy')}</span>
          </div>
          
          <div className="border-t border-gray-200"></div>
          
          {/* Menu options */}
          <div 
            className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
            onClick={handleMenuAction(() => setShowFeedbackDialog(true))}
          >
            <MessageSquare className="h-4 w-4 text-gray-600 dark:text-gray-400" />
            <span className="text-sm">{t('feedback')}</span>
          </div>
          
          <div 
            className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
            onClick={handleMenuAction(() => setShowEditProfileDialog(true))}
          >
            <Edit className="h-4 w-4 text-gray-600" />
            <span className="text-sm">{t('editProfile')}</span>
          </div>
          
          <div 
            className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
            onClick={handleMenuAction(() => setShowChangePasswordDialog(true))}
          >
            <KeyRound className="h-4 w-4 text-gray-600" />
            <span className="text-sm">{t('changePassword')}</span>
          </div>
          
          <div 
            className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
            onClick={handleMenuAction(() => setShowSettingsDialog(true))}
          >
            <Settings className="h-4 w-4 text-gray-600" />
            <span className="text-sm">{t('settings')}</span>
          </div>
          
          <div 
            className="px-3 py-2 flex items-center gap-2 hover:bg-gray-100 cursor-pointer text-red-500"
            onClick={handleMenuAction(showLogoutPrompt)}
          >
            <LogOut className="h-4 w-4" />
            <span className="text-sm">{t('logout')}</span>
          </div>
          
          {/* ID do usuário */}
          {currentUser?.id && (
            <>
              <div className="border-t border-gray-200"></div>
              <div className="px-3 py-2 text-sm text-gray-500">
                Id: {currentUser.id}
              </div>
            </>
          )}
          
          {/* Versão */}
          <div className="border-t border-gray-200"></div>
          <div className="px-3 py-2 flex justify-end">
            <div className="px-3 py-1 text-xs text-gray-500 font-medium bg-gray-100 rounded-full">
              v1.0
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}