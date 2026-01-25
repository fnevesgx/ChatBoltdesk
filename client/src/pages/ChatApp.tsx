import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  useQuery,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useLocation } from "wouter";
import ContactsList from "@/components/ContactsList";
import ChatPanel from "@/components/ChatPanel";
import ContactDetails from "@/components/ContactDetails";
import AppSettings from "@/components/AppSettings";
import { ConversationSidebar } from "@/components/ConversationSidebar";
import ApiOfflineAlert from "@/components/ApiOfflineAlert";
import { User, Message, Tag, Campanha } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import useMobileView from "@/hooks/useMobileView";
import useChat from "@/hooks/useChat";
import { useAuth } from "@/hooks/use-auth";
import { useBoltApi } from "@/hooks/useBoltApi";
import { useLanguageContext } from "@/lib/LanguageContext";
import { useTheme } from "next-themes";
import {
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  MessagesSquare,
  CheckSquare,
  Clock as ClockIcon,
  RefreshCw,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useSessionExpiration } from "@/lib/SessionExpirationContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  webSocketService,
  WebSocketError,
  ConnectionError,
  AuthenticationError,
  MessageError,
} from "@/lib/websocket";
import { VERSION } from "@/lib/version";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { CampanhaSelector } from "@/components/CampanhaSelector";
import { ServerSidebar } from "@/components/ServerSidebar";

const defaultUser: User = {
  id: 1,
  rubotUserId: null,
  username: "john",
  password: "",
  fullName: "John Doe",
  nickname: null,
  avatar:
    "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
  status: "Available",
  phone: "+1 (555) 123-4567",
  countryCode: null,
  email: "john.doe@example.com",
  company: "ACME Inc.",
  location: "New York, NY",
  source: "Web",
  enableAudioTranscription: true,
  clientSettings: { language: "pt-BR", maxAudioLength: 60 },
  metadata: null,
};

