import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Button } from './ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { React19Dialog } from './ui/react19-dialog';
import { useLanguageContext } from '@/lib/LanguageContext';

// Esquema de validação
const feedbackSchema = z.object({
  title: z.string().min(3, {
    message: 'O título deve ter pelo menos 3 caracteres.',
  }),
  type: z.enum(['bug', 'feature', 'improvement', 'other'], {
    required_error: 'Por favor, selecione um tipo de feedback.',
  }),
  description: z.string().min(10, {
    message: 'A descrição deve ter pelo menos 10 caracteres.',
  }),
  email: z.string().email({
    message: 'Por favor, forneça um e-mail válido.',
  }).optional().or(z.literal('')),
});

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function FeedbackDialogReact19({ open, onOpenChange }: FeedbackDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      title: '',
      type: 'improvement',
      description: '',
      email: '',
    },
  });

  const onSubmit = async (data: FeedbackFormValues) => {
    setIsSubmitting(true);
    try {
      await apiRequest('POST', '/api/feedback', data);
      
      toast({
        title: t('feedbackSent') || 'Feedback enviado com sucesso!',
        description: t('feedbackSentDescription') || 'Obrigado por nos ajudar a melhorar o Boltdesk.',
      });
      
      // Limpar o formulário após o envio bem-sucedido
      form.reset();
      
      // Fechar o diálogo
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao enviar feedback:', error);
      
      toast({
        title: t('feedbackError') || 'Erro ao enviar feedback',
        description: t('feedbackErrorDescription') || 'Ocorreu um erro ao enviar seu feedback. Por favor, tente novamente.',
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
      title={t('sendFeedback') || "Enviar Feedback"}
      description={t('feedbackDescription') || "Ajude-nos a melhorar o Boltdesk compartilhando suas sugestões, relatando bugs ou solicitando novos recursos."}
      className="max-w-md"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Campo de título */}
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('title') || 'Título'}</FormLabel>
                <FormControl>
                  <Input placeholder={t('feedbackTitlePlaceholder') || "Resumo do seu feedback"} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Tipo de feedback */}
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>{t('feedbackType') || 'Tipo de Feedback'}</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="flex flex-col space-y-1"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="bug" id="bug" />
                      <Label htmlFor="bug">{t('bug') || 'Bug/Problema'}</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="feature" id="feature" />
                      <Label htmlFor="feature">{t('newFeature') || 'Nova Funcionalidade'}</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="improvement" id="improvement" />
                      <Label htmlFor="improvement">{t('improvement') || 'Melhoria'}</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="other" id="other" />
                      <Label htmlFor="other">{t('other') || 'Outro'}</Label>
                    </div>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Descrição detalhada */}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('description') || 'Descrição'}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('feedbackDescriptionPlaceholder') || "Descreva detalhadamente seu feedback..."}
                    className="resize-y min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Email para contato (opcional) */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('optionalEmail') || 'Email (opcional)'}</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder={t('optionalEmailPlaceholder') || "Seu email para contato (opcional)"}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Botões de ação */}
          <div className="flex justify-end space-x-2 pt-4">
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
              {isSubmitting ? (t('sending') || 'Enviando...') : (t('send') || 'Enviar')}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}