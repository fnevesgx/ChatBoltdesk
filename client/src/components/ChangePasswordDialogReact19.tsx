import React, { useState, useEffect, useMemo } from 'react';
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
import { TranslationKey } from '@/lib/translations';
import { React19Dialog } from './ui/react19-dialog';
import { EyeIcon, EyeOffIcon } from 'lucide-react';

// Esquema de validação para alteração de senha
const createPasswordSchema = (t: (key: TranslationKey) => string) => z.object({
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
  newPassword: string;
  confirmPassword: string;
};

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function ChangePasswordDialogReact19({ open, onOpenChange, user }: ChangePasswordDialogProps) {
  const { t, language } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Criando o schema de validação - recria quando o idioma muda
  const changePasswordSchema = useMemo(() => createPasswordSchema(t), [t, language]);

  // Inicialização do formulário
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  // Atualizar o resolver do formulário quando o idioma mudar
  useEffect(() => {
    form.clearErrors();
  }, [language, form]);

  // Resetar o formulário quando o diálogo for fechado
  useEffect(() => {
    if (!open) {
      form.reset();
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    }
  }, [open, form]);

  const onSubmit = async (data: ChangePasswordFormValues) => {
    if (!user.rubotUserId) {
      console.error('rubotUserId não disponível');
      toast({
        title: 'Erro',
        description: 'Identificador de usuário inválido. Faça login novamente.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      await apiRequest('POST', `/api/users/${user.rubotUserId}/change-password`, {
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      
      toast({
        title: t('passwordChanged'),
        description: t('passwordChangedDescription'),
      });
      
      // Limpar o formulário
      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      
      // Exibir mensagem de erro retornada pela API, se disponível
      const errorMessage = error?.message || t('passwordChangeErrorDesc');
      
      toast({
        title: t('passwordChangeError'),
        description: errorMessage,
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
      title={t('changePassword')}
      description={t('changePasswordDescription')}
      className="max-w-md"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Campo de Nova Senha */}
          <FormField
            control={form.control}
            name="newPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('newPassword')}</FormLabel>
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
                  {t('passwordRequirements')}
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
                <FormLabel>{t('confirmPassword')}</FormLabel>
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
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? t('changing') : t('change')}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}