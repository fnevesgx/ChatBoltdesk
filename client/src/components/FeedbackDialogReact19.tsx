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

// Esquema de validação
const feedbackSchema = z.object({
  subject: z.string().min(1, {
    message: 'Por favor, selecione um assunto.',
  }),
  message: z.string().min(10, {
    message: 'A sugestão deve ter pelo menos 10 caracteres.',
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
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
        title: 'Feedback enviado com sucesso!',
        description: 'Obrigado por nos ajudar a melhorar o Boltdesk.',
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
        title: 'Erro ao enviar feedback',
        description: 'Ocorreu um erro ao enviar seu feedback. Por favor, tente novamente.',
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
      title="Como podemos melhorar?"
      description={
        <div className="text-base text-gray-700">
          <p>Descreva abaixo as suas sugestões de melhoria.</p>
          <p className="mt-1">
            Se precisar resolver um problema específico, acesse a{' '}
            <a href="#" className="text-blue-600 hover:underline">Central de Ajuda</a>{' '}
            ou entre em contato com o nosso{' '}
            <a href="#" className="text-blue-600 hover:underline">Suporte</a>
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
                  Assunto <span className="text-red-500">*</span>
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
                      <Label htmlFor="feature" className="text-sm">Sugestão de funcionalidade</Label>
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
                      <Label htmlFor="improvement" className="text-sm">Melhoria em funcionalidade existente</Label>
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
                      <Label htmlFor="bug" className="text-sm">Problema técnico</Label>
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
                      <Label htmlFor="other" className="text-sm">Outro</Label>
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
                  Sugestão <span className="text-red-500">*</span>
                </FormLabel>
                <div className="relative">
                  <FormControl>
                    <Textarea
                      ref={textareaRef}
                      placeholder="Nos dê o seu feedback, por favor."
                      className="resize-none min-h-[160px] pr-16"
                      name={field.name}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={handleMessageChange}
                    />
                  </FormControl>
                  <div className="absolute bottom-2 right-2 text-gray-500 text-xs">
                    {messageLength}/255
                  </div>
                </div>
                
                {/* Barra de formatação */}
                <div className="flex items-center mt-1 border-t border-gray-200 pt-2">
                  <button 
                    type="button" 
                    className="p-1 text-gray-600 hover:bg-gray-100 rounded" 
                    onClick={() => applyStyle('bold')}
                    title="Negrito"
                  >
                    <Bold className="h-5 w-5" />
                  </button>
                  <button 
                    type="button" 
                    className="p-1 text-gray-600 hover:bg-gray-100 rounded" 
                    onClick={() => applyStyle('italic')}
                    title="Itálico"
                  >
                    <Italic className="h-5 w-5" />
                  </button>
                  <button 
                    type="button" 
                    className="p-1 text-gray-600 hover:bg-gray-100 rounded" 
                    onClick={() => applyStyle('underline')}
                    title="Sublinhado"
                  >
                    <Underline className="h-5 w-5" />
                  </button>
                  <div className="relative">
                    <button 
                      type="button" 
                      className="p-1 text-gray-600 hover:bg-gray-100 rounded" 
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      title="Inserir emoji"
                    >
                      <SmilePlus className="h-5 w-5" />
                    </button>
                    
                    {/* Seletor de emojis simples */}
                    {showEmojiPicker && (
                      <div className="absolute top-8 left-0 z-10 bg-white border border-gray-200 rounded-md p-2 shadow-md">
                        <div className="grid grid-cols-5 gap-1">
                          {commonEmojis.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              className="text-lg hover:bg-gray-100 rounded p-1"
                              onClick={() => insertEmoji(emoji)}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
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
                <FormLabel className="font-medium">Telefone de contato</FormLabel>
                <div className="flex">
                  <FormControl>
                    <div className="relative">
                      <Input
                        type="tel"
                        placeholder="Informe o número de telefone"
                        className="pl-16"
                        value={field.value}
                        onChange={field.onChange}
                        name={field.name}
                        onBlur={field.onBlur}
                      />
                      <div className="absolute left-0 top-0 bottom-0 flex items-center px-3 border-r border-gray-200">
                        <span className="flex items-center gap-1">
                          <img 
                            src="https://flagcdn.com/w20/br.png" 
                            alt="Brasil" 
                            className="h-4 w-6"
                          />
                        </span>
                      </div>
                    </div>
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
              Adicione um vídeo ou uma captura de tela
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
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md"
            >
              {isSubmitting ? 'Enviando...' : 'Enviar comentário'}
            </Button>
          </div>
        </form>
      </Form>
    </React19Dialog>
  );
}