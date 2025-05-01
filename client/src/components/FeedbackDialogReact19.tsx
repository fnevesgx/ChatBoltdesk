import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button } from './ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { React19Dialog, React19DialogProps } from './ui/react19-dialog';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Bold, Italic, Underline, SmilePlus, FileVideo2, X } from 'lucide-react';
import SimpleCountrySelect from './SimpleCountrySelect';

// Esquema de validação
const feedbackSchema = (t: any) => z.object({
  subject: z.string().min(1, {
    message: t('subjectRequired'),
  }),
  message: z.string().min(10, {
    message: t('feedbackMinLength'),
  }).max(1000, {
    message: t('feedbackMaxLength'),
  }),
  phone: z.string().optional(),
});

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Lista de emojis comum para uso rápido
const commonEmojis = [
  '😀', '😊', '👍', '👎', '❤️', '🎉', '🔥', '⭐', '✅', '❌'
];

export default function FeedbackDialogReact19({ open, onOpenChange }: FeedbackDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [messageLength, setMessageLength] = useState(0);
  const [countryCode, setCountryCode] = useState('+55');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema(t)),
    defaultValues: {
      subject: '',
      message: '',
      phone: '+55 '
    },
  });

  // Monitorar o comprimento da mensagem
  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessageLength(value.length);
    form.setValue('message', value, { shouldValidate: true });
  };

  // Função para aplicar estilos de texto ao textarea
  const applyStyle = (style: 'bold' | 'italic' | 'underline') => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    let formattedText = '';
    
    switch (style) {
      case 'bold':
        formattedText = `**${selectedText}**`;
        break;
      case 'italic':
        formattedText = `*${selectedText}*`;
        break;
      case 'underline':
        formattedText = `__${selectedText}__`;
        break;
    }
    
    const newText = textarea.value.substring(0, start) + formattedText + textarea.value.substring(end);
    
    // Atualize o valor no formulário
    form.setValue('message', newText, { shouldValidate: true });
    setMessageLength(newText.length);
    
    // Mantenha o foco e restaure a posição do cursor após a atualização
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + 2, start + 2 + selectedText.length);
    }, 0);
  };

  // Função para inserir emoji no textarea
  const insertEmoji = (emoji: string) => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const newText = textarea.value.substring(0, start) + emoji + textarea.value.substring(start);
    
    form.setValue('message', newText, { shouldValidate: true });
    setMessageLength(newText.length);
    
    // Mantenha o foco e atualize a posição do cursor após a inserção
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emoji.length, start + emoji.length);
    }, 0);
    
    // Feche o seletor de emojis
    setShowEmojiPicker(false);
  };

  // Função para lidar com a seleção de arquivo
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
  };

  // Função para limpar o arquivo selecionado
  const clearSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Função para atualizar o código do país e o número de telefone
  const handleCountryCodeChange = (value: string) => {
    setCountryCode(value);
    try {
      // Remove código de país existente do número (qualquer coisa que comece com + seguido por números)
      const phoneWithoutCode = form.getValues('phone')?.replace(/^\+\d+[_A-Z]*\s?/, '') || '';
      
      // Formatar código para exibição (removendo sufixos internos como _US, _CA)
      const formattedCode = value.split('_')[0];
      
      // Atualizar o valor do telefone completo
      form.setValue('phone', `${formattedCode} ${phoneWithoutCode}`, { shouldValidate: true });
    } catch (error) {
      console.error('Erro ao atualizar código do país:', error);
    }
  };

  const onSubmit = async (data: FeedbackFormValues) => {
    setIsSubmitting(true);
    try {
      // Usar FormData para enviar dados multipart com arquivo
      const formData = new FormData();
      formData.append('title', data.subject); // Mapeando subject para title esperado pelo backend
      formData.append('type', 'improvement'); // Valor padrão, já que não temos mais tipo
      formData.append('description', data.message); // Mapeando message para description
      if (data.phone && data.phone.trim() !== '+55') formData.append('phone', data.phone);
      if (selectedFile) formData.append('mediaFile', selectedFile);
      
      // Enviar formData em vez de JSON
      const response = await fetch('/api/feedback', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Falha ao enviar feedback');
      }
      
      toast({
        title: t('feedbackSent'),
        description: t('feedbackSentDesc'),
      });
      
      // Limpar o formulário após o envio bem-sucedido
      form.reset({
        subject: '',
        message: '',
        phone: '+55 '
      });
      setMessageLength(0);
      clearSelectedFile();
      
      // Fechar o diálogo
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao enviar feedback:', error);
      
      toast({
        title: t('feedbackError'),
        description: t('feedbackErrorDesc'),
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
      title={t('howToImprove')}
      description={
        <div className="text-base text-gray-700">
          <p>{t('feedbackDescription')}</p>
          <p className="mt-1">
            {t('forSpecificProblems')}{' '}
            <a href="#" className="text-blue-600 hover:underline">{t('helpCenter')}</a>{' '}
            {t('orContact')}{' '}
            <a href="#" className="text-blue-600 hover:underline">{t('support')}</a>
          </p>
        </div>
      }
      className="max-w-md"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Campo de assunto com radio buttons verticais */}
          <FormField
            control={form.control}
            name="subject"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium">
                  {t('subject')} <span className="text-red-500">*</span>
                </FormLabel>
                <FormControl>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="feature"
                        value="feature"
                        checked={field.value === "feature"}
                        onChange={() => field.onChange("feature")}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="feature" className="text-sm">{t('suggestion')}</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="improvement"
                        value="improvement"
                        checked={field.value === "improvement"}
                        onChange={() => field.onChange("improvement")}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="improvement" className="text-sm">{t('suggestion')}</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="bug"
                        value="bug"
                        checked={field.value === "bug"}
                        onChange={() => field.onChange("bug")}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="bug" className="text-sm">{t('bug')}</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="other"
                        value="other"
                        checked={field.value === "other"}
                        onChange={() => field.onChange("other")}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                      />
                      <Label htmlFor="other" className="text-sm">{t('other')}</Label>
                    </div>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Campo de sugestão com formatação e contador */}
          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium">
                  {t('feedback')} <span className="text-red-500">*</span>
                </FormLabel>
                <div className="relative">
                  <FormControl>
                    <Textarea
                      ref={textareaRef}
                      placeholder={t('feedbackPlaceholder')}
                      className="resize-none min-h-[160px] pr-16"
                      name={field.name}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={handleMessageChange}
                    />
                  </FormControl>
                  <div className="absolute bottom-2 right-2 text-gray-500 text-xs">
                    {messageLength}/1000
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Telefone de contato */}
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium">{t('contactPhone')}</FormLabel>
                <div className="flex">
                  <div className="w-[120px] mr-2">
                    <SimpleCountrySelect 
                      value={countryCode} 
                      onChange={handleCountryCodeChange} 
                    />
                  </div>
                  <FormControl>
                    <Input
                      type="tel"
                      placeholder={t('contactPhonePlaceholder')}
                      value={field.value ? field.value.replace(/^\+\d+[_A-Z]*\s?/, '') : ''} // Remove o código do país do valor exibido
                      onChange={(e) => {
                        try {
                          const phoneNumber = e.target.value;
                          const formattedCode = countryCode.split('_')[0]; // Remover sufixos internos
                          field.onChange(`${formattedCode} ${phoneNumber}`);
                        } catch (error) {
                          console.error('Erro ao atualizar número de telefone:', error);
                        }
                      }}
                      name={field.name}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                </div>
              </FormItem>
            )}
          />

          {/* Adicionar arquivo */}
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              className="w-full flex items-center justify-center gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileVideo2 className="h-5 w-5" />
              {t('addMediaFile')}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/jpeg,image/png,image/gif,video/mp4,video/webm"
              />
            </Button>

            {/* Exibir arquivo selecionado */}
            {selectedFile && (
              <div className="mt-2 text-sm py-1 px-2 bg-gray-50 rounded border flex justify-between items-center">
                <span className="truncate max-w-[280px]">{selectedFile.name}</span>
                <button 
                  type="button" 
                  className="text-gray-500 hover:text-gray-700 p-1"
                  onClick={clearSelectedFile}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Botões de ação */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="rounded-md"
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md"
            >
              {isSubmitting ? t('saving') : t('sendComment')}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}