import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './use-auth';
import { apiRequest, isRubotSessionExpiredError } from '@/lib/queryClient';
import { useToast } from './use-toast';
import { useSessionExpiration } from '@/lib/SessionExpirationContext';

/**
 * Hook para interação com a API Boltapi
 * Fornece métodos para acessar todos os endpoints da API através do servidor Express
 */
export function useBoltApi() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { handleSessionExpired } = useSessionExpiration();

  /**
   * Verifica se o usuário está autenticado e tem campanha selecionada
   * @returns True se o usuário está pronto para usar a API, falso caso contrário
   */
  const isReady = () => {
    if (!user) {
      toast({
        title: "Erro",
        description: "Usuário não está autenticado",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };
  
  /**
   * Handler genérico para erros da API
   * Verifica se o erro é de sessão expirada e redireciona para a página apropriada
   */
  const handleApiError = (error: Error, customTitle?: string) => {
    console.log("Tratando erro da API:", error);
    
    // Verificar explicitamente o nome do erro ou a propriedade name (usado no backend e nas nossas classes personalizadas)
    if (error.name === 'AuthenticationError') {
      console.warn("Erro de autenticação explícito detectado pelo nome da classe:", error);
      handleSessionExpired();
      return;
    }
    
    // Verificar mensagens de erros específicas no novo formato padronizado
    if (error.message.includes('SESSION_EXPIRED') || 
        error.message.includes('UNAUTHORIZED') ||
        error.message.includes('"error":"SESSION_EXPIRED"') ||
        error.message.includes('"error":"UNAUTHORIZED"')) {
      console.warn("Erro de autenticação explícito detectado no formato padronizado:", error);
      handleSessionExpired();
      return;
    }
    
    // Usar a função utilitária para verificar com base em palavras-chave para compatibilidade
    if (isRubotSessionExpiredError(error)) {
      console.warn("Erro de sessão expirada detectado por padrões de texto:", error.message);
      handleSessionExpired();
      return;
    }
    
    // Para outros erros, mostrar toast normalmente
    toast({
      title: customTitle || "Erro na operação",
      description: error.message,
      variant: "destructive",
    });
  };

  /**
   * Lista todas as campanhas disponíveis
   */
  const useCampanhas = () => {
    return useQuery({
      queryKey: ['/api/boltapi/campanhas'],
      enabled: !!user,
    });
  };

  /**
   * Lista uma campanha específica pelo GUID
   */
  const useCampanhaById = (campanhaGuid: string) => {
    return useQuery({
      queryKey: ['/api/boltapi/campanhas', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
    });
  };

  /**
   * Lista todos os usuários
   */
  const useUsuarios = () => {
    return useQuery({
      queryKey: ['/api/boltapi/usuarios'],
      enabled: !!user,
    });
  };

  /**
   * Busca usuários com parâmetros
   */
  const useUsuariosSearch = () => {
    return useMutation({
      mutationFn: async (params: any) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", '/api/boltapi/usuarios/buscar', params);
        return await res.json();
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao buscar usuários");
      }
    });
  };

  /**
   * Lista usuários por campanha
   */
  const useUsuariosByCampanha = (campanhaGuid: string) => {
    return useQuery({
      queryKey: ['/api/boltapi/usuarios/campanha', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
    });
  };

  /**
   * Lista tags de uma campanha
   */
  const useTags = (campanhaGuid: string) => {
    return useQuery({
      queryKey: ['/api/boltapi/tags', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
    });
  };

  /**
   * Lista departamentos
   */
  const useDepartamentos = () => {
    return useQuery({
      queryKey: ['/api/boltapi/departamentos'],
      enabled: !!user,
    });
  };

  /**
   * Lista contatos de uma campanha
   */
  const useContatos = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/contatos/${campanhaGuid}`, params);
        return await res.json();
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao listar contatos");
      }
    });
  };

  /**
   * Atualiza dados de um contato
   */
  const useAtualizaContato = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/contatos/${campanhaGuid}/atualizar`, params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Contato atualizado com sucesso",
        });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao atualizar contato");
      }
    });
  };

  /**
   * Assume um atendimento da fila
   */
  const useAssumirFila = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/atendimentos/fila/${campanhaGuid}`, params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Atendimento da fila assumido com sucesso",
        });
        // Invalidar a lista de contatos para recarregar
        queryClient.invalidateQueries({ queryKey: ['/api/users', user?.id, 'contacts'] });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao assumir fila");
      }
    });
  };

  /**
   * Assume um atendimento específico
   */
  const useAssumirAtendimento = () => {
    return useMutation({
      mutationFn: async (params: any) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", '/api/boltapi/atendimentos/assumir', params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Atendimento assumido com sucesso",
        });
        // Invalidar a lista de contatos para recarregar
        queryClient.invalidateQueries({ queryKey: ['/api/users', user?.id, 'contacts'] });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao assumir atendimento");
      }
    });
  };

  /**
   * Encerra um atendimento
   */
  const useEncerrarAtendimento = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/atendimentos/encerrar/${campanhaGuid}`, params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Atendimento encerrado com sucesso",
        });
        // Invalidar a lista de contatos para recarregar
        queryClient.invalidateQueries({ queryKey: ['/api/users', user?.id, 'contacts'] });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao encerrar atendimento");
      }
    });
  };

  /**
   * Transfere um atendimento para outro atendente
   */
  const useAlterarAtendente = () => {
    return useMutation({
      mutationFn: async (params: any) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", '/api/boltapi/atendimentos/transferir', params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Atendimento transferido com sucesso",
        });
        // Invalidar a lista de contatos para recarregar
        queryClient.invalidateQueries({ queryKey: ['/api/users', user?.id, 'contacts'] });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao transferir atendimento");
      }
    });
  };

  /**
   * Estende o horário de atendimento de um chat
   */
  const useEstenderHorarioAtendimento = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/atendimentos/estender/${campanhaGuid}`, params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Horário de atendimento estendido com sucesso",
        });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao estender horário");
      }
    });
  };

  /**
   * Atualiza a campanha do usuário de chat
   */
  const useAtualizaCampanhaUsuarioChat = (campanhaGuid: string) => {
    return useQuery({
      queryKey: ['/api/boltapi/usuario/campanha', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
    });
  };

  /**
   * Lista respostas rápidas para uma campanha
   */
  const useRespostasRapidas = (campanhaGuid: string) => {
    return useQuery({
      queryKey: ['/api/boltapi/mensagens/rapidas', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
    });
  };

  /**
   * Lista modelos de mensagens para uma campanha
   */
  const useModelosMensagens = (campanhaGuid: string) => {
    return useQuery({
      queryKey: ['/api/boltapi/mensagens/modelos', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
    });
  };

  /**
   * Lista mensagens de uma conversa
   */
  const useListaMensagens = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/mensagens/listar/${campanhaGuid}`, params);
        return await res.json();
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao listar mensagens");
      }
    });
  };

  /**
   * Envia uma pesquisa de satisfação para um contato
   */
  const useEnviarPesquisaSatisfacao = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/pesquisa-satisfacao/${campanhaGuid}`, params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Pesquisa de satisfação enviada com sucesso",
        });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao enviar pesquisa");
      }
    });
  };

  /**
   * Envia uma mensagem usando um template
   */
  const useEnviarMensagemTemplate = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/mensagens/template/${campanhaGuid}`, params);
        return await res.json();
      },
      onSuccess: () => {
        toast({
          title: "Sucesso",
          description: "Mensagem enviada com sucesso",
        });
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao enviar mensagem");
      }
    });
  };

  /**
   * Marca mensagens como visualizadas
   */
  const useMarcarVisualizado = () => {
    return useMutation({
      mutationFn: async ({ campanhaGuid, params }: { campanhaGuid: string, params: any }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        const res = await apiRequest("POST", `/api/boltapi/mensagens/visualizar/${campanhaGuid}`, params);
        return await res.json();
      },
      onError: (error: Error) => {
        handleApiError(error, "Erro ao marcar como visualizado");
      }
    });
  };

  /**
   * Atualiza o status do usuário (Online/Ocupado)
   */
  const useUpdateUserStatus = () => {
    return useMutation({
      mutationFn: async ({ userId, status }: { userId: string, status: number }) => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        
        console.log(`useBoltApi - Iniciando atualização de status - userId: ${userId}, status: ${status}`);
        
        try {
          const res = await apiRequest("POST", `/api/boltapi/usuario/${userId}/status`, { status });
          
          if (!res.ok) {
            const errorData = await res.text();
            console.error('Erro na resposta da API de status:', {
              status: res.status,
              statusText: res.statusText,
              body: errorData
            });
            throw new Error(`Falha na atualização de status (${res.status}): ${errorData || res.statusText}`);
          }
          
          // Se é 204 No Content, retornar sucesso sem dados
          if (res.status === 204) {
            console.log('API de status retornou 204 No Content - considerado sucesso');
            return { success: true, message: "Status atualizado com sucesso" };
          }
          
          // Ler o conteúdo da resposta (só pode ser lido uma vez)
          const text = await res.text();
          
          // Se não há conteúdo, retornar sucesso
          if (!text || text.trim() === '') {
            console.log('API de status retornou resposta vazia - considerado sucesso');
            return { success: true, message: "Status atualizado com sucesso" };
          }
          
          // Tentar parsear JSON apenas se houver conteúdo
          try {
            const data = JSON.parse(text);
            console.log('Resposta da API de status:', data);
            return data;
          } catch (parseError) {
            // Se não conseguir parsear JSON, mas a resposta foi ok (200), considerar sucesso
            // Isso trata o caso onde a API não retorna JSON válido mas a atualização foi bem-sucedida
            if (res.status === 200) {
              console.log('Resposta da API de status não é JSON válido, mas status é 200 - considerado sucesso');
              return { success: true, message: "Status atualizado com sucesso" };
            }
            throw new Error(`Resposta inválida da API de status: ${text}`);
          }
        } catch (error) {
          console.error('Exceção ao atualizar status:', error);
          throw error;
        }
      },
      onSuccess: () => {
        // Removido toast aqui pois já mostramos uma mensagem no componente
        console.log('Status atualizado com sucesso');
      },
      onError: (error: Error) => {
        console.error('Erro na mutation de status:', error);
        // Verificar se é erro de sessão expirada mesmo que não mostre toast
        handleApiError(error);
      }
    });
  };

  /**
   * Executa o logoff na API RuBOT
   */
  const useLogoffApi = () => {
    return useMutation({
      mutationFn: async () => {
        if (!isReady()) throw new Error("Não está pronto para usar a API");
        
        console.log(`useBoltApi - Executando logoff RuBOT API`);
        
        try {
          const res = await apiRequest("GET", `/api/boltapi/logoff`);
          
          if (!res.ok) {
            const errorData = await res.text();
            console.error('Erro na resposta da API de logoff:', {
              status: res.status,
              statusText: res.statusText,
              body: errorData
            });
            throw new Error(`Falha no logoff RuBOT (${res.status}): ${errorData || res.statusText}`);
          }
          
          // Se é 204 No Content, retornar sucesso sem dados
          if (res.status === 204) {
            console.log('API de logoff retornou 204 No Content - considerado sucesso');
            return { success: true, message: "Logoff realizado com sucesso" };
          }
          
          // Ler o conteúdo da resposta (só pode ser lido uma vez)
          const text = await res.text();
          
          // Se não há conteúdo, retornar sucesso
          if (!text || text.trim() === '') {
            console.log('API de logoff retornou resposta vazia - considerado sucesso');
            return { success: true, message: "Logoff realizado com sucesso" };
          }
          
          // Tentar parsear JSON apenas se houver conteúdo
          try {
            const data = JSON.parse(text);
            console.log('Resposta da API de logoff:', data);
            return data;
          } catch (parseError) {
            // Se não conseguir parsear JSON, mas a resposta foi ok (200), considerar sucesso
            // Isso trata o caso onde a API não retorna JSON válido mas o logoff foi bem-sucedido
            if (res.status === 200) {
              console.log('Resposta da API de logoff não é JSON válido, mas status é 200 - considerado sucesso');
              return { success: true, message: "Logoff realizado com sucesso" };
            }
            throw new Error(`Resposta inválida da API de logoff: ${text}`);
          }
        } catch (error) {
          console.error('Exceção ao executar logoff:', error);
          throw error;
        }
      },
      onError: (error: Error) => {
        console.error('Erro na mutation de logoff:', error);
        // Para o logoff, não queremos redirecionar para a página de sessão expirada
        // apenas exibir um aviso
        toast({
          title: "Aviso",
          description: "Não foi possível realizar o logoff completo, mas o logout local foi realizado",
          variant: "default",
        });
      }
    });
  };

  /**
   * Busca contagem de tickets por status para uma campanha
   * Retorna os totais de conversas em cada estado (em atendimento, fila, encerrados, bot, grupo)
   * A atualização ocorre quando: campanha muda, status muda, ou via WebSocket
   */
  const useTicketsCount = (campanhaGuid?: string) => {
    return useQuery({
      queryKey: ['/api/tickets/count', campanhaGuid],
      enabled: !!user && !!campanhaGuid,
      staleTime: 60000, // Considera dados frescos por 1 minuto
    });
  };

  // Retorna todos os hooks disponíveis para uso na aplicação
  return {
    useCampanhas,
    useCampanhaById,
    useUsuarios,
    useUsuariosSearch,
    useUsuariosByCampanha,
    useTags,
    useDepartamentos,
    useContatos,
    useAtualizaContato,
    useAssumirFila,
    useAssumirAtendimento,
    useEncerrarAtendimento,
    useAlterarAtendente,
    useEstenderHorarioAtendimento,
    useAtualizaCampanhaUsuarioChat,
    useRespostasRapidas,
    useModelosMensagens,
    useListaMensagens,
    useEnviarPesquisaSatisfacao,
    useEnviarMensagemTemplate,
    useMarcarVisualizado,
    useUpdateUserStatus,
    useLogoffApi,
    useTicketsCount,
  };
}