const ChatApp: React.FC = () => {
  const { toast } = useToast();
  const { isMobile, activeMobilePanel, setActiveMobilePanel } = useMobileView();
  const { t, language, setLanguage } = useLanguageContext();
  const { theme, setTheme } = useTheme();
  const { logoutMutation, user } = useAuth();
  const { handleSessionExpired } = useSessionExpiration();
  const [location, navigate] = useLocation();
  const { useTicketsCount } = useBoltApi();

  // Importar tipo ContactStatus do componente ContactsList
  type ContactStatus =
    | "inProgress"
    | "closed"
    | "queue"
    | "all"
    | "bot"
    | "group";

  const [currentUser, setCurrentUser] = useState<User>(defaultUser);
  const [activeContact, setActiveContact] = useState<User | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [showDetailsPanel, setShowDetailsPanel] = useState<boolean>(false); // Inicialmente oculto no desktop
  const [selectedCampanha, _setSelectedCampanha] = useState<Campanha | null>(
    null,
  );
  const [isAssuming, setIsAssuming] = useState<boolean>(false); // Estado para assumir atendimento
  const queryClient = useQueryClient();

  // Helper para obter UUID do usuário (obrigatório)
  const getUserUuid = (user: User): string => {
    if (!user.rubotUserId) {
      throw new Error("Usuário sem UUID válido. Faça login novamente.");
    }
    return user.rubotUserId;
  };
  const [activeContactStatus, setActiveContactStatus] =
    useState<ContactStatus>("inProgress"); // Status default: em atendimento
  const [contactSearchTerm, setContactSearchTerm] = useState<string>("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState<string>("");

  // Ref para rastrear se a mudança de status veio de handleStatusChange (evita loops)
  const statusChangeFromHandler = useRef(false);
  // Ref para rastrear se já foi inicializado (evita atualizar URL na primeira carga)
  const isInitialized = useRef(false);

  // Debounce para termo de busca - aguarda 500ms após parar de digitar
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(contactSearchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [contactSearchTerm]);

  // Removido o estado showChatFilterMenu pois usaremos o menu da barra lateral

  // Extrair parâmetro de status da URL quando a location mudar
  useEffect(() => {
    // Se a mudança veio de handleStatusChange, ignorar (já foi atualizado)
    if (statusChangeFromHandler.current) {
      statusChangeFromHandler.current = false;
      return;
    }

    const urlParams = new URLSearchParams(location.split("?")[1] || "");
    const statusParam = urlParams.get("status");

    // Lista completa de status válidos
    const validStatuses: ContactStatus[] = [
      "all",
      "inProgress",
      "closed",
      "queue",
      "bot",
      "group",
    ];

    if (statusParam && validStatuses.includes(statusParam as ContactStatus)) {
      setActiveContactStatus(statusParam as ContactStatus);
      console.log(`Status alterado para: ${statusParam} (via URL)`);
    } else if (!statusParam && !isInitialized.current) {
      // Na primeira carga, se não houver parâmetro na URL, atualizar para refletir o status padrão
      isInitialized.current = true;
      statusChangeFromHandler.current = true; // Marcar para evitar loop
      navigate(`/?status=inProgress`, { replace: true });
    } else {
      isInitialized.current = true;
    }
  }, [location, navigate]); // Adiciona navigate nas dependências

  // Função para lidar com mudança de status que pode ser passada para componentes filhos
  function handleStatusChange(status: ContactStatus) {
    // Só atualizar se o status for diferente do atual (evita loops)
    if (status !== activeContactStatus) {
      // Marcar que a mudança veio desta função
      statusChangeFromHandler.current = true;

      setActiveContactStatus(status);

      // Atualizar a URL para refletir o novo status
      navigate(`/?status=${status}`, {
        replace: true, // Substitui a entrada atual no histórico de navegação
      });

      console.log(`Status alterado para: ${status} (via função)`);
    }
  }

  const {
    messages,
    sendMessage,
    sendImageMessage,
    sendAudioMessage,
    markMessageAsRead,
    isLoading: messagesLoading,
    isFetchingMore,
    hasNextPage,
    fetchNextPage,
    apiError,
  } = useChat(
    currentUser.rubotUserId ? getUserUuid(currentUser) : null,
    activeContact?.id,
  );

  // Mapeia nossos status internos para os status da API
  const mapStatusToApiStatus = (status: ContactStatus): string => {
    switch (status) {
      case "inProgress":
        return "A"; // A = Em atendimento (status_ticket=A)
      case "closed":
        return "F"; // F = Finalizados/Encerrados (status_ticket=F)
      case "queue":
        return "I"; // I = Fila (queue_ticket=S)
      case "bot":
        return "B"; // B = Bot (bot_status=S)
      case "group":
        return "S"; // S = Grupo (group_ticket=S)
      case "all":
        return "T"; // T = Todos os contatos
      default:
        return "A";
    }
  };

  // Fetch contacts for current user based on status with infinite scroll (30 per page)
  const CONTACTS_PER_PAGE = 30;
  const apiStatus = mapStatusToApiStatus(activeContactStatus);

  // Log para debug
  console.log(
    `[ChatApp] Status: ${activeContactStatus} -> apiStatus: ${apiStatus}`,
  );

  const {
    data: contactsData,
    isLoading: contactsLoading,
    error: contactsError,
    isFetching: contactsFetching,
    isFetchingNextPage: contactsFetchingMore,
    hasNextPage: contactsHasNextPage,
    fetchNextPage: fetchNextContactsPage,
  } = useInfiniteQuery({
    queryKey: [
      "/api/users",
      currentUser.rubotUserId,
      "contacts",
      apiStatus,
      debouncedSearchTerm,
    ],
    queryFn: async ({ pageParam = 0 }) => {
      const userUuid = getUserUuid(currentUser);
      let contactsUrl = `/api/users/${userUuid}/contacts?status=${apiStatus}&Skip=${pageParam}&Count=${CONTACTS_PER_PAGE}`;
      if (debouncedSearchTerm) {
        contactsUrl += `&search_contacts=${encodeURIComponent(debouncedSearchTerm)}`;
      }
      console.log(`[ChatApp] Fazendo fetch para: ${contactsUrl}`);
      const response = await fetch(contactsUrl, { credentials: "include" });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      return {
        contacts: data as User[],
        nextSkip:
          data.length === CONTACTS_PER_PAGE
            ? pageParam + CONTACTS_PER_PAGE
            : undefined,
      };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextSkip,
    enabled: !!currentUser.rubotUserId,
    staleTime: 0,
    refetchOnMount: true,
  });

  // Flatten all pages of contacts into a single array
  const contacts = useMemo(() => {
    if (!contactsData?.pages) return [];
    return contactsData.pages.flatMap((page) => page.contacts);
  }, [contactsData]);

  // Verificar se houve erro 401 na requisição de contatos
  useEffect(() => {
    if (contactsError) {
      console.error("Erro ao carregar contatos:", contactsError);
      // Verificar se é um erro de autenticação
      if (
        contactsError.message?.includes("UNAUTHORIZED") ||
        contactsError.message?.includes("401")
      ) {
        console.log(
          "Erro 401 detectado, redirecionando para tela de sessão expirada",
        );
        handleSessionExpired();
      }
    }
  }, [contactsError, handleSessionExpired]);
  console.log("Contacts fetched:", contacts);

  // Fetch tags for active contact
  // const { data: contactTags = [], error: contactTagsError } = useQuery<Tag[]>({
  //   queryKey: [`/api/contacts/${activeContact?.id}/tags`],
  //   enabled: !!activeContact?.id
  // });

  // // Verificar se houve erro 401 na requisição de tags
  // useEffect(() => {
  //   if (contactTagsError) {
  //     console.error("Erro ao carregar tags:", contactTagsError);
  //     if (contactTagsError.message?.includes('UNAUTHORIZED') ||
  //         contactTagsError.message?.includes('401')) {
  //       console.log("Erro 401 detectado, redirecionando para tela de sessão expirada");
  //       handleSessionExpired();
  //     }
  //   }
  // }, [contactTagsError, handleSessionExpired]);

  // Fetch tickets count from API for sidebar indicators
  const campanhaGuid =
    currentUser.rubotAuth?.campanhaAtual?.EncurtadorURLGUID ||
    currentUser.rubotAuth?.campanhas?.[0]?.EncurtadorURLGUID;
  const { data: ticketsCount } = useTicketsCount(campanhaGuid) as {
    data?: {
      allConversationsCount?: string;
      inServiceCount?: string;
      queueCount?: string;
      closedCount?: string;
      botConversationsCount?: string;
      groupConversationsCount?: string;
    };
  };

  //Add tags to active contact object
  const activeContactWithTags = useMemo(() => {
    if (!activeContact) return null;
    return { ...activeContact, tags: [] as { id: number; name: string; color: string; createdAt: Date | null; userId: number; }[] };
  }, [activeContact]);

  // Atualizar o usuário atual com as informações do usuário autenticado
  // E inicializar WebSocket somente se o usuário estiver autenticado
  useEffect(() => {
    if (user) {
      // Já que agora o usuário vem integrado do servidor (incluindo dados do RuBOT se disponível)
      setCurrentUser((current) => ({
        ...current,
        ...user,
      }));

      // Verificar se é um usuário do sistema
      console.log("Usuário autenticado:", user.username);

      // Podemos acessar outros dados do usuário diretamente também
      if (user.source === "RuBOT") {
        console.log("Usuário autenticado via RuBOT API");

        // Log das campanhas disponíveis
        if (user.rubotAuth?.campanhas) {
          console.log("Campanhas disponíveis:", user.rubotAuth.campanhas);
        }
      } else {
        console.log("Usuário autenticado localmente");
      }

      // Inicializar o WebSocket apenas se o usuário estiver autenticado
      // Usar apenas rubotUserId (UUID obrigatório)
      if (user.rubotUserId) {
        try {
          const userUuid = getUserUuid(user);
          console.log("Inicializando WebSocket para o usuário", userUuid);
          webSocketService.init(userUuid, userUuid);
        } catch (error: unknown) {
          if (error instanceof AuthenticationError) {
            console.error("Erro de autenticação WebSocket:", error.message);
            handleSessionExpired();
          } else if (error instanceof ConnectionError) {
            console.error("Erro de conexão WebSocket:", error.message);
            toast({
              title: "Erro de conexão",
              description:
                "Não foi possível conectar ao servidor. Tentando reconectar...",
              variant: "destructive",
            });
          } else if (error instanceof MessageError) {
            console.error("Erro de mensagem WebSocket:", error.message);
            toast({
              title: "Erro de comunicação",
              description: "Houve um problema na comunicação com o servidor.",
              variant: "destructive",
            });
          } else {
            console.error("Erro desconhecido ao inicializar WebSocket:", error);
            toast({
              title: "Erro inesperado",
              description:
                "Ocorreu um erro inesperado. Por favor, tente novamente.",
              variant: "destructive",
            });
          }
        }
      }
    }
  }, [user, handleSessionExpired, toast]);

  // Removemos o efeito que selecionava automaticamente o primeiro contato
  // Agora o usuário deve escolher manualmente um contato na lista

  const handleSendMessage = async (content: string) => {
    if (!activeContact) return;

    try {
      // Verificar se estamos respondendo a uma mensagem do bot RuBOT
      let isRuBOTResponse = false;
      let campaignGuid = "";

      if (replyToMessage) {
        // Verificar se a mensagem tem metadados
        try {
          // Metadados são armazenados como JSON string
          if (replyToMessage.metadata) {
            const metadata = JSON.parse(replyToMessage.metadata);
            // Verificar se é uma mensagem do RuBOT
            if (
              metadata.source === "webhook" &&
              metadata.externalSystem === "RuBOT"
            ) {
              isRuBOTResponse = true;
              campaignGuid = metadata.campanhaGuid || "";
              console.log(
                `Respondendo a uma mensagem do RuBOT, campanhaGuid: ${campaignGuid}`,
              );
            }
          }
        } catch (e) {
          console.warn("Erro ao analisar metadados da mensagem:", e);
        }
      }

      // Enviar a mensagem normalmente através do sistema de chat
      const sentMessage = await sendMessage({
        content,
        replyToId: replyToMessage?.id,
      });

      // Se for uma resposta ao RuBOT, enviar para o endpoint de resposta
      if (isRuBOTResponse && replyToMessage && sentMessage) {
        try {
          // Enviar para o endpoint de resposta
          const response = await fetch("/api/webhook/response", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messageId: replyToMessage.id, // ID da mensagem do bot que estamos respondendo
              content: content, // Texto da resposta
              campaignGuid: campaignGuid, // Identificador da campanha
            }),
          });

          if (!response.ok) {
            console.warn(
              "Resposta enviada para o chat, mas falhou ao enviar para o sistema RuBOT",
            );
          } else {
            console.log("Resposta enviada com sucesso para o sistema RuBOT");
          }
        } catch (error) {
          console.error("Erro ao enviar resposta para o webhook:", error);
        }
      }

      // Clear reply state after sending
      if (replyToMessage) {
        setReplyToMessage(null);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Failed to send message",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  };

  const handleSendImage = async (file: File) => {
    if (!activeContact) return;

    try {
      // In a real app, you'd upload the file to a server first
      // Here we just create a local URL
      const imageUrl = URL.createObjectURL(file);

      await sendImageMessage({
        mediaUrl: imageUrl,
        replyToId: replyToMessage?.id,
      });

      if (replyToMessage) {
        setReplyToMessage(null);
      }
    } catch (error) {
      console.error("Error sending image:", error);
      toast({
        title: "Failed to send image",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  };

  const handleSendAudio = async (audioBlob: Blob) => {
    if (!activeContact) return;

    try {
      // In a real app, you'd upload the file to a server first
      // Here we just create a local URL
      const audioUrl = URL.createObjectURL(audioBlob);

      // Send the audio message and get the message object back
      const sentMessage = await sendAudioMessage({
        mediaUrl: audioUrl,
        replyToId: replyToMessage?.id,
      });

      // If the message was sent successfully, verificar se o receptor tem transcrição ativada
      if (sentMessage && sentMessage.id) {
        // Verificamos se o receptor (cliente) tem a transcrição ativada
        if (activeContact.enableAudioTranscription) {
          // We need a slight delay to ensure the message is fully processed
          setTimeout(() => {
            // Create a FormData object to send the audio file
            const formData = new FormData();
            formData.append("audio", audioBlob);

            toast({
              title: t("transcribingAudio"),
              description: t("audioProcessing"),
            });

            // Send the transcription request
            fetch(`/api/messages/${sentMessage.id}/transcribe`, {
              method: "POST",
              body: formData,
            })
              .then(async (response) => {
                if (response.ok) {
                  toast({
                    title: t("audioTranscribed"),
                    description: t("transcriptionSuccess"),
                  });
                } else {
                  // Se o erro for porque a transcrição está desativada (403), não mostrar erro
                  if (response.status === 403) {
                    const data = await response.json();
                    if (data.enabledForClient === false) {
                      console.info(
                        "Transcrição de áudio desativada para este cliente",
                      );
                      return;
                    }
                  }

                  toast({
                    title: t("transcriptionError"),
                    description: t("transcriptionFailed"),
                    variant: "destructive",
                  });
                }
              })
              .catch((err) => {
                console.error("Erro ao transcrever áudio:", err);
                toast({
                  title: t("transcriptionError"),
                  description: t("transcriptionFailed"),
                  variant: "destructive",
                });
              });
          }, 500);
        } else {
          console.info(
            "Transcrição de áudio não disponível para este contato/cliente",
          );
        }
      }

      if (replyToMessage) {
        setReplyToMessage(null);
      }
    } catch (error) {
      toast({
        title: t("sendAudioFailed"),
        description: t("tryAgainLater"),
        variant: "destructive",
      });
    }
  };

  const handleSelectContact = (contact: User) => {
    setActiveContact(contact);
    
    // Invalidar mensagens do contato para forçar refetch com dados atualizados
    if (currentUser?.rubotUserId) {
      queryClient.invalidateQueries({
        queryKey: ["messages", getUserUuid(currentUser), contact.id],
      });
    }
    
    if (isMobile) {
      setActiveMobilePanel("chat");
    }
  };

  const handleShowProfile = () => {
    if (isMobile) {
      setActiveMobilePanel("profile");
    } else {
      setShowDetailsPanel(!showDetailsPanel);
    }
  };

  const handleBackToContacts = () => {
    if (isMobile) {
      // Se showChatFilterMenu for true, voltar para o menu de filtros
      // Caso contrário, voltar para a lista de contatos
      setActiveMobilePanel("contacts");
    }
  };

  const handleBackFromProfile = () => {
    if (isMobile) {
      setActiveMobilePanel("chat");
    }
  };

  const handleReplyToMessage = (message: Message) => {
    setReplyToMessage(message);
  };

  const handleCancelReply = () => {
    setReplyToMessage(null);
  };

  // Removida função duplicada handleStatusChange, usando a implementação definida acima

  // Função para gerenciar a mudança de campanha
  const setSelectedCampanha = async (campanha: Campanha | null) => {
    try {
      // Atualizar o estado com a nova campanha
      _setSelectedCampanha(campanha);

      // Limpar o contato ativo para forçar a recarga
      setActiveContact(null);

      // Obter UUID do usuário uma única vez
      const userUuid = getUserUuid(currentUser);

      // Invalidar todas as queries para forçar a recarga dos dados
      await queryClient.invalidateQueries({
        queryKey: [`/api/users/${userUuid}/contacts`],
      });

      // Especificar o GUID da campanha como parâmetro para a API
      // Isso será usado no backend para filtrar os contatos por campanha
      const campanhaGuid = campanha?.EncurtadorURLGUID || null;

      // Atualizar a campanha selecionada, se o usuário estiver autenticado via RuBOT
      if (user?.rubotAuth) {
        // Atualizar o user local com a nova campanha
        const updatedUser = { ...user };

        if (updatedUser.rubotAuth) {
          updatedUser.rubotAuth = {
            ...updatedUser.rubotAuth,
            campanhaAtual: campanha || undefined,
          };

          setCurrentUser(updatedUser);
        }

        // Atualizar a sessão via API (opcional, depende do backend)
        try {
          await fetch("/api/user/campanha", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ campanhaGuid }),
          });
        } catch (error) {
          console.error("Erro ao atualizar campanha na sessão:", error);
        }
      }

      // Força a recarga dos contatos
      queryClient.refetchQueries({
        queryKey: [`/api/users/${userUuid}/contacts`],
      });

      // Invalidar e recarregar a contagem de tickets para a nova campanha
      await queryClient.invalidateQueries({
        queryKey: ["/api/tickets/count"],
      });

      return true;
    } catch (error) {
      console.error("Erro ao mudar de campanha:", error);
      // Ignorar erros de rede/conexão silenciosamente (reconexões automáticas)
      const errorMessage = (error as Error)?.message || "";
      // Ignorar erros sem mensagem ou erros de rede
      if (
        !errorMessage ||
        errorMessage.includes("Network") ||
        errorMessage.includes("Failed to fetch") ||
        errorMessage.includes("connection") ||
        errorMessage.includes("ECONNREFUSED") ||
        errorMessage.includes("timeout")
      ) {
        console.warn(
          "Erro de conexão ignorado (reconexão automática):",
          errorMessage || "sem mensagem",
        );
        return false;
      }
      toast({
        title: t("connectionError"),
        description: t("errorLoadingContacts"),
        variant: "destructive",
      });
      return false;
    }
  };

  // Função para assumir atendimento
  const handleAssumir = async () => {
    if (!activeContact || !selectedCampanha || !currentUser.rubotUserId) {
      toast({
        title: "Erro",
        description: "Dados insuficientes para assumir o atendimento.",
        variant: "destructive",
      });
      return;
    }

    setIsAssuming(true);
    try {
      // Extrair dados do contato
      let contactMetadata: any = {};
      if (activeContact.metadata) {
        try {
          contactMetadata = JSON.parse(activeContact.metadata);
        } catch (e) {
          console.error("Erro ao parsear metadata do contato:", e);
        }
      }

      const requestBody = {
        CampanhaGuid: selectedCampanha.EncurtadorURLGUID,
        ContatoNumero: activeContact.phone || contactMetadata.numero || "",
        UsuarioGuid: currentUser.rubotUserId,
      };

      console.log("[handleAssumir] Enviando requisição:", requestBody);

      const response = await fetch("/api/boltapi/atendimentos/assumir", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const result = await response.json();
      console.log("[handleAssumir] Resposta:", result);

      toast({
        title: "Atendimento assumido",
        description: "Você agora é o responsável por este atendimento.",
      });

      // Atualizar o contato ativo com o novo atendente
      if (activeContact.metadata) {
        const updatedMetadata = {
          ...contactMetadata,
          idAtendente: currentUser.rubotUserId,
          nomeAtendente: currentUser.fullName || currentUser.username,
        };
        setActiveContact({
          ...activeContact,
          metadata: JSON.stringify(updatedMetadata),
        });
      }

      // Invalidar queries para recarregar dados
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser.rubotUserId, "contacts"] });
    } catch (error) {
      console.error("Erro ao assumir atendimento:", error);
      toast({
        title: "Erro ao assumir",
        description: (error as Error).message || "Não foi possível assumir o atendimento.",
        variant: "destructive",
      });
    } finally {
      setIsAssuming(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Limpar dados locais e WebSocket
      webSocketService.disconnect();

      // Chamar a API de logout
      await logoutMutation.mutateAsync();

      // Limpar qualquer cache ou dados locais
      localStorage.removeItem("theme");
      localStorage.removeItem("language");
      localStorage.removeItem("boltdesk_campanha_atual");
      sessionStorage.clear();

      // Redirecionar para a página de login
      toast({
        title: t("logoutSuccess"),
        description: t("logoutSuccessDesc"),
      });

      navigate("/auth");
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      toast({
        title: t("logoutError"),
        description: t("logoutErrorDesc"),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="h-screen flex bg-background text-foreground">
      <div className="flex-1 flex flex-col">
        {/* Header - fixed at top on all devices */}
        <header className="bg-card shadow-sm p-3 flex items-center justify-between z-10">
          <div className="flex items-center space-x-2">
            {isMobile && (
              <button
                onClick={() => setActiveMobilePanel("contacts")}
                className="text-foreground focus:outline-none"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </button>
            )}

            {/* Logo Boltdesk */}
            <div className="flex items-center">
              <img
                src="/assets/boltdesk-logo.png"
                alt="Boltdesk Logo"
                className="h-8 sm:h-10"
              />
            </div>
          </div>

          {/* Seletor de Campanhas - centralizado */}
          <div className="flex-1 flex justify-center">
            {user?.rubotAuth?.campanhas && (
              <CampanhaSelector
                campanhas={user.rubotAuth.campanhas}
                selectedCampanha={selectedCampanha}
                onChange={setSelectedCampanha}
              />
            )}
          </div>

          <div className="flex items-center space-x-3">
            {/* Controles de tema e idioma */}
            <div className="hidden sm:flex items-center space-x-2">
              {/* Switch de tema (sol/lua) */}
              <div className="flex items-center bg-muted rounded-full p-1">
                <span
                  className={`inline-flex p-1 ${theme === "light" ? "text-primary" : "text-muted-foreground"}`}
                >
                  <Sun size={14} />
                </span>
                <Switch
                  checked={theme === "dark"}
                  onCheckedChange={(checked: boolean) =>
                    setTheme(checked ? "dark" : "light")
                  }
                  className="mx-1 h-5 w-9"
                />
                <span
                  className={`inline-flex p-1 ${theme === "dark" ? "text-primary" : "text-muted-foreground"}`}
                >
                  <Moon size={14} />
                </span>
              </div>

              {/* Selector de idioma */}
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-[110px] h-8 text-xs">
                  <SelectValue
                    placeholder={language === "pt-BR" ? "Português" : "English"}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt-BR" className="text-xs">
                    Português
                  </SelectItem>
                  <SelectItem value="en-US" className="text-xs">
                    English
                  </SelectItem>
                  <SelectItem value="es-ES" className="text-xs">
                    Español
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Botões de configuração para mobile */}
            {isMobile && (
              <>
                <AppSettings />
                {/* Botão para exibir detalhes do perfil em telas móveis */}
                <button
                  onClick={() => setActiveMobilePanel("profile")}
                  className="text-foreground focus:outline-none"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </button>
              </>
            )}

            {/* Removido UserProfileMenu2 conforme solicitado */}
          </div>
        </header>

        {/* Main Container - Layout de três colunas */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column - Barra Lateral de Navegação de Conversas */}
          <div
            className={`${
              isMobile ? `hidden` : "w-56 relative"
            } bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col h-full`}
          >
            <ConversationSidebar
              onStatusChange={handleStatusChange}
              activeStatus={activeContactStatus}
              counts={{
                all: Number(ticketsCount?.allConversationsCount || 0),
                inProgress: Number(ticketsCount?.inServiceCount || 0),
                closed: Number(ticketsCount?.closedCount || 0),
                queue: Number(ticketsCount?.queueCount || 0),
                unassigned: 0,
                starred: 0,
                bot: Number(ticketsCount?.botConversationsCount || 0),
                group: Number(ticketsCount?.groupConversationsCount || 0),
              }}
              apiError={Boolean(apiError)}
            />
          </div>

          {/* Middle Column - Lista de Contatos */}
          <div
            className={`${
              isMobile
                ? `w-full absolute h-full z-20 transform transition-all duration-300 ease-in-out ${
                    activeMobilePanel === "contacts"
                      ? "translate-x-0 opacity-100"
                      : "-translate-x-full opacity-0"
                  }`
                : "w-72 lg:w-80 relative"
            } bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full`}
          >
            <div className="flex flex-col h-full">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h2 className="text-lg font-semibold flex-1">
                  {activeContactStatus === "all" && t("allConversations")}
                  {activeContactStatus === "inProgress" && t("inProgress")}
                  {activeContactStatus === "closed" && t("closed")}
                  {activeContactStatus === "queue" && t("queue")}
                </h2>
              </div>

              <ContactsList
                contacts={contacts}
                activeContact={activeContact}
                onSelectContact={handleSelectContact}
                currentUser={currentUser}
                isLoading={contactsLoading}
                activeStatus={activeContactStatus}
                isFetchingMore={contactsFetchingMore}
                hasNextPage={contactsHasNextPage}
                onLoadMore={fetchNextContactsPage}
                searchTerm={contactSearchTerm}
                onSearchChange={setContactSearchTerm}
              />
            </div>
          </div>

          {/* Right Column - Chat Panel e Contact Details */}
          <div className="flex-1 flex flex-col h-full bg-gray-100 dark:bg-gray-900">
            {activeContact ? (
              <div className="flex flex-col h-full overflow-hidden">
                {/* Barra superior do chat */}
                <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2 sm:p-3 flex justify-between items-center">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="md:hidden"
                      onClick={handleBackToContacts}
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <h2 className="font-medium truncate max-w-[150px] sm:max-w-[200px] md:max-w-none">
                      {activeContact.fullName || activeContact.username}
                    </h2>
                    {activeContact.metadata && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">
                        {JSON.parse(activeContact.metadata || "{}")
                          .ticketNumber || ""}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Botão Assumir - aparece quando o usuário não é o responsável */}
                    {(() => {
                      const metadata = activeContact.metadata ? JSON.parse(activeContact.metadata) : {};
                      const idAtendente = metadata.idAtendente || '';
                      const nomeAtendente = metadata.nomeAtendente || '';
                      const isOwner = !idAtendente || (currentUser.rubotUserId && currentUser.rubotUserId === idAtendente);
                      
                      if (!isOwner) {
                        return (
                          <>
                            <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">
                              Atend.: {nomeAtendente}
                            </span>
                            <Button
                              onClick={handleAssumir}
                              disabled={isAssuming}
                              size="sm"
                              className="bg-primary hover:bg-primary/90 text-white"
                            >
                              {isAssuming ? (
                                <>
                                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                  Assumindo...
                                </>
                              ) : (
                                'Assumir'
                              )}
                            </Button>
                          </>
                        );
                      }
                      return null;
                    })()}
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowDetailsPanel(!showDetailsPanel)}
                      className="hidden md:flex"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>
                </div>

                {/* Chat panel e painel de detalhes */}
                <div className="flex-1 flex overflow-hidden">
                  {/* Chat Panel */}
                  <div className="flex-1 overflow-hidden">
                    <ChatPanel
                      activeContact={activeContactWithTags}
                      messages={messages}
                      onSendMessage={handleSendMessage}
                      onSendImage={handleSendImage}
                      onSendAudio={handleSendAudio}
                      onShowProfile={handleShowProfile}
                      onBackToContacts={handleBackToContacts}
                      replyToMessage={replyToMessage}
                      onReplyToMessage={handleReplyToMessage}
                      onCancelReply={handleCancelReply}
                      currentUser={currentUser}
                      isLoading={messagesLoading}
                      isFetchingMore={isFetchingMore}
                      hasNextPage={hasNextPage}
                      onLoadMore={fetchNextPage}
                      showDetailsPanel={showDetailsPanel}
                      apiError={apiError}
                      hideHeader={true}
                      onAssumir={handleAssumir}
                      isAssuming={isAssuming}
                    />
                  </div>

                  {/* Contact Details */}
                  {showDetailsPanel && (
                    <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hidden md:block">
                      <ContactDetails
                        contact={activeContact}
                        onBack={() => setShowDetailsPanel(false)}
                        isMobile={false}
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                {apiError ? (
                  <ApiOfflineAlert
                    onRetry={() => {
                      handleStatusChange(activeContactStatus);
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full px-4">
                    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-8 max-w-md text-center">
                      <h2 className="text-2xl font-semibold mb-2 text-primary">
                        {t("selectContactTitle")}
                      </h2>
                      <p className="text-muted-foreground mb-6">
                        {t("selectContactDescription")}
                      </p>
                      {isMobile && (
                        <Button
                          onClick={() => setActiveMobilePanel("contacts")}
                          className="bg-primary hover:bg-primary/90"
                        >
                          {t("viewContacts")}
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatApp;
