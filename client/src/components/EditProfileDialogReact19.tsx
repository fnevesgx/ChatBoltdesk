import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { User } from '@shared/schema';
import { Button } from './ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useLanguageContext } from '@/lib/LanguageContext';
import { TranslationKey } from '@/lib/translations';
import { React19Dialog } from './ui/react19-dialog';

// Lista de países com seus DDI
const countryCodes = [
  { code: '+55', name: 'Brasil', flag: '🇧🇷', mask: '(99) 99999-9999' },
  { code: '+1', name: 'Estados Unidos', flag: '🇺🇸', mask: '(999) 999-9999' },
  { code: '+54', name: 'Argentina', flag: '🇦🇷', mask: '(999) 9999-9999' },
  { code: '+56', name: 'Chile', flag: '🇨🇱', mask: '9 9999 9999' },
  { code: '+57', name: 'Colômbia', flag: '🇨🇴', mask: '(999) 999-9999' },
  { code: '+52', name: 'México', flag: '🇲🇽', mask: '(999) 999-9999' },
  { code: '+51', name: 'Peru', flag: '🇵🇪', mask: '(999) 999-999' },
  { code: '+598', name: 'Uruguai', flag: '🇺🇾', mask: '99 999 999' },
  { code: '+58', name: 'Venezuela', flag: '🇻🇪', mask: '(999) 999-9999' },
  { code: '+351', name: 'Portugal', flag: '🇵🇹', mask: '999 999 999' },
  { code: '+34', name: 'Espanha', flag: '🇪🇸', mask: '999 999 999' },
];

// Função para aplicar máscara ao telefone
const applyPhoneMask = (value: string, mask: string) => {
  if (!value) return '';
  const numbers = value.replace(/\D/g, '');
  let result = '';
  let numberIndex = 0;
  
  for (let i = 0; i < mask.length && numberIndex < numbers.length; i++) {
    if (mask[i] === '9') {
      result += numbers[numberIndex];
      numberIndex++;
    } else {
      result += mask[i];
    }
  }
  
  return result;
};

// Esquema de validação para edição de perfil
const createProfileSchema = (t: (key: TranslationKey) => string) => z.object({
  fullName: z.string().min(3, { message: t('fullNameRequired') }),
  nickname: z.string().optional().nullable(),
  email: z.string().email({ message: t('invalidEmail') }).optional().nullable(),
  countryCode: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  avatar: z.string().optional().nullable(),
});

type EditProfileFormValues = {
  fullName: string;
  nickname: string | null;
  email: string | null;
  countryCode: string | null;
  phone: string | null;
  avatar: string | null;
};

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function EditProfileDialogReact19({ open, onOpenChange, user }: EditProfileDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user.avatar || null);

  // Criando o schema de validação
  const editProfileSchema = createProfileSchema(t);

  // Inicialização do formulário com dados do usuário
  const form = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: user.fullName || '',
      nickname: user.nickname || '',
      email: user.email || '',
      countryCode: user.countryCode || '+55',
      phone: user.phone || '',
      avatar: user.avatar || '',
    },
  });

  const onSubmit = async (data: EditProfileFormValues) => {
    if (!user.id) return;
    
    setIsSubmitting(true);
    try {
      await apiRequest('PATCH', `/api/users/${user.id}`, data);
      
      // Atualizar cache do usuário
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      
      toast({
        title: t('profileUpdated') || 'Perfil atualizado',
        description: t('profileUpdatedDescription') || 'Suas informações de perfil foram atualizadas com sucesso.',
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      
      toast({
        title: t('profileUpdateError') || 'Erro ao atualizar perfil',
        description: t('profileUpdateErrorDescription') || 'Ocorreu um erro ao atualizar seu perfil. Por favor, tente novamente.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Função para lidar com a alteração do avatar
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Verificar o tamanho do arquivo (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: t('fileTooLarge') || 'Arquivo muito grande',
        description: t('fileTooLargeDescription') || 'O tamanho máximo permitido é 5MB.',
        variant: 'destructive',
      });
      return;
    }
    
    // Verificar o tipo do arquivo
    if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
      toast({
        title: t('invalidFileType') || 'Tipo de arquivo inválido',
        description: t('invalidFileTypeDescription') || 'Apenas imagens JPEG, PNG e GIF são permitidas.',
        variant: 'destructive',
      });
      return;
    }
    
    // Criar uma URL para previsualização
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    
    // Em um cenário real, você enviaria o arquivo para o servidor
    // e obteria uma URL permanente. Aqui estamos apenas simulando isso.
    form.setValue('avatar', previewUrl);
  };

  // Função para obter a primeira letra do nome para o fallback do avatar
  const getNameInitial = () => {
    const fullName = form.getValues('fullName');
    return fullName ? fullName.charAt(0).toUpperCase() : 'U';
  };

  return (
    <React19Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('editProfile')}
      className="max-w-md"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Área do Avatar */}
          <div className="flex flex-col items-center space-y-4 mb-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={avatarPreview || ''} alt={form.getValues('fullName')} />
              <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xl font-bold">
                {getNameInitial()}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex items-center">
              <label htmlFor="avatar-upload" className="cursor-pointer text-sm text-primary hover:underline">
                {t('changeAvatar') || 'Alterar avatar'}
              </label>
              <input
                id="avatar-upload"
                type="file"
                accept="image/png, image/jpeg, image/gif"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>
          </div>
          
          {/* Campo de Nome Completo */}
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('fullName')}</FormLabel>
                <FormControl>
                  <Input {...field} data-testid="input-fullname" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de Apelido */}
          <FormField
            control={form.control}
            name="nickname"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('nickname') || 'Apelido'}</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value || ''} data-testid="input-nickname" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de Email (Read Only) */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input 
                    type="email" 
                    {...field} 
                    value={field.value || ''} 
                    readOnly 
                    className="bg-gray-100 dark:bg-gray-800 cursor-not-allowed"
                    data-testid="input-email"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de País (DDI) */}
          <FormField
            control={form.control}
            name="countryCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('countryCode') || 'País (DDI)'}</FormLabel>
                <Select 
                  onValueChange={field.onChange} 
                  defaultValue={field.value || '+55'}
                >
                  <FormControl>
                    <SelectTrigger data-testid="select-countrycode">
                      <SelectValue placeholder="Selecione o país" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {countryCodes.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        {country.flag} {country.name} ({country.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Campo de WhatsApp */}
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => {
              const selectedCountry = countryCodes.find(
                c => c.code === form.watch('countryCode')
              ) || countryCodes[0];
              
              return (
                <FormItem>
                  <FormLabel>{t('whatsapp') || 'WhatsApp'}</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      value={field.value || ''} 
                      onChange={(e) => {
                        const masked = applyPhoneMask(e.target.value, selectedCountry.mask);
                        field.onChange(masked);
                      }}
                      placeholder={selectedCountry.mask}
                      data-testid="input-whatsapp"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
          
          {/* Botões de ação */}
          <div className="flex justify-end space-x-2 pt-4">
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
              {isSubmitting ? (t('saving') || 'Salvando...') : (t('save') || 'Salvar')}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}