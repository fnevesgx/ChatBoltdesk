import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { User } from '@shared/schema';

// Definição da interface para clientSettings do usuário
interface UserClientSettings {
  userChatStatus?: number;
  [key: string]: any;
}
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useBoltApi } from '@/hooks/useBoltApi';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { User as UserIcon, Edit, KeyRound, LogOut, MessageSquare, Settings } from 'lucide-react';
import { webSocketService } from '@/lib/websocket';
import { VERSION } from '@/lib/version';

// Usando lazy loading para os componentes de diálogo para melhorar o gerenciamento de estado
const FeedbackDialog = lazy(() => import('@/components/FeedbackDialog'));
const EditProfileDialog = lazy(() => import('@/components/EditProfileDialog'));
const ChangePasswordDialog = lazy(() => import('@/components/ChangePasswordDialog'));
const SettingsDialog = lazy(() => import('@/components/SettingsDialog'));

interface UserProfileMenu2Props {
  user: User;
}

export function UserProfileMenu2({ user }: UserProfileMenu2Props) {
  const { logoutMutation } = useAuth();
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  const { language, t } = useLanguageContext();
  const [userStatus, setUserStatus] = useState<number>(1); // 1 = Online, 2 = Ocupado
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [showEditProfileDialog, setShowEditProfileDialog] = useState(false);
  const [showChangePasswordDialog, setShowChangePasswordDialog] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  
  // API Boltapi para atualizar status
  const { useUpdateUserStatus } = useBoltApi();
  const updateUserStatusMutation = useUpdateUserStatus();
  
  // Efeito para verificar e configurar o status inicial com base no status do usuário
  useEffect(() => {
    // Se o usuário tiver um status armazenado, usar este status
    if (user?.clientSettings && typeof user.clientSettings === 'object' && 'userChatStatus' in user.clientSettings) {
      setUserStatus(user.clientSettings.userChatStatus as number);
    } else {
      // Tenta recuperar do localStorage se existir
      const savedStatus = localStorage.getItem('boltdesk_user_status');
      if (savedStatus) {
        const statusNumber = parseInt(savedStatus, 10);
        if (!isNaN(statusNumber) && (statusNumber === 1 || statusNumber === 2)) {
          setUserStatus(statusNumber);
        }
      }
    }
  }, [user]);
  
  // Função para atualizar o status do usuário
  const handleUpdateStatus = async (status: number) => {
    try {
      if (!user.rubotAuth?.userGuid) {
        toast({
          title: "Erro",
          description: "Dados de autenticação incompletos",
          variant: "destructive",
        });
        return;
      }
      
      console.log("Atualizando status do usuário:", status);
      console.log("UserGuid:", user.rubotAuth.userGuid);
      
      // Atualizar o estado local
      setUserStatus(status);
      
      // Salvar a configuração localmente para persistência entre sessões antes da chamada ao servidor
      // Isso garante que mesmo que a API falhe, a UI mantenha a seleção do usuário
      localStorage.setItem('boltdesk_user_status', status.toString());
      
      // Chamar a API para atualizar o status
      await updateUserStatusMutation.mutateAsync({
        userId: user.rubotAuth.userGuid,
        status: status
      });
      
      // Atualizar as configurações do usuário (type-safe)
      if (!user.clientSettings || typeof user.clientSettings !== 'object') {
        user.clientSettings = {};
      }
      
      // Criar uma cópia segura das configurações do usuário
      const updatedSettings: UserClientSettings = 
        (typeof user.clientSettings === 'object' ? { ...user.clientSettings as object } : {}) as UserClientSettings;
      
      // Atualizar o status nas configurações
      updatedSettings.userChatStatus = status;
      
      // Atribuir de volta ao usuário
      user.clientSettings = updatedSettings;
      
      // Feedback visual sobre o novo status
      toast({
        title: "Status atualizado",
        description: status === 1 ? "Você está Online" : "Você está Ocupado",
      });
    } catch (error: any) {
      console.error("Erro ao atualizar status:", error);
      
      // Mostrar mensagem de erro mais específica se disponível
      const errorMessage = error?.message || "Não foi possível atualizar seu status no momento";
      
      toast({
        title: "Erro ao atualizar status",
        description: errorMessage,
        variant: "destructive",
      });
      
      // Restaurar o status anterior na interface
      const savedStatus = localStorage.getItem('boltdesk_user_status');
      if (savedStatus) {
        const previousStatus = parseInt(savedStatus, 10);
        if (!isNaN(previousStatus) && (previousStatus === 1 || previousStatus === 2)) {
          setUserStatus(previousStatus);
        }
      }
    }
  };
  
  // Obter o nome de usuário formatado (nickname em vez de email)
  const getFormattedUsername = () => {
    if (!user) return 'User';
    
    // Se o usuário tem fullName, priorizar esse campo
    if (user.fullName) {
      return user.fullName;
    }
    
    // Se o username for um email, usar apenas a parte antes do @
    if (user.username && typeof user.username === 'string' && user.username.includes('@')) {
      const nickname = user.username.split('@')[0];
      // Se o nickname for só números, não é provavelmente um nome de usuário
      if (!/^\d+$/.test(nickname)) {
        return nickname;
      }
    } 
    
    // Se o email existe e é um email, usar a parte antes do @
    if (user.email && typeof user.email === 'string' && user.email.includes('@')) {
      const nickname = user.email.split('@')[0];
      // Se o nickname for só números, não é provavelmente um nome de usuário
      if (!/^\d+$/.test(nickname)) {
        return nickname;
      }
    }
    
    // Se temos username mas não é email, usar diretamente
    if (user.username && typeof user.username === 'string' && !user.username.includes('@')) {
      return user.username;
    }
    
    // Fallback para um valor genérico se nada funcionar
    return 'Usuário';
  };
  
  // Função para mostrar o diálogo de confirmação
  const confirmLogout = () => {
    setShowLogoutConfirm(true);
  };
  
  const handleLogout = async () => {
    try {
      console.log("Realizando logout...");
      
      // Limpar dados locais e WebSocket
      webSocketService.disconnect();
      
      // Chamar a API de logout
      await logoutMutation.mutateAsync();
      
      // Limpar qualquer cache ou dados locais (manter language e theme)
      const language = localStorage.getItem('preferred-language');
      const theme = localStorage.getItem('theme');
      
      // Limpar armazenamento mas preservar preferências
      localStorage.removeItem('boltdesk_campanha_atual');
      sessionStorage.clear();
      
      // Restaurar preferências
      if (language) localStorage.setItem('preferred-language', language);
      if (theme) localStorage.setItem('theme', theme);
      
      // Redirecionar para a página de login
      toast({
        title: t('logoutSuccess') || 'Logout efetuado com sucesso',
        description: t('logoutSuccessDesc') || 'Você foi desconectado do sistema'
      });
      
      navigate('/auth');
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      toast({
        title: t('logoutError') || 'Erro ao fazer logout',
        description: t('logoutErrorDesc') || 'Tente novamente em alguns instantes',
        variant: "destructive"
      });
    } finally {
      // Garantir que o diálogo seja fechado independente do resultado
      setShowLogoutConfirm(false);
    }
  };

  return (
    <>
      <AlertDialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('logoutConfirmTitle') || "Confirmar saída"}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('logoutConfirmDescription') || "Você realmente deseja sair do sistema? Todas as suas sessões serão encerradas."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel') || "Cancelar"}</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLogout}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('logout') || "Sair"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Componente de Feedback com sistema de desmontagem otimizado */}
      {showFeedbackDialog && (
        <Suspense fallback={null}>
          <FeedbackDialog 
            key={`feedback-${Date.now()}`} // Forçar remontagem completa a cada abertura
            open={showFeedbackDialog} 
            onOpenChange={(open) => {
              // Abordagem otimizada de atualização de estado
              if (!open) {
                // Fecha com um timeout mínimo para garantir a limpeza dos eventos
                setTimeout(() => setShowFeedbackDialog(false), 10);
              } else {
                setShowFeedbackDialog(open);
              }
            }} 
          />
        </Suspense>
      )}
      
      {showEditProfileDialog && (
        <Suspense fallback={null}>
          <EditProfileDialog 
            key={`profile-${Date.now()}`}
            open={showEditProfileDialog} 
            onOpenChange={(open) => {
              if (!open) {
                setTimeout(() => setShowEditProfileDialog(false), 0);
              } else {
                setShowEditProfileDialog(open);
              }
            }} 
            user={user} 
          />
        </Suspense>
      )}
      
      {showChangePasswordDialog && (
        <Suspense fallback={null}>
          <ChangePasswordDialog 
            key={`password-${Date.now()}`}
            open={showChangePasswordDialog} 
            onOpenChange={(open) => {
              if (!open) {
                setTimeout(() => setShowChangePasswordDialog(false), 0);
              } else {
                setShowChangePasswordDialog(open);
              }
            }} 
            user={user} 
          />
        </Suspense>
      )}
      
      {showSettingsDialog && (
        <Suspense fallback={null}>
          <SettingsDialog 
            key={`settings-${Date.now()}`}
            open={showSettingsDialog} 
            onOpenChange={(open) => {
              if (!open) {
                setTimeout(() => setShowSettingsDialog(false), 0);
              } else {
                setShowSettingsDialog(open);
              }
            }} 
            user={user} 
          />
        </Suspense>
      )}

      <div className="p-4 border-t border-gray-200 bg-gray-50 relative">
        <div className="flex items-center w-full justify-between">
          {/* Lado esquerdo com avatar e informações do usuário */}
          <div className="flex items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="relative cursor-pointer">
                  <div className="transition-transform hover:scale-105">
                    {user.avatar ? (
                      <Avatar className="h-10 w-10 border-2 border-transparent hover:border-primary">
                        <AvatarImage src={user.avatar} alt="User profile" />
                        <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                          {getFormattedUsername().charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    ) : (
                      <Avatar className="h-10 w-10 border-2 border-transparent hover:border-primary">
                        <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                          {getFormattedUsername().charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 ${userStatus === 1 ? 'bg-green-500' : 'bg-red-500'} rounded-full border-2 border-white`}></div>
                  </div>
                </div>
              </DropdownMenuTrigger>
              
              <DropdownMenuContent className="w-64" align="start">
                {/* User info header como na imagem de referência */}
                <div className="flex p-4 items-center gap-3">
                  {user.avatar ? (
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.avatar} alt="User avatar" />
                      <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                        {getFormattedUsername().charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                        {getFormattedUsername().charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="flex flex-col">
                    <span className="text-base font-medium">{getFormattedUsername()}</span>
                    <div className="flex items-center gap-1">
                      <div className={`w-2 h-2 rounded-full ${userStatus === 1 ? 'bg-green-500' : 'bg-red-500'}`} />
                      <span className="text-gray-500">{userStatus === 1 ? t('online') : t('busy') || 'Ocupado'}</span>
                    </div>
                  </div>
                </div>

                {/* Status options - apenas online e ocupado conforme solicitado */}
                <DropdownMenuItem 
                  className={`h-12 px-4 py-2 flex items-center gap-2 ${userStatus === 1 ? 'bg-orange-100' : ''}`}
                  onClick={() => handleUpdateStatus(1)}
                >
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span>{t('online')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className={`h-12 px-4 py-2 flex items-center gap-2 ${userStatus === 2 ? 'bg-orange-100' : ''}`}
                  onClick={() => handleUpdateStatus(2)}
                >
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span>{t('busy') || 'Ocupado'}</span>
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />

                {/* Additional menu options */}
                <DropdownMenuItem className="h-10 px-4 py-2" onClick={() => setShowFeedbackDialog(true)}>
                  <MessageSquare className="mr-2 h-4 w-4" />
                  <span>Feedback</span>
                </DropdownMenuItem>
                
                <DropdownMenuItem className="h-10 px-4 py-2" onClick={() => setShowEditProfileDialog(true)}>
                  <Edit className="mr-2 h-4 w-4" />
                  <span>{t('editProfile') || 'Editar Perfil'}</span>
                </DropdownMenuItem>

                <DropdownMenuItem className="h-10 px-4 py-2" onClick={() => setShowChangePasswordDialog(true)}>
                  <KeyRound className="mr-2 h-4 w-4" />
                  <span>{t('changePassword') || 'Alterar senha'}</span>
                </DropdownMenuItem>
                
                <DropdownMenuItem className="h-10 px-4 py-2 text-destructive" onClick={confirmLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t('logout') || 'Desconectar'}</span>
                </DropdownMenuItem>

                {user?.id && (
                  <>
                    <DropdownMenuSeparator />
                    <div className="p-2 text-xs text-muted-foreground">
                      <div>Id: <span className="font-medium">{user.id}</span></div>
                    </div>
                  </>
                )}
                
                {/* Versão no fim do menu dropdown */}
                <div className="p-2 flex justify-end">
                  <div className="px-2 py-1 text-xs text-gray-500 font-medium bg-gray-100 rounded-md">
                    v{VERSION}
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
              
            <div className="ml-3 overflow-hidden">
              <h3 className="font-medium text-gray-900 truncate">
                {getFormattedUsername()}
              </h3>
              <div className="flex items-center gap-1">
                <p className="text-xs text-gray-500 truncate">
                  {userStatus === 1 ? t('online') : t('busy') || 'Ocupado'}
                </p>
                
                {/* Ícone de configurações ao lado da palavra Online/Ocupado */}
                <Settings 
                  size={20} 
                  className="text-gray-500 hover:text-primary cursor-pointer transition-colors ml-2" 
                  onClick={() => setShowSettingsDialog(true)}
                  aria-label={t('settings') || "Configurações"}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default UserProfileMenu2;