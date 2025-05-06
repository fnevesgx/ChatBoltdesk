import React from 'react';
import { React19Dialog } from './ui/react19-dialog';
import { Button } from './ui/button';
import { useBoltApi } from '@/hooks/useBoltApi';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useSessionExpiration } from '@/lib/SessionExpirationContext';
import { isRubotSessionExpiredError } from '@/lib/queryClient';

interface LogoutConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LogoutConfirmationDialog({ open, onOpenChange }: LogoutConfirmationDialogProps) {
  const { logoutMutation } = useAuth();
  const { useLogoffApi } = useBoltApi();
  const logoffApiMutation = useLogoffApi();
  const { t } = useLanguageContext();
  const { handleSessionExpired, handleLogout: redirectToLogin } = useSessionExpiration();

  const handleLogout = async () => {
    try {
      console.log('Iniciando processo de logout');
      
      // Primeiro tenta fazer o logoff da API RuBOT
      try {
        console.log('Tentando fazer logoff da API RuBOT');
        await logoffApiMutation.mutateAsync();
        console.log('Logoff da API RuBOT realizado com sucesso');
      } catch (error: any) {
        console.error('Erro ao fazer logoff da API RuBOT:', error);
        
        // Verificar se é um erro de sessão expirada
        // Como estamos em um processo de logout voluntário, vamos ignorar erros de sessão expirada
        // e continuar com o processo de logout normal, redirecionando para a página de login
        if (error.name === 'AuthenticationError' || isRubotSessionExpiredError(error)) {
          console.warn('Detectado erro de sessão expirada durante logoff da API RuBOT, mas vamos continuar com o logout normal:', error);
          // Não usamos handleSessionExpired() aqui porque queremos ir para a página de login, não de sessão expirada
          
          // Continuamos com o processo de logout normal
        }
        
        // Continuamos com o logout local mesmo se o logoff da API falhar por outros motivos
      }
      
      // Em seguida, executa o logout local
      console.log('Executando logout local');
      await logoutMutation.mutateAsync();
      console.log('Logout local realizado com sucesso');
      
      // Fecha o diálogo
      onOpenChange(false);
      
      // Redirecionar para a página de login (não para a página de sessão expirada)
      console.log('Redirecionando para página de login após logout voluntário');
      redirectToLogin();
    } catch (error: any) {
      console.error('Erro durante o processo de logout:', error);
      
      // Verificar se é um erro de sessão expirada
      if (error.name === 'AuthenticationError' || isRubotSessionExpiredError(error)) {
        console.warn('Detectado erro de sessão expirada durante processo de logout, mas vamos redirecionar para login:', error);
        // Redirecionar para a página de login, não para a sessão expirada
        redirectToLogin();
      } else {
        // Mesmo para outros erros, vamos redirecionar para a página de login
        redirectToLogin();
      }
      
      // Fecha o diálogo mesmo em caso de erro
      onOpenChange(false);
    }
  };

  return (
    <React19Dialog 
      open={open} 
      onOpenChange={onOpenChange}
      title={t('logoutConfirmTitle')}
      description={t('logoutConfirmDescription')}
      maxWidth="450px"
    >
      <div className="flex justify-end space-x-3 mt-4">
        <Button 
          variant="outline" 
          onClick={() => onOpenChange(false)}
        >
          {t('cancel')}
        </Button>
        <Button 
          variant="destructive" 
          onClick={handleLogout}
          disabled={logoutMutation.isPending || logoffApiMutation.isPending}
        >
          {(logoutMutation.isPending || logoffApiMutation.isPending) ? t('saving') : t('logout')}
        </Button>
      </div>
    </React19Dialog>
  );
}

export default LogoutConfirmationDialog;