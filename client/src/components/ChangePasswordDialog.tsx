import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLanguageContext } from '@/lib/LanguageContext';
import { User } from '@shared/schema';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/react19-dialog'; // Versão otimizada para React 19
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export function ChangePasswordDialog({ open, onOpenChange, user }: ChangePasswordDialogProps) {
  const { toast } = useToast();
  const { t } = useLanguageContext();
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const validatePassword = () => {
    // Verificar se a nova senha tem pelo menos 8 caracteres
    if (newPassword.length < 8) {
      setError(t('passwordTooShort') || 'A senha deve ter pelo menos 8 caracteres');
      return false;
    }
    
    // Verificar se as senhas coincidem
    if (newPassword !== confirmPassword) {
      setError(t('passwordsDoNotMatch') || 'As senhas não coincidem');
      return false;
    }
    
    setError(null);
    return true;
  };
  
  const handleSubmit = async () => {
    // Validar campos
    if (!currentPassword) {
      setError(t('currentPasswordRequired') || 'Digite sua senha atual');
      return;
    }
    
    if (!validatePassword()) {
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Enviar solicitação de alteração de senha
      const response = await apiRequest('POST', `/api/users/${user.id}/change-password`, {
        currentPassword,
        newPassword
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erro ao alterar senha');
      }
      
      // Limpar campos
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      toast({
        title: t('passwordChanged') || 'Senha alterada',
        description: t('passwordChangedDesc') || 'Sua senha foi alterada com sucesso',
      });
      
      // Fechar o diálogo
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      
      if (error instanceof Error) {
        // Verificar possíveis erros específicos
        if (error.message.includes('incorrect password')) {
          setError(t('incorrectPassword') || 'Senha atual incorreta');
        } else {
          setError(error.message);
        }
      } else {
        setError(t('passwordChangeError') || 'Erro ao alterar a senha. Tente novamente.');
      }
      
      toast({
        title: t('passwordChangeError') || 'Erro ao alterar senha',
        description: t('passwordChangeErrorDesc') || 'Não foi possível alterar sua senha',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Reset form quando o dialog é fechado
  useEffect(() => {
    if (!open) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError(null);
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    }
  }, [open]);

  // Função para lidar com o fechamento do diálogo
  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false);
    }
  };
  
  return (
    <Dialog 
      open={open} 
      onOpenChange={(newOpen) => {
        if (!isLoading) {
          onOpenChange(newOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md" onEscapeKeyDown={handleClose}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {t('changePassword') || "Alterar Senha"}
          </DialogTitle>
          <DialogDescription className="text-base">
            {t('changePasswordDesc') || "Digite sua senha atual e a nova senha."}
          </DialogDescription>
        </DialogHeader>
        
        {error && (
          <div className="bg-destructive/15 p-3 rounded-md flex items-center gap-2 text-destructive text-sm">
            <AlertCircle className="h-4 w-4" />
            <p>{error}</p>
          </div>
        )}
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="currentPassword" className="font-medium">
              {t('currentPassword') || "Senha atual"}
            </Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t('currentPasswordPlaceholder') || "Digite sua senha atual"}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full aspect-square"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="newPassword" className="font-medium">
              {t('newPassword') || "Nova senha"}
            </Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('newPasswordPlaceholder') || "Digite sua nova senha"}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full aspect-square"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('passwordRequirements') || "A senha deve ter pelo menos 8 caracteres"}
            </p>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="confirmPassword" className="font-medium">
              {t('confirmPassword') || "Confirmar senha"}
            </Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('confirmPasswordPlaceholder') || "Confirme sua nova senha"}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full aspect-square"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>
        </div>
        
        <DialogFooter className="sm:justify-between">
          <Button 
            type="button" 
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
          >
            {t('cancel') || "Cancelar"}
          </Button>
          <Button 
            type="button" 
            onClick={handleSubmit} 
            className="bg-primary text-white hover:bg-primary/90"
            disabled={isLoading}
          >
            {isLoading 
              ? (t('saving') || "Salvando...") 
              : (t('savePassword') || "Salvar Senha")
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ChangePasswordDialog;