import { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useBoltApi } from './useBoltApi';
import { useToast } from './use-toast';
import { useAuth } from './use-auth';
import { useSessionExpiration } from '@/lib/SessionExpirationContext';

/**
 * Estados de filtragem para contatos
 */
export type ContactFilter = 'inProgress' | 'closed' | 'queue' | 'bot' | 'group' | 'all';

/**
 * Tipo para contatos formatados
 */
export interface FormattedContact {
  id: number;
  username: string;
  fullName: string;
  avatar: string | null;
  status: string;
  phone: string;
  email: string | null;
  company: string | null;
  location: string | null;
  source: string;
  enableAudioTranscription?: boolean;
  unreadCount: number;
  lastMessage: string;
  lastMessageType: string;
  lastMessageTime: Date;
  ticketNumber: string;
  metadata: string | null;
  tags?: string[];
}

/**
 * Hook para gerenciar contatos usando a Boltapi
 */
export function useContactsBoltApi(campanhaGuid: string) {
  const { user } = useAuth();
  const [filter, setFilter] = useState<ContactFilter>('inProgress');
  const [isLoading, setIsLoading] = useState(false);
  const [contacts, setContacts] = useState<FormattedContact[]>([]);
  const [counters, setCounters] = useState({
    inProgress: 0,
    closed: 0,
    queue: 0,
    total: 0
  });

  const { useContatos, useAssumirFila, useEncerrarAtendimento } = useBoltApi();
  const contactosMutation = useContatos();
  const assumirFilaMutation = useAssumirFila();
  const encerrarAtendimentoMutation = useEncerrarAtendimento();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { handleSessionExpired } = useSessionExpiration();
  
  /**
   * Handler genérico para erros da API
   * Verifica se o erro é de sessão expirada e redireciona para a página apropriada
   */
  const handleApiError = (error: Error, customTitle?: string, silent?: boolean) => {
    const errorMessage = error?.message || "Erro desconhecido";
    
    // Verificar se é erro de sessão expirada
    if (
      errorMessage.includes("sessão expirada") || 
      errorMessage.includes("session expired") || 
      errorMessage.includes("token inválido") ||
      errorMessage.includes("unauthorized") ||
      errorMessage.includes("401")
    ) {
      console.warn("Erro de sessão expirada detectado:", errorMessage);
      handleSessionExpired();
      return;
    }
    
    // Ignorar erros de rede/conexão silenciosamente (reconexões automáticas)
    if (
      silent ||
      errorMessage.includes("Network") ||
      errorMessage.includes("Failed to fetch") ||
      errorMessage.includes("connection") ||
      errorMessage.includes("ECONNREFUSED") ||
      errorMessage.includes("timeout")
    ) {
      console.warn("Erro de conexão ignorado (reconexão automática):", errorMessage);
      return;
    }
    
    // Se não for erro de sessão nem conexão, exibir toast com mensagem personalizada
    toast({
      title: customTitle || "Erro",
      description: errorMessage,
      variant: "destructive",
    });
  };

  /**
   * Busca os contatos baseado no filtro atual
   */
  const fetchContacts = useCallback(async (newFilter?: ContactFilter) => {
    if (!user || !campanhaGuid) return;
    
    const currentFilter = newFilter || filter;
    setIsLoading(true);
    
    try {
      // Mapear o filtro para os parâmetros da API
      const statusMap: Record<ContactFilter, string> = {
        inProgress: 'A', // Em atendimento
        closed: 'F',     // Encerrados  
        queue: 'I',      // Fila
        bot: 'B',        // Bot
        group: 'S',      // Grupo
        all: 'T'         // Todos
      };
      
      const statusParam = statusMap[currentFilter];
      const fila = currentFilter === 'queue' ? 'S' : 'N';
      const aba = currentFilter === 'queue' ? 'A' : statusParam;
      
      // Parâmetros para a API
      const params = {
        ClienteCodigo: user.rubotAuth?.clienteCodigo || '',
        EncurtadorURlGUID: campanhaGuid,
        EncurtadorURLCelular: '',
        UsuarioGUID: user.rubotAuth?.userGuid || '',
        UsuarioGUIDCollection: '',
        ClienteChatUtilizaNroAtendimento: 'S',
        UsuarioVisTodosContatoChat: 'S',
        MensagemTms: '',
        MensagemTmsScroll: '',
        domStatusAtendimento: aba,
        AtendimentoFila: fila,
        ContatoCodigo: '',
        MensagemCodigo: '',
      };
      
      // Fazer a requisição
      const result = await contactosMutation.mutateAsync({ campanhaGuid, params });
      
      // Processar os resultados
      if (result && Array.isArray(result)) {
        // Formatar os contatos para o formato usado pelo app
        const formattedContacts = result.map(formatContact);
        setContacts(formattedContacts);
        
        // Atualizar os contadores
        updateCounters(result);
      } else {
        setContacts([]);
        console.error("Formato inesperado na resposta da API:", result);
      }
    } catch (error) {
      console.error("Erro ao buscar contatos:", error);
      //handleApiError(error as Error, "Erro ao carregar contatos");
    } finally {
      setIsLoading(false);
    }
  }, [user, campanhaGuid, filter, contactosMutation, handleApiError]);

  /**
   * Atualiza os contadores de contatos
   */
  const updateCounters = (apiContacts: any[]) => {
    if (!Array.isArray(apiContacts)) return;
    
    const counts = {
      inProgress: 0,
      closed: 0,
      queue: 0,
      total: apiContacts.length
    };
    
    // Contar por status
    apiContacts.forEach(contact => {
      const status = contact.statusAtendimento || 'A';
      const isFila = contact.filaAtendimento === 'S';
      
      if (isFila) {
        counts.queue++;
      } else if (status === 'A') {
        counts.inProgress++;
      } else if (status === 'F') {
        counts.closed++;
      }
    });
    
    setCounters(counts);
  };

  /**
   * Formata um contato da API para o formato usado pelo app
   */
  const formatContact = (contact: any): FormattedContact => {
    // Determinar o tipo de mensagem
    let messageType = "text";
    let lastMessageContent = contact.lastMessage || "";

    switch (contact.lastType || contact.lastMessageType || "T") {
      case "A":
        messageType = "audio";
        lastMessageContent = "Áudio";
        break;
      case "I":
        messageType = "image";
        lastMessageContent = "Foto";
        break;
      case "V":
        messageType = "video";
        lastMessageContent = "Vídeo";
        break;
      case "O":
      case "F":
        messageType = "file";
        lastMessageContent = "Arquivo";
        break;
      case "C":
        messageType = "contact";
        lastMessageContent = "Contato";
        break;
      case "L":
        messageType = "location";
        lastMessageContent = "Localização";
        break;
      case "S":
        messageType = "sticker";
        lastMessageContent = "Figurinha";
        break;
      case "T":
      default:
        messageType = "text";
        lastMessageContent = contact.lastMessage || "";
    }

    // Determinar o status do contato baseado no statusAtendimento
    const statusMapping: Record<string, string> = {
      A: "inProgress", // Em atendimento
      F: "closed", // Encerrado
      I: "queue", // Fila
    };

    // Extrair o ticket number do nroAtendimento (formatando como AT-XXXXXX)
    let ticketNumber = "";
    if (contact.nroAtendimento) {
      // Remover espaços e formatar como AT-XXXXXX
      const cleanNumber = contact.nroAtendimento.replace(/\s+/g, "");
      ticketNumber = `AT-${cleanNumber}`;
    }

    // Mapear para o formato de contato do nosso sistema
    // Usamos phone (número do celular) como identificador único em vez de ID
    const phone = contact.celular || String(Date.now() + Math.floor(Math.random() * 1000));
    
    // Remove caracteres não numéricos do telefone para gerar um ID numérico
    const phoneNumeric = phone.replace(/\D/g, '');
    
    // Gera um ID numérico a partir do telefone, mantendo o máximo de dígitos possível 
    // dentro do limite de um número inteiro no JavaScript
    // Number.MAX_SAFE_INTEGER é 9007199254740991 (16 dígitos)
    // Então usamos no máximo os primeiros 15 dígitos para ficar seguro
    const numDigits = Math.min(phoneNumeric.length, 15);
    const phoneId = parseInt(phoneNumeric.substring(0, numDigits));
    
    return {
      id: phoneId, // ID gerado a partir do telefone completo
      username: phone || contact.title || "Unknown",
      fullName: contact.title || phone || "Unknown",
      avatar: contact.avatar || contact.image || null,
      status: statusMapping[contact.statusAtendimento || "A"] || "inProgress",
      phone,
      email: null,
      company: null,
      location: null,
      source: contact.origemContato || "WhatsApp",
      enableAudioTranscription: true,
      unreadCount: contact.lastCount || 0,
      lastMessage: lastMessageContent,
      lastMessageType: messageType,
      lastMessageTime: contact.lastMessageDate ? new Date(contact.lastMessageDate) : new Date(),
      ticketNumber,
      metadata: JSON.stringify({
        celular: phone,
        chatId: contact.chatId,
        campanhaGuid: campanhaGuid,
        externalSystem: "RuBOT",
      }),
      tags: contact.tags ? contact.tags.split(',').map((tag: string) => tag.trim()) : [],
    };
  };

  /**
   * Assume um contato da fila
   */
  const assumirFila = useCallback(async (contactId: string | number) => {
    if (!user || !campanhaGuid) {
      const error = new Error("Não foi possível assumir o atendimento. Verifique a conexão.");
      handleApiError(error, "Erro");
      return false;
    }

    setIsLoading(true);
    try {
      // Parâmetros para a API
      const params = {
        contactId: contactId.toString(),
        userGuid: user.rubotAuth?.userGuid || '',
      };

      // Fazer a requisição
      await assumirFilaMutation.mutateAsync({ campanhaGuid, params });

      // Atualizar a lista de contatos
      await fetchContacts();

      toast({
        title: "Sucesso",
        description: "Atendimento assumido com sucesso.",
      });

      return true;
    } catch (error) {
      console.error("Erro ao assumir atendimento:", error);
      handleApiError(error as Error, "Erro ao assumir atendimento");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user, campanhaGuid, assumirFilaMutation, fetchContacts, handleApiError, toast]);

  /**
   * Encerra um atendimento
   */
  const encerrarAtendimento = useCallback(async (contactId: string | number, motivo: string = '') => {
    if (!user || !campanhaGuid) {
      const error = new Error("Não foi possível encerrar o atendimento. Verifique a conexão.");
      handleApiError(error, "Erro");
      return false;
    }

    setIsLoading(true);
    try {
      // Parâmetros para a API
      const params = {
        contactId: contactId.toString(),
        userGuid: user.rubotAuth?.userGuid || '',
        motivo: motivo || 'Atendimento encerrado pelo operador',
      };

      // Fazer a requisição
      await encerrarAtendimentoMutation.mutateAsync({ campanhaGuid, params });

      // Atualizar a lista de contatos
      await fetchContacts();

      toast({
        title: "Sucesso",
        description: "Atendimento encerrado com sucesso.",
      });

      // Invalidar consultas relacionadas a este contato
      queryClient.invalidateQueries({ 
        queryKey: ['/api/boltapi/mensagens', campanhaGuid, contactId] 
      });

      return true;
    } catch (error) {
      console.error("Erro ao encerrar atendimento:", error);
      handleApiError(error as Error, "Erro ao encerrar atendimento");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user, campanhaGuid, encerrarAtendimentoMutation, fetchContacts, queryClient, handleApiError, toast]);

  /**
   * Altera o filtro atual e busca contatos de acordo
   */
  const changeFilter = useCallback((newFilter: ContactFilter) => {
    setFilter(newFilter);
    fetchContacts(newFilter);
  }, [fetchContacts]);

  return {
    filter,
    changeFilter,
    contacts,
    counters,
    isLoading,
    fetchContacts,
    assumirFila,
    encerrarAtendimento,
  };
}