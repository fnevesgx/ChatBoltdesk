import { useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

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
});

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

export default function FeedbackButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      title: '',
      type: 'improvement',
      description: '',
    },
  });

  // Função para lidar com o envio do formulário
  const onSubmit = async (data: FeedbackFormValues) => {
    setIsSubmitting(true);
    try {
      await apiRequest('POST', '/api/feedback', data);
      
      toast({
        title: 'Feedback enviado com sucesso!',
        description: 'Obrigado por nos ajudar a melhorar o Boltdesk.',
      });
      
      // Limpar o formulário após o envio bem-sucedido
      form.reset();
      
      // Fechar o formulário
      setIsOpen(false);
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
    <>
      {/* Botão flutuante */}
      <div 
        className="fixed bottom-5 right-5 z-50"
        style={{ transition: 'transform 0.3s ease' }}
      >
        <Button
          className="h-12 w-12 rounded-full bg-primary hover:bg-primary/90 shadow-lg"
          onClick={() => setIsOpen(true)}
        >
          <MessageSquare className="h-6 w-6" />
        </Button>
      </div>

      {/* Overlay do formulário de feedback */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Cabeçalho do formulário */}
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold">Enviar Feedback</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Corpo do formulário */}
            <div className="p-4">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {/* Campo de título */}
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Título</FormLabel>
                        <FormControl>
                          <Input placeholder="Resumo do seu feedback" {...field} />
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
                        <FormLabel>Tipo de Feedback</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-col space-y-1"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="bug" id="bug" />
                              <Label htmlFor="bug">Bug/Problema</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="feature" id="feature" />
                              <Label htmlFor="feature">Nova Funcionalidade</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="improvement" id="improvement" />
                              <Label htmlFor="improvement">Melhoria</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="other" id="other" />
                              <Label htmlFor="other">Outro</Label>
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
                        <FormLabel>Descrição</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Descreva detalhadamente seu feedback..."
                            className="resize-y min-h-[120px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Botões de ação */}
                  <div className="flex justify-end space-x-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsOpen(false)}
                      disabled={isSubmitting}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Enviando...' : 'Enviar Feedback'}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}