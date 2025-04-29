import React, { useState, useRef } from 'react';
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
import { Bold, Italic, Underline, SmilePlus, Paperclip, RefreshCw } from 'lucide-react';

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

// Lista de emojis comum para uso rápido
const commonEmojis = [
  '😀', '😂', '😊', '🙏', '👍', '👎', '❤️', '🎉', '🔥', '⚡', 
  '⭐', '✅', '❌', '⚠️', '💡', '📝', '🚀', '💪', '👏', '🤔'
];

export default function FeedbackDialogReact19({ open, onOpenChange }: FeedbackDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      title: '',
      type: 'improvement',
      description: '',
      email: '',
    },
  });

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
    form.setValue('description', newText, { shouldValidate: true });
    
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
    
    form.setValue('description', newText, { shouldValidate: true });
    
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

  const onSubmit = async (data: FeedbackFormValues) => {
    setIsSubmitting(true);
    try {
      // Usar FormData para enviar dados multipart com arquivo
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('type', data.type);
      formData.append('description', data.description);
      if (data.email) formData.append('email', data.email);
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
        title: t('feedbackSent') || 'Feedback enviado com sucesso!',
        description: t('feedbackSentDescription') || 'Obrigado por nos ajudar a melhorar o Boltdesk.',
      });
      
      // Limpar o formulário após o envio bem-sucedido
      form.reset();
      clearSelectedFile();
      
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

          {/* Descrição detalhada com formatação */}
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('description') || 'Descrição'}</FormLabel>
                
                {/* Barra de formatação */}
                <div className="flex items-center space-x-2 mb-2 border border-input rounded-md p-1.5 bg-background">
                  <button 
                    type="button" 
                    className="p-1 hover:bg-muted rounded" 
                    onClick={() => applyStyle('bold')}
                    title="Negrito"
                  >
                    <Bold className="h-4 w-4" />
                  </button>
                  <button 
                    type="button" 
                    className="p-1 hover:bg-muted rounded" 
                    onClick={() => applyStyle('italic')}
                    title="Itálico"
                  >
                    <Italic className="h-4 w-4" />
                  </button>
                  <button 
                    type="button" 
                    className="p-1 hover:bg-muted rounded" 
                    onClick={() => applyStyle('underline')}
                    title="Sublinhado"
                  >
                    <Underline className="h-4 w-4" />
                  </button>
                  <div className="relative">
                    <button 
                      type="button" 
                      className="p-1 hover:bg-muted rounded" 
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      title="Inserir emoji"
                    >
                      <SmilePlus className="h-4 w-4" />
                    </button>
                    
                    {/* Seletor de emojis simples */}
                    {showEmojiPicker && (
                      <div className="absolute top-8 left-0 z-10 bg-background border border-input rounded-md p-2 shadow-md">
                        <div className="grid grid-cols-5 gap-1 max-w-[200px]">
                          {commonEmojis.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              className="text-lg hover:bg-muted rounded p-1"
                              onClick={() => insertEmoji(emoji)}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Separador */}
                  <div className="h-5 w-px bg-border mx-1"></div>
                  
                  {/* Input de arquivo */}
                  <div className="relative">
                    <button
                      type="button"
                      className="p-1 hover:bg-muted rounded flex items-center"
                      onClick={() => fileInputRef.current?.click()}
                      title="Anexar arquivo"
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/jpeg,image/png,image/gif,video/mp4,video/webm"
                    />
                  </div>
                </div>
                
                {/* Exibir arquivo selecionado */}
                {selectedFile && (
                  <div className="text-sm py-1 px-2 mb-2 bg-muted/50 rounded border border-border flex justify-between items-center">
                    <span className="truncate max-w-[220px]">{selectedFile.name}</span>
                    <button 
                      type="button" 
                      className="text-destructive hover:text-destructive/80 p-1"
                      onClick={clearSelectedFile}
                    >
                      ✕
                    </button>
                  </div>
                )}
                
                <FormControl>
                  <Textarea
                    ref={textareaRef}
                    placeholder={t('feedbackDescriptionPlaceholder') || "Descreva detalhadamente seu feedback..."}
                    className="resize-y min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
                
                {/* Ajuda de formatação */}
                <p className="text-xs text-muted-foreground mt-1">
                  Use <strong>**texto**</strong> para negrito, <em>*texto*</em> para itálico e <u>__texto__</u> para sublinhado.
                </p>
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
              {isSubmitting ? (
                <span className="flex items-center gap-1">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  {t('sending') || 'Enviando...'}
                </span>
              ) : (
                t('send') || 'Enviar'
              )}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}