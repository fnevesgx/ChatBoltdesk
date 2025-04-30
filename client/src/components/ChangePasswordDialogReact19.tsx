import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { User } from '@shared/schema';
import { Button } from './ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { useLanguageContext } from '@/lib/LanguageContext';
import { React19Dialog } from './ui/react19-dialog';
import { EyeIcon, EyeOffIcon } from 'lucide-react';

// Esquema de validação para alteração de senha
const createPasswordSchema = (t: (key: string) => string) => z.object({
  currentPassword: z.string().min(1, { message: t('currentPasswordRequired') || 'A senha atual é obrigatória.' }),
  newPassword: z.string().min(8, { message: t('passwordTooShort') || 'A nova senha deve ter pelo menos 8 caracteres.' })
    .regex(/[A-Z]/, { message: t('passwordNeedsUppercase') || 'A senha deve conter pelo menos uma letra maiúscula.' })
    .regex(/[a-z]/, { message: t('passwordNeedsLowercase') || 'A senha deve conter pelo menos uma letra minúscula.' })
    .regex(/[0-9]/, { message: t('passwordNeedsNumber') || 'A senha deve conter pelo menos um número.' }),
  confirmPassword: z.string().min(1, { message: t('confirmPasswordRequired') || 'A confirmação de senha é obrigatória.' }),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: t('passwordsDoNotMatch') || 'As senhas não coincidem.',
  path: ['confirmPassword'],
});

type ChangePasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function ChangePasswordDialogReact19({ open, onOpenChange, user }: ChangePasswordDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Criando o schema de validação
  const changePasswordSchema = createPasswordSchema(t);

  // Inicialização do formulário
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: ChangePasswordFormValues) => {
    if (!user.id) return;
    
    setIsSubmitting(true);
    try {
      await apiRequest('POST', `/api/users/${user.id}/change-password`, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      
      toast({
        title: t('passwordChanged') || 'Senha alterada',
        description: t('passwordChangedDescription') || 'Sua senha foi alterada com sucesso.',
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      
      toast({
        title: t('passwordChangeError') || 'Erro ao alterar senha',
        description: t('passwordChangeErrorDescription') || 'Ocorreu um erro ao alterar sua senha. Verifique se a senha atual está correta.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <React19Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('changePassword') || "Alterar Senha"}
      description={t('changePasswordDescription') || "Altere sua senha para proteger sua conta."}
      className="max-w-md"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Campo de Senha Atual */}
          <FormField
            control={form.control}
            name="currentPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('currentPassword') || 'Senha Atual'}</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showCurrentPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    tabIndex={-1}
                  >
                    {showCurrentPassword ? (
                      <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de Nova Senha */}
          <FormField
            control={form.control}
            name="newPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('newPassword') || 'Nova Senha'}</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    tabIndex={-1}
                  >
                    {showNewPassword ? (
                      <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <FormMessage />
                <p className="text-xs text-muted-foreground mt-1">
                  {t('passwordRequirements') || 'A senha deve ter pelo menos 8 caracteres, incluindo letras maiúsculas, minúsculas e números.'}
                </p>
              </FormItem>
            )}
          />
          
          {/* Campo de Confirmação de Nova Senha */}
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('confirmPassword') || 'Confirmar Nova Senha'}</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? (
                      <EyeOffIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Botões de ação */}
          <div className="flex justify-end space-x-2 pt-4 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t('cancel') || 'Cancelar'}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (t('changing') || 'Alterando...') : (t('change') || 'Alterar')}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}