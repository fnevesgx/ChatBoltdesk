import { useState, useEffect, useCallback, useRef } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { Message } from "@shared/schema";
import {
  webSocketService,
  WebSocketEventType,
  WebSocketMessage,
  AuthMessage,
  WebSocketError,
  ConnectionError,
  AuthenticationError,
  MessageError,
} from "@/lib/websocket";
import { log } from "@/lib/utils";
import { useSessionExpiration } from "@/lib/SessionExpirationContext";

interface SendMessageOptions {
  content?: string;
  mediaUrl?: string;
  mediaType?: "image" | "audio" | "file";
  replyToId?: number;
}

interface NewMessageData {
  message: Message;
}

interface TranscriptionData {
  message: Message;
  transcription: string;
}

const useChat = (currentUserId: string | null, contactId?: number | null) => {
  const queryClient = useQueryClient();
  const { handleSessionExpired } = useSessionExpiration();

  // Inicializar conexão WebSocket quando o componente for montado
  useEffect(() => {
    if (!currentUserId) return;

    try {
      // Iniciar WebSocket e autenticar o usuário (UUID)
      webSocketService.init(currentUserId);
    } catch (error: unknown) {
      if (error instanceof AuthenticationError) {
        log("Erro de autenticação WebSocket:", error.message);
        // Verificar se o erro é realmente de autenticação e não um falso positivo
        if (error.message !== "auth_success") {
          handleSessionExpired();
        }
      } else if (error instanceof ConnectionError) {
        log("Erro de conexão WebSocket:", error.message);
      } else {
        log("Erro desconhecido ao inicializar WebSocket:", error);
      }
    }

    // Limpar conexão quando o componente for desmontado
    return () => {
      webSocketService.disconnect();
    };
  }, [currentUserId, handleSessionExpired]);

  // Configurar handlers para eventos WebSocket
  const handleNewMessage = useCallback(
    (data: NewMessageData) => {
      if (data.message) {
        log("Nova mensagem recebida via WebSocket:", data.message);

        // Atualizar a query cache para mostrar as mensagens recebidas em tempo real
        queryClient.invalidateQueries({
          queryKey: ["messages", currentUserId, contactId],
        });
      }
    },
    [queryClient, currentUserId, contactId],
  );

  const handleTranscriptionComplete = useCallback(
    (data: TranscriptionData) => {
      if (data.message && data.transcription) {
        log("Transcrição completada via WebSocket:", data);

        // Atualizar a query cache para mostrar a transcrição
        queryClient.invalidateQueries({
          queryKey: ["messages", currentUserId, contactId],
        });
      }
    },
    [queryClient, currentUserId, contactId],
  );

  const handleWebhookNotification = useCallback(
    (data: any) => {
      log("Notificação webhook recebida via WebSocket:", data);

      // Invalidar a lista de contatos para atualizar a sidebar
      queryClient.invalidateQueries({
        queryKey: [`/api/users/${currentUserId}/contacts`],
      });

      // Invalidar TODAS as queries de mensagens para garantir que todos os chats sejam atualizados
      // não apenas o contato ativo
      queryClient.invalidateQueries({
        queryKey: ["messages"],
      });

      log("Queries invalidadas: lista de contatos e todas as mensagens");
    },
    [queryClient, currentUserId],
  );

  // Registrar handlers para eventos WebSocket
  useEffect(() => {
    if (!currentUserId) return;

    try {
      // Registrar handlers para eventos WebSocket
      webSocketService.on("new_message", handleNewMessage);
      webSocketService.on("message_sent", handleNewMessage);
      webSocketService.on(
        "transcription_complete",
        handleTranscriptionComplete,
      );
      webSocketService.on("webhook_notification", handleWebhookNotification);
    } catch (error: unknown) {
      if (error instanceof MessageError) {
        log("Erro ao processar mensagem WebSocket:", error.message);
      } else {
        log("Erro desconhecido ao registrar handlers WebSocket:", error);
      }
    }

    return () => {
      // Remover handlers quando o componente for desmontado
      webSocketService.off("new_message", handleNewMessage);
      webSocketService.off("message_sent", handleNewMessage);
      webSocketService.off(
        "transcription_complete",
        handleTranscriptionComplete,
      );
      webSocketService.off("webhook_notification", handleWebhookNotification);
    };
  }, [currentUserId, contactId, handleNewMessage, handleTranscriptionComplete, handleWebhookNotification]);

  // Armazenar a página atual para o lazy loading
  const [messagesPerPage] = useState<number>(20);

  // Fetch messages between current user and contact with lazy loading
  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
  } = useInfiniteQuery({
    queryKey: ["messages", currentUserId, contactId],
    enabled: !!currentUserId && !!contactId,
    queryFn: async ({ pageParam = 1 }) => {
      const res = await fetch(
        `/api/messages?senderId=${currentUserId}&receiverId=${contactId}&page=${pageParam}&limit=${messagesPerPage}`,
      );
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("UNAUTHORIZED");
        }
        throw new Error("Failed to fetch messages");
      }
      const data = await res.json();
      return {
        messages: data,
        nextPage: data.length === messagesPerPage ? pageParam + 1 : undefined,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    staleTime: 10000, // 10 segundos para considerar os dados obsoletos
  });

  // Observar erros 401 e redirecionar para sessão expirada
  useEffect(() => {
    if (error) {
      console.error("Erro ao carregar mensagens:", error);
      if (error.message?.includes("UNAUTHORIZED")) {
        console.log(
          "Erro 401 detectado na carga de mensagens, redirecionando para tela de sessão expirada",
        );
        handleSessionExpired();
      }
    }
  }, [error, handleSessionExpired]);

  // Unir as mensagens de todas as páginas em um único array
  const messages = data?.pages.flatMap((page) => page.messages) || [];

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const response = await fetch("/api/sendmessages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messageData),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("UNAUTHORIZED");
        }
        throw new Error("Failed to send message");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["messages", currentUserId, contactId],
      });
    },
    onError: (error: any) => {
      console.error("Erro ao enviar mensagem:", error);
      if (error.message?.includes("UNAUTHORIZED")) {
        console.log(
          "Erro 401 detectado no envio de mensagem, redirecionando para tela de sessão expirada",
        );
        handleSessionExpired();
      }
    },
  });

  // Mark message as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: number) => {
      const response = await fetch(`/api/messages/${messageId}/read`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("UNAUTHORIZED");
        }
        throw new Error("Failed to mark message as read");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["messages", currentUserId, contactId],
      });
    },
    onError: (error: any) => {
      console.error("Erro ao marcar mensagem como lida:", error);
      if (error.message?.includes("UNAUTHORIZED")) {
        console.log(
          "Erro 401 detectado ao marcar mensagem como lida, redirecionando para tela de sessão expirada",
        );
        handleSessionExpired();
      }
    },
  });

  // Transcribe audio message mutation
  const transcribeAudioMutation = useMutation({
    mutationFn: async ({
      messageId,
      audioBlob,
    }: {
      messageId: number;
      audioBlob: Blob;
    }) => {
      const formData = new FormData();
      formData.append("audio", audioBlob);

      const response = await fetch(`/api/messages/${messageId}/transcribe`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        // Verificar se o erro é devido à transcrição desativada para o cliente
        if (response.status === 403) {
          const errorData = await response.json();
          if (errorData.enabledForClient === false) {
            // Transcrição desativada para este cliente - apenas logar a info mas não tratar como erro
            log("Transcrição de áudio desativada para este cliente", "info");
            return { transcriptionEnabled: false, message: errorData.message };
          }
        }
        if (response.status === 401) {
          throw new Error("UNAUTHORIZED");
        }
        throw new Error("Failed to transcribe audio");
      }

      return response.json();
    },
    onSuccess: (data) => {
      // Se a transcrição estiver desativada, ainda assim atualizamos a query para refletir o estado atual
      if (data && !data.transcriptionEnabled) {
        log("Audio transcription is disabled for this client", "info");
      }
      queryClient.invalidateQueries({
        queryKey: ["messages", currentUserId, contactId],
      });
    },
    onError: (error: any) => {
      console.error("Erro ao transcrever áudio:", error);
      if (error.message?.includes("UNAUTHORIZED")) {
        console.log(
          "Erro 401 detectado ao transcrever áudio, redirecionando para tela de sessão expirada",
        );
        handleSessionExpired();
      }
    },
  });

  // Send message functions
  const sendMessage = async (options: SendMessageOptions) => {
    if (!contactId) return null;

    try {
      const messageData = {
        senderId: currentUserId,
        receiverId: contactId,
        content: options.content || "",
        mediaUrl: options.mediaUrl || null,
        mediaType: options.mediaType || null,
        replyToId: options.replyToId || null,
        transcription: null,
        timestamp: new Date().toISOString(), // Enviar como string ISO
        isRead: false,
      };

      console.log("Sending message data:", messageData);

      return await sendMessageMutation.mutateAsync(messageData);
    } catch (error) {
      console.error("Error sending message:", error);
      return null;
    }
  };

  const sendTextMessage = async (options: {
    content: string;
    replyToId?: number;
  }) => {
    return sendMessage({
      content: options.content,
      replyToId: options.replyToId,
    });
  };

  const sendImageMessage = async (options: {
    mediaUrl: string;
    replyToId?: number;
  }) => {
    return sendMessage({
      mediaUrl: options.mediaUrl,
      mediaType: "image",
      replyToId: options.replyToId,
    });
  };

  const sendAudioMessage = async (options: {
    mediaUrl: string;
    replyToId?: number;
  }) => {
    return sendMessage({
      mediaUrl: options.mediaUrl,
      mediaType: "audio",
      replyToId: options.replyToId,
    });
  };

  const markMessageAsRead = (messageId: number) => {
    markAsReadMutation.mutate(messageId);
  };

  const transcribeAudioMessage = (messageId: number, audioBlob: Blob) => {
    transcribeAudioMutation.mutate({ messageId, audioBlob });
  };

  // Determinar se temos um erro de API - quando há erro na consulta de mensagens e não temos mensagens carregadas
  const apiError =
    isError && (!data || data.pages.length === 0) && messages.length === 0;

  return {
    messages,
    isLoading,
    isError,
    apiError,
    isFetchingMore: isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    sendMessage: sendTextMessage,
    sendImageMessage,
    sendAudioMessage,
    markMessageAsRead,
    transcribeAudioMessage,
    isTranscribing: transcribeAudioMutation.isPending,
  };
};

export default useChat;
