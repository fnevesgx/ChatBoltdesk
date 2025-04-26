import { useState, useEffect, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Edit, KeyRound, LogOut, MessageSquare } from 'lucide-react';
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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { logoutMutation } = useAuth();
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  const { t } = useLanguageContext();
  
  // Ouvir eventos de abertura do menu de perfil disparados pela lista de contatos
  useEffect(() => {
    const handleOpenMenu = (event: CustomEvent) => {
      console.log('Evento personalizado recebido:', event);
      setIsOpen(true);
      
      // Simular um clique no botão de trigger para abrir o menu
      if (buttonRef.current) {
        // Adicionamos um pequeno delay para garantir que o DOM foi atualizado
        setTimeout(() => {
          buttonRef.current?.click();
        }, 100);
      }
    };
    
    window.addEventListener('openUserProfileMenu', handleOpenMenu as EventListener);
    
    return () => {
      window.removeEventListener('openUserProfileMenu', handleOpenMenu as EventListener);
    };
  }, []);

  const handleLogout = async () => {
    try {
      // Limpar dados locais e WebSocket
      webSocketService.disconnect();
      
      // Chamar a API de logout
      await logoutMutation.mutateAsync();
      
      // Limpar qualquer cache ou dados locais
      localStorage.removeItem('theme');
      localStorage.removeItem('language');
      localStorage.removeItem('boltdesk_campanha_atual');
      sessionStorage.clear();
      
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

  // Status options for the dropdown
  const statusOptions = [
    { id: 'available', label: t('online') || 'Disponível', color: 'bg-green-500' },
    { id: 'away', label: t('away') || 'Ausente', color: 'bg-yellow-500' },
    { id: 'offline', label: t('offline') || 'Offline', color: 'bg-gray-500' },
  ];

  const currentStatus = statusOptions.find(status => status.id === 'available') || statusOptions[0];

  return (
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
              <span className="text-base font-semibold">{user?.fullName}</span>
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
        
        <DropdownMenuItem className="h-10 px-4 py-2 text-destructive" onClick={handleLogout}>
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
  );
}