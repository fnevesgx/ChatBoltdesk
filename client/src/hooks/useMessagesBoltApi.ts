import { useState, useCallback } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useBoltApi } from './useBoltApi';
import { useToast } from './use-toast';

/**
 * Hook personalizado para gerenciar mensagens usando a API Boltapi
 * @param campanhaGuid GUID da campanha
 * @param contactId ID do contato
 * @returns Funções e dados para gerenciar mensagens
 */
export function useMessagesBoltApi(campanhaGuid: string, contactId: string | number) {
  const [isLoading, setIsLoading] = useState(false);
  const { useListaMensagens, useMarcarVisualizado, useEnviarMensagemTemplate } = useBoltApi();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Para listar mensagens
  const listaMensagensMutation = useListaMensagens();

  // Para marcar mensagens como visualizadas
  const marcarVisualizadoMutation = useMarcarVisualizado();

  // Para enviar mensagens com template
  const enviarMensagemMutation = useEnviarMensagemTemplate();

  /**
   * Busca as mensagens de um contato com paginação
   */
  const messages = useInfiniteQuery({
    queryKey: ['/api/boltapi/mensagens', campanhaGuid, contactId],
    queryFn: async ({ pageParam = null }) => {
      if (!campanhaGuid || !contactId) {
        return { messages: [], nextCursor: null };
      }

      setIsLoading(true);
      try {
        const params = {
          contactId: contactId.toString(),
          cursor: pageParam,
          limit: 20, // Número de mensagens por página
        };

        const data = await listaMensagensMutation.mutateAsync({
          campanhaGuid,
          params,
        });

        // Processar a resposta da API para extrair as mensagens e o cursor para a próxima página
        const formattedMessages = formatMessages(data);
        
        // Marcar as mensagens como visualizadas
        try {
          await marcarVisualizadoMutation.mutateAsync({
            campanhaGuid,
            params: {
              contactId: contactId.toString(),
            },
          });
        } catch (error) {
          console.error('Erro ao marcar mensagens como visualizadas:', error);
        }

        return {
          messages: formattedMessages,
          nextCursor: data.nextCursor || null,
        };
      } catch (error) {
        console.error('Erro ao buscar mensagens:', error);
        toast({
          title: 'Erro ao carregar mensagens',
          description: 'Não foi possível obter as mensagens da conversa.',
          variant: 'destructive',
        });
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    getPreviousPageParam: (firstPage) => firstPage.prevCursor,
    enabled: !!campanhaGuid && !!contactId,
    refetchInterval: 10000, // Refetch a cada 10 segundos para mensagens novas
  });

  /**
   * Envia uma mensagem para o contato
   */
  const sendMessage = useCallback(async (content: string, messageType: string = 'text') => {
    if (!campanhaGuid || !contactId) {
      toast({
        title: 'Erro ao enviar mensagem',
        description: 'Campanha ou contato não selecionado.',
        variant: 'destructive',
      });
      return false;
    }

    setIsLoading(true);
    try {
      // Parâmetros para enviar a mensagem
      const params = {
        contactId: contactId.toString(),
        content,
        type: messageType,
      };

      await enviarMensagemMutation.mutateAsync({
        campanhaGuid,
        params,
      });

      // Atualizar a lista de mensagens para mostrar a nova mensagem
      queryClient.invalidateQueries({ 
        queryKey: ['/api/boltapi/mensagens', campanhaGuid, contactId] 
      });

      return true;
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast({
        title: 'Erro ao enviar mensagem',
        description: 'Não foi possível enviar a mensagem.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [campanhaGuid, contactId, enviarMensagemMutation, queryClient, toast]);

  /**
   * Formata as mensagens recebidas da API para o formato usado pelo app
   * @param data Dados recebidos da API
   * @returns Mensagens formatadas
   */
  const formatMessages = (data: any) => {
    // Esta função deve ser adaptada com base no formato exato da resposta da API
    // Aqui está uma implementação básica assumindo uma estrutura
    if (!data || !data.mensagens) {
      return [];
    }

    return data.mensagens.map((msg: any) => ({
      id: msg.id || msg.messageId || `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      sender: {
        id: msg.senderUserId || 'system',
        name: msg.senderName || 'Sistema',
        isUser: msg.isFromUser || false,
      },
      content: {
        text: msg.text || msg.content || '',
        type: msg.type || 'text',
        mediaUrl: msg.mediaUrl || null,
        timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
      },
      status: msg.status || 'sent',
      replyTo: msg.replyToId ? {
        id: msg.replyToId,
        text: msg.replyToText || '',
      } : null,
    }));
  };

  return {
    messages,
    sendMessage,
    isLoading,
    isLoadingInitial: messages.isLoading,
    isError: messages.isError,
    error: messages.error,
    fetchNextPage: messages.fetchNextPage,
    isFetchingNextPage: messages.isFetchingNextPage,
    hasNextPage: messages.hasNextPage,
    refetch: messages.refetch,
  };
}