import { useState, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { Edit, KeyRound, LogOut, MessageSquare } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { useLanguageContext } from '@/lib/LanguageContext';
import { webSocketService } from '@/lib/websocket';
import { cn } from '@/lib/utils';

interface UserProfileMenuProps {
  user: any;
}

export function UserProfileMenu({ user }: UserProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { logoutMutation } = useAuth();
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  const { t } = useLanguageContext();

  // Função para mostrar o diálogo de confirmação
  const confirmLogout = () => {
    setIsOpen(false); // Fecha o dropdown
    setShowLogoutConfirm(true); // Abre o diálogo de confirmação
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
        title: t('logoutSuccess'),
        description: t('logoutSuccessDesc')
      });
      
      navigate('/auth');
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      toast({
        title: t('logoutError'),
        description: t('logoutErrorDesc'),
        variant: "destructive"
      });
    } finally {
      // Garantir que o diálogo seja fechado independente do resultado
      setShowLogoutConfirm(false);
    }
  };

  // Obter as iniciais do nome do usuário para o fallback do avatar
  const getInitials = (name: string) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  // Status options for the dropdown - apenas Online e Ocupado
  const statusOptions = [
    { id: 'available', label: t('online') || 'Online', color: 'bg-green-500' },
    { id: 'busy', label: t('busy') || 'Ocupado', color: 'bg-red-500' },
  ];

  const currentStatus = statusOptions.find(status => status.id === 'available') || statusOptions[0];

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

      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <button 
            ref={buttonRef}
            className="rounded-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 cursor-pointer transition-transform hover:scale-105"
          >
            <Avatar className="h-10 w-10 border-2 border-transparent hover:border-primary">
              <AvatarImage src={user?.avatar || ''} alt={user?.fullName || 'User'} />
              <AvatarFallback className="bg-primary-foreground text-primary">
                {getInitials(user?.fullName || 'User')}
              </AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent className="w-64" align="end">
          <div className="p-2 space-y-2">
            {/* User info header */}
            <div className="flex items-center gap-3 p-2">
              <Avatar className="h-14 w-14">
                <AvatarImage src={user?.avatar || ''} alt={user?.fullName || 'User'} />
                <AvatarFallback className="bg-primary-foreground text-primary">
                  {getInitials(user?.fullName || 'User')}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-base font-semibold">
                  {getFormattedUsername()}
                </span>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <div className={cn("w-2 h-2 rounded-full", currentStatus.color)} />
                  <span>{currentStatus.label}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status options */}
          {statusOptions.map(status => (
            <DropdownMenuItem key={status.id} className="h-10 px-4 py-2 flex items-center gap-2">
              <div className={cn("w-3 h-3 rounded-full", status.color)} />
              <span>{status.label}</span>
            </DropdownMenuItem>
          ))}
          
          <DropdownMenuSeparator />

          {/* Additional menu options */}
          <DropdownMenuItem className="h-10 px-4 py-2">
            <MessageSquare className="mr-2 h-4 w-4" />
            <span>Feedback</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem className="h-10 px-4 py-2">
            <Edit className="mr-2 h-4 w-4" />
            <span>{t('edit') || 'Editar Perfil'}</span>
          </DropdownMenuItem>

          <DropdownMenuItem className="h-10 px-4 py-2">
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
                <div>Subdomínio: <span className="font-medium">o{user.id}-266</span></div>
                <div>Id: <span className="font-medium">{user.id}</span></div>
              </div>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}