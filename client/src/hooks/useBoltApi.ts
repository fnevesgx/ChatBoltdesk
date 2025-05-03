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
    if (isRubotSessionExpiredError(error)) {
      // Se for erro de sessão expirada, redirecionar para a página de sessão expirada
      handleSessionExpired();
    } else {
      // Para outros erros, mostrar toast normalmente
      toast({
        title: customTitle || "Erro na operação",
        description: error.message,
        variant: "destructive",
      });
    }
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
        toast({
          title: "Erro ao listar contatos",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao atualizar contato",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao assumir fila",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao assumir atendimento",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao encerrar atendimento",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao transferir atendimento",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao estender horário",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao listar mensagens",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao enviar pesquisa",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao enviar mensagem",
          description: error.message,
          variant: "destructive",
        });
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
        toast({
          title: "Erro ao marcar como visualizado",
          description: error.message,
          variant: "destructive",
        });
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
          
          const data = await res.json();
          console.log('Resposta da API de status:', data);
          return data;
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
        // Removido toast aqui pois já mostramos uma mensagem no componente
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
          
          const data = await res.json();
          console.log('Resposta da API de logoff:', data);
          return data;
        } catch (error) {
          console.error('Exceção ao executar logoff:', error);
          throw error;
        }
      },
      onError: (error: Error) => {
        console.error('Erro na mutation de logoff:', error);
        toast({
          title: "Aviso",
          description: "Não foi possível realizar o logoff completo na API RuBOT, mas o logout local foi realizado",
          variant: "default",
        });
      }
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
  };
}