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
  KeyRound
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
import SettingsDialogReact19 from '@/components/SettingsDialogReact19';
import ChangePasswordDialogReact19 from '@/components/ChangePasswordDialogReact19';
import EditProfileDialogReact19 from '@/components/EditProfileDialogReact19';
import FeedbackDialogReact19 from '@/components/FeedbackDialogReact19';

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
  const [userStatus, setUserStatus] = useState<number>(1); // 1 = Online, 2 = Ocupado
  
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
        title: "Status atualizado",
        description: status === 1 ? "Você está Online" : "Você está Ocupado",
      });
    } catch (error: any) {
      console.error("Erro ao atualizar status:", error);
      toast({
        title: "Erro ao atualizar status",
        description: error.message || "Ocorreu um erro ao tentar atualizar seu status.",
        variant: "destructive"
      });
    }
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
      />
      <FeedbackDialogReact19
        open={showFeedbackDialog}
        onOpenChange={setShowFeedbackDialog}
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

      {/* User Profile Popover - Posicionado no bottom - Agora com configurações integradas */}
      <div>
        <Popover open={userPopoverOpen} onOpenChange={setUserPopoverOpen}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <div className="relative group">
                    {/* Botão do perfil com avatar */}
                    <div className="relative w-12 h-12 rounded-full transition-all duration-200 group-hover:rounded-2xl overflow-hidden">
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
                    
                    {/* Menu completo ao passar o mouse - Visível apenas no hover */}
                    <div className="absolute left-[55px] top-0 bg-background rounded-md shadow-md border border-border opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-56 z-50 overflow-hidden">
                      {/* Header com avatar e nome */}
                      <div className="p-3 bg-primary/10 flex items-center space-x-3">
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
                          <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ${getStatusColor()} border-2 border-white`}></div>
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-medium text-sm truncate">{currentUser.fullName || currentUser.username}</h3>
                          <div className="flex items-center">
                            <p className="text-xs text-muted-foreground truncate flex items-center">
                              <span className={`inline-block w-2 h-2 rounded-full ${getStatusColor()} mr-1`}></span>
                              {getStatusText()}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Status options */}
                      <div 
                        className={`px-3 py-2 flex items-center gap-2 hover:bg-muted cursor-pointer ${userStatus === 1 ? 'bg-orange-100' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateStatus(1);
                        }}
                      >
                        <div className="w-3 h-3 rounded-full bg-green-500" />
                        <span className="text-sm">{t('online')}</span>
                      </div>
                      <div 
                        className={`px-3 py-2 flex items-center gap-2 hover:bg-muted cursor-pointer ${userStatus === 2 ? 'bg-orange-100' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdateStatus(2);
                        }}
                      >
                        <div className="w-3 h-3 rounded-full bg-red-500" />
                        <span className="text-sm">{t('busy')}</span>
                      </div>
                      
                      <div className="border-t border-border"></div>
                      
                      {/* Menu options */}
                      <div 
                        className="px-3 py-2 flex items-center gap-2 hover:bg-muted cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowFeedbackDialog(true);
                        }}
                      >
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{t('feedback') || 'Feedback'}</span>
                      </div>
                      
                      <div 
                        className="px-3 py-2 flex items-center gap-2 hover:bg-muted cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowEditProfileDialog(true);
                        }}
                      >
                        <Edit className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{t('editProfile') || 'Editar Perfil'}</span>
                      </div>
                      
                      <div 
                        className="px-3 py-2 flex items-center gap-2 hover:bg-muted cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowChangePasswordDialog(true);
                        }}
                      >
                        <KeyRound className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{t('changePassword') || 'Alterar Senha'}</span>
                      </div>
                      
                      <div 
                        className="px-3 py-2 flex items-center gap-2 hover:bg-muted cursor-pointer text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLogout();
                        }}
                      >
                        <LogOut className="h-4 w-4" />
                        <span className="text-sm">{t('logout')}</span>
                      </div>
                      
                      {/* ID do usuário */}
                      {currentUser?.id && (
                        <>
                          <div className="border-t border-border"></div>
                          <div className="p-2 text-xs text-muted-foreground">
                            <div>Id: <span className="font-medium">{currentUser.id}</span></div>
                          </div>
                        </>
                      )}
                      
                      {/* Versão */}
                      <div className="p-2 flex justify-end">
                        <div className="px-2 py-1 text-xs text-gray-500 font-medium bg-gray-100 rounded-md">
                          v1.0
                        </div>
                      </div>
                    </div>
                  </div>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p></p>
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