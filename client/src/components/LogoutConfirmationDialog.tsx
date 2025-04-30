import React from 'react';
import { React19Dialog } from './ui/react19-dialog';
import { Button } from './ui/button';
import { useBoltApi } from '@/hooks/useBoltApi';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';

interface LogoutConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LogoutConfirmationDialog({ open, onOpenChange }: LogoutConfirmationDialogProps) {
  const { logoutMutation } = useAuth();
  const { useLogoffApi } = useBoltApi();
  const logoffApiMutation = useLogoffApi();
  const { t } = useLanguageContext();

  const handleLogout = async () => {
    try {
      console.log('Iniciando processo de logout');
      
      // Primeiro tenta fazer o logoff da API RuBOT
      try {
        console.log('Tentando fazer logoff da API RuBOT');
        await logoffApiMutation.mutateAsync();
        console.log('Logoff da API RuBOT realizado com sucesso');
      } catch (error) {
        console.error('Erro ao fazer logoff da API RuBOT:', error);
        // Continuamos com o logout local mesmo se o logoff da API falhar
      }
      
      // Em seguida, executa o logout local
      console.log('Executando logout local');
      await logoutMutation.mutateAsync();
      console.log('Logout local realizado com sucesso');
      
      // Fecha o diálogo
      onOpenChange(false);
    } catch (error) {
      console.error('Erro durante o processo de logout:', error);
      // Fecha o diálogo mesmo em caso de erro
      onOpenChange(false);
    }
  };

  return (
    <React19Dialog 
      open={open} 
      onOpenChange={onOpenChange}
      title="Deseja fechar sua sessão?"
      description="Antes de fechar sua sessão, verifique se você não possui atendimentos em andamento."
      maxWidth="450px"
    >
      <div className="flex justify-end space-x-3 mt-4">
        <Button 
          variant="outline" 
          onClick={() => onOpenChange(false)}
        >
          Cancelar
        </Button>
        <Button 
          variant="destructive" 
          onClick={handleLogout}
          disabled={logoutMutation.isPending || logoffApiMutation.isPending}
        >
          {(logoutMutation.isPending || logoffApiMutation.isPending) ? 'Saindo...' : 'Sair'}
        </Button>
      </div>
    </React19Dialog>
  );
}

export default LogoutConfirmationDialog;