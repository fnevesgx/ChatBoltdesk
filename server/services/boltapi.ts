import { User } from "@shared/schema";
import fetch from "node-fetch";
import { getUrlService } from "../auth";

/**
 * Serviço para consumir a API Boltapi.chat
 * Esta classe encapsula os métodos para interação com a API Boltapi conforme documentação YAML fornecida
 */
export class BoltApiService {
  private baseUrl: string;
  private headers: Record<string, string>;

  /**
   * @param url URL base da API (Ex: https://rubot.com.br)
   * @param token Token de autenticação para a API
   * @param userGuid GUID do usuário autenticado
   */
  constructor(
    url: string,
    private token: string,
    private userGuid: string,
  ) {
    // Para o endpoint de status do usuário usamos a URL base
    this.baseUrl = url;
    this.headers = {
      "Content-Type": "application/json",
      Authorization: `OAuth ${token}`, // Alterado para OAuth em vez de Bearer
    };
    console.log(`BoltApiService inicializado com URL base: ${this.baseUrl}`);
  }

  /**
   * Cria uma instância do serviço BoltApi a partir de um usuário autenticado no sistema
   * @param req Request do Express com hostname para determinar a URL base
   * @param user Usuário autenticado contendo dados de autenticação do RuBOT
   * @returns Instância do serviço BoltApiService
   */
  static fromUser(req: any, user: User): BoltApiService | null {
    if (!user.rubotAuth || !user.rubotAuth.token || !user.rubotAuth.userGuid) {
      console.error("Dados de autenticação RuBOT ausentes no usuário");
      return null;
    }

    // Determinar URL base com base no hostname
    const baseUrl = getUrlService(req.hostname);
    return new BoltApiService(
      baseUrl,
      user.rubotAuth.token,
      user.rubotAuth.userGuid,
    );
  }

  /**
   * Método genérico para fazer requisições à API
   * @param endpoint Endpoint da API (Ex: /ListaCampanhas)
   * @param method Método HTTP (Ex: GET, POST)
   * @param body Corpo da requisição (para métodos POST, PUT, etc)
   * @returns Resposta da API já convertida para JSON
   */
  private async request<T>(
    endpoint: string,
    method: "GET" | "POST" = "GET",
    body?: any,
    campanhaGuid?: string,
  ): Promise<T> {
    try {
      // Se temos um GUID de campanha, adicionar ao endpoint
      // Ajustamos para a URL base conforme YAML atualizado
      let url = this.baseUrl + endpoint;
      if (campanhaGuid && endpoint.includes("{&EncurtadorURLGUID}")) {
        url = url.replace("{&EncurtadorURLGUID}", campanhaGuid);
      }

      console.log(`[BoltApi] Fazendo requisição: ${method} ${url}`);
      if (body) {
        console.log(`[BoltApi] Body:`, JSON.stringify(body, null, 2));
      }
      console.log(`[BoltApi] Headers:`, JSON.stringify(this.headers, null, 2));

      // Gerar comando curl equivalente
      let curlCommand = `curl -X ${method} "${url}"`;

      // Adicionar headers
      Object.entries(this.headers).forEach(([key, value]) => {
        curlCommand += ` \\\n  -H "${key}: ${value}"`;
      });

      // Adicionar body se existir
      if (body && method !== "GET") {
        const bodyJson = JSON.stringify(body);
        curlCommand += ` \\\n  -d '${bodyJson}'`;
      }

      console.log(`\n[BoltApi] Comando curl equivalente:\n${curlCommand}\n`);

      // Fazer a requisição
      const response = await fetch(url, {
        method,
        headers: this.headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      console.log(
        `[BoltApi] Status da resposta: ${response.status} ${response.statusText}`,
      );

      // Verificar se a resposta foi bem-sucedida
      if (!response.ok) {
        const responseText = await response.text();
        console.error(`[BoltApi] Erro na resposta: ${responseText}`);
        
        // Verificar explicitamente se é um erro de autenticação 401 ou 403
        if (response.status === 401 || response.status === 403) {
          console.error(`[BoltApi] Erro de autenticação ${response.status} detectado`);
          const authError = new Error(`SESSION_EXPIRED: ${response.status} ${response.statusText} - ${responseText}`);
          authError.name = 'AuthenticationError';
          throw authError;
        }
        
        // Verificar se a resposta contém mensagens comuns de erro de autenticação
        const responseTextLower = responseText.toLowerCase();
        if (
          responseTextLower.includes('sessão expirada') || 
          responseTextLower.includes('session expired') ||
          responseTextLower.includes('token inválido') ||
          responseTextLower.includes('invalid token') ||
          responseTextLower.includes('unauthorized') ||
          responseTextLower.includes('não autorizado') ||
          responseTextLower.includes('acesso negado') ||
          responseTextLower.includes('access denied') ||
          responseTextLower.includes('autenticação necessária') ||
          responseTextLower.includes('authentication required')
        ) {
          console.error(`[BoltApi] Erro de autenticação detectado na mensagem: "${responseText}"`);
          const authError = new Error(`SESSION_EXPIRED: ${response.status} ${response.statusText} - ${responseText}`);
          authError.name = 'AuthenticationError';
          throw authError;
        }
        
        throw new Error(
          `API error: ${response.status} ${response.statusText} - ${responseText}`,
        );
      }

      // Retornar dados já convertidos para JSON
      // Alguns endpoints podem retornar resposta vazia, então tratamos isso
      const responseText = await response.text();
      
      if (!responseText || responseText.trim().length === 0) {
        console.log(`[BoltApi] Resposta vazia (sucesso sem conteúdo)`);
        return {} as T;
      }
      
      try {
        const result = JSON.parse(responseText) as T;
        console.log(
          `[BoltApi] Resposta (parcial):`,
          JSON.stringify(result).substring(0, 200) + "...",
        );
        return result;
      } catch (parseError) {
        console.error(`[BoltApi] Erro ao parsear JSON. Resposta recebida: "${responseText}"`);
        throw new Error(`Failed to parse JSON response: ${parseError}`);
      }
    } catch (error) {
      console.error(`Error in BoltApi request to ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Busca a lista de campanhas disponíveis
   * @returns Lista de campanhas
   */
  async listaCampanhas() {
    return this.request<any[]>("/Boltapi/chat/v1/ListaCampanhas");
  }

  /**
   * Busca a lista de campanhas por ID
   * @param campanhaGuid GUID da campanha
   * @returns Lista de campanhas filtrada pelo ID
   */
  async listaCampanhasById(campanhaGuid: string) {
    return this.request<any[]>(
      "/Boltapi/chat/v1/ListaCampanha/{&EncurtadorURLGUID}",
      "GET",
      undefined,
      campanhaGuid,
    );
  }

  /**
   * Busca a lista de usuários disponíveis
   * @returns Lista de usuários
   */
  async listaUsuarios() {
    return this.request<any[]>("/Boltapi/chat/v1/ListaUsuarios");
  }

  /**
   * Busca a lista de usuários com parâmetros adicionais
   * @param params Parâmetros adicionais para a busca
   * @returns Lista de usuários conforme filtros
   */
  async listaUsuariosWithParams(params: any) {
    return this.request<any[]>(
      "/Boltapi/chat/v1/ListaUsuarios",
      "POST",
      params,
    );
  }

  /**
   * Retorna a lista de usuários para uma campanha específica
   * @param campanhaGuid GUID da campanha
   * @returns Lista de usuários da campanha
   */
  async retornaUsuarios(campanhaGuid: string) {
    return this.request<any[]>(
      "/Boltapi/chat/v1/RetornaUsuarios/{&EncurtadorURLGUID}",
      "GET",
      undefined,
      campanhaGuid,
    );
  }

  /**
   * Retorna as tags configuradas para uma campanha
   * @param campanhaGuid GUID da campanha
   * @returns Tags disponíveis
   */
  async retornaTags(campanhaGuid: string) {
    return this.request<string>(
      "/Boltapi/chat/v1/RetornaTags/{&EncurtadorURLGUID}",
      "GET",
      undefined,
      campanhaGuid,
    );
  }

  /**
   * Lista todos os departamentos disponíveis
   * @returns Lista de departamentos
   */
  async listaDepartamentos() {
    return this.request<any[]>("/Boltapi/chat/v1/ListaDepartamentos");
  }

  /**
   * Lista os contatos para uma campanha específica usando o novo método ListContactsChat
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros adicionais para a busca de contatos
   * @returns Lista de contatos da campanha
   */
  async listaContatos(campanhaGuid: string, params: any) {
    // Parâmetros da nova API ListContactsChat:
    // status_ticket: A = Em atendimento, F = Encerrados, "" = Todos
    // queue_ticket: S = Na fila, N = Não na fila, "" = Todos
    // bot_status: S = Bot, N = Não bot, "" = Todos
    // group_status: S = Grupo, N = Não grupo, "" = Todos
    // search_contacts: texto para busca (opcional)
    // Skip: offset para paginação (opcional, padrão: 0)
    // Count: limite de resultados (opcional, padrão: 20)
    const apiParams: Record<string, string | number> = {
      status_ticket: params.status_ticket || "",
      queue_ticket: params.queue_ticket || "",
      bot_status: params.bot_status || "",
      group_status: params.group_status || "",
      search_contacts: params.search_contacts || "",
    };
    
    // Adicionar paginação se especificada
    if (params.Skip !== undefined && params.Skip !== null) {
      apiParams.Skip = params.Skip;
    }
    if (params.Count !== undefined && params.Count !== null) {
      apiParams.Count = params.Count;
    }

    return this.request<any[]>(
      "/Boltapi/chat/v1/ListContactsChat/{&EncurtadorURLGUID}",
      "POST",
      apiParams,
      campanhaGuid,
    );
  }

  /**
   * Assume um atendimento na fila
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para assumir o atendimento
   * @returns Resultado da operação
   */
  async assumirFila(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/AssumirFila/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Atualiza os dados de um contato
   * @param campanhaGuid GUID da campanha
   * @param params Dados do contato a serem atualizados
   * @returns Resultado da operação
   */
  async atualizaContato(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/AtualizaContato/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Assume um atendimento específico
   * @param params Parâmetros para assumir o atendimento
   * @returns Resultado da operação
   */
  async assumirAtendimento(params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/AssumirAtendidmento",
      "POST",
      params,
    );
  }

  /**
   * Encerra um atendimento
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para encerrar o atendimento
   * @returns Resultado da operação
   */
  async encerrarAtendimento(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/EncerrarAtendimento/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Altera o atendente responsável por um atendimento
   * @param params Parâmetros para alterar o atendente
   * @returns Resultado da operação
   */
  async alterarAtendente(params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/AlterarAtendente",
      "POST",
      params,
    );
  }

  /**
   * Estende o horário de atendimento de um chat
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para estender o horário
   * @returns Resultado da operação
   */
  async estenderHorarioAtendimento(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/EstenderHorarioAtendimentoChat/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Atualiza a campanha do usuário de chat
   * @param campanhaGuid GUID da campanha
   * @returns Resultado da operação
   */
  async atualizaCampanhaUsuarioChat(campanhaGuid: string) {
    return this.request<any>(
      "/Boltapi/chat/v1/AtualizaCampanhaUsuarioChat/{&EncurtadorURLGUID}",
      "GET",
      undefined,
      campanhaGuid,
    );
  }

  /**
   * Recupera as respostas rápidas disponíveis para uma campanha
   * @param campanhaGuid GUID da campanha
   * @returns Lista de respostas rápidas
   */
  async rapidResponses(campanhaGuid: string) {
    return this.request<any[]>(
      "/Boltapi/chat/v1/RapidResponses/{&EncurtadorURLGUID}",
      "GET",
      undefined,
      campanhaGuid,
    );
  }

  /**
   * Recupera os modelos de mensagens para uma campanha
   * @param campanhaGuid GUID da campanha
   * @returns Lista de modelos de mensagens
   */
  async modeloMensagens(campanhaGuid: string) {
    return this.request<any[]>(
      "/Boltapi/chat/v1/ModeloMensagens/{&EncurtadorURLGUID}",
      "GET",
      undefined,
      campanhaGuid,
    );
  }

  /**
   * Lista as mensagens de uma conversa
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para listar as mensagens
   * @returns Mensagens da conversa
   */
  async listaMensagens(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/ListaMensagens/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Envia uma pesquisa de satisfação para um contato
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para enviar a pesquisa
   * @returns Resultado da operação
   */
  async enviarPesquisaDeSatisfacao(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/EnviarPesquisaDeSatisfacao/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Envia uma mensagem usando um template
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para enviar a mensagem com template
   * @returns Resultado da operação
   */
  async enviarMensagemTemplate(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/EnviarMensagemTemplate/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Marca mensagens como visualizadas
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros para marcar mensagens como visualizadas
   * @returns Resultado da operação
   */
  async marcarVisualizado(campanhaGuid: string, params: any) {
    return this.request<any>(
      "/Boltapi/chat/v1/MarcarVisualizado/{&EncurtadorURLGUID}",
      "POST",
      params,
      campanhaGuid,
    );
  }

  /**
   * Atualiza o status do usuário no chat (Online/Ocupado)
   * @param userId ID do usuário
   * @param status Status de chat do usuário (1 = Online, 2 = Ocupado)
   * @returns Resultado da operação
   */
  async updateUserChatStatus(userId: string, status: number) {
    console.log(
      `BoltApiService.updateUserChatStatus - userId: ${userId}, status: ${status}`,
    );
    console.log(`Enviando parâmetro: { UserChatStatus: ${status} }`);

    try {
      // De acordo com o YAML, usamos o endpoint /Boltapi/chat/v1/UpdateUserStatus
      const result = await this.request<any>(
        `/Boltapi/chat/v1/User/${userId}/UpdateStatus`,
        "POST",
        { UserChatStatus: status },
      );
      console.log("Resposta da API:", result);
      return result;
    } catch (error) {
      console.error("Erro na chamada à API de status:", error);
      throw error;
    }
  }

  /**
   * Executa o logoff do usuário no sistema RuBOT
   * @returns Resultado da operação
   */
  async logoff() {
    console.log(
      `BoltApiService.logoff - Executando logoff do usuário ${this.userGuid}`,
    );

    try {
      // De acordo com o YAML, usamos o endpoint /Boltapi/chat/v1/logoff
      const result = await this.request<any>("/Boltapi/chat/v1/logoff", "GET");
      console.log("Resposta da API de logoff:", result);
      return result;
    } catch (error) {
      console.error("Erro na chamada à API de logoff:", error);
      throw error;
    }
  }

  /**
   * Retorna os dados do usuário pelo ID
   * @param userId ID do usuário (GUID)
   * @returns Dados do usuário
   */
  async getUserById(userId: string): Promise<{
    UserName: string;
    UserNickName: string;
    UserCountryPhone: number;
    UserNumberWhatsapp: string;
    URLAvatar: string;
    UserEmail: string;
    UserAdministrator: string;
    UserDepartment: string;
    UserProfileName: string;
    UserIdOut: string;
  }> {
    console.log(`BoltApiService.getUserById - userId: ${userId}`);

    try {
      const result = await this.request<{
        UserName: string;
        UserNickName: string;
        UserCountryPhone: number;
        UserNumberWhatsapp: string;
        URLAvatar: string;
        UserEmail: string;
        UserAdministrator: string;
        UserDepartment: string;
        UserProfileName: string;
        UserIdOut: string;
      }>(`/Boltapi/chat/v1/User/${userId}`, "GET");
      console.log("Dados do usuário obtidos:", result);
      return result;
    } catch (error) {
      console.error("Erro ao buscar dados do usuário:", error);
      throw error;
    }
  }

  /**
   * Atualiza os dados do usuário pelo ID
   * @param userId ID do usuário (GUID)
   * @param userData Dados do usuário para atualizar
   * @returns Resultado da operação
   */
  async updateUserById(
    userId: string,
    userData: {
      UserName?: string;
      UserNickName?: string;
      UserCountryPhone?: number;
      UserNumberWhatsapp?: string;
      URLAvatar?: string;
    },
  ) {
    console.log(
      `BoltApiService.updateUserById - userId: ${userId}`,
      userData,
    );

    try {
      const result = await this.request<any>(
        `/Boltapi/chat/v1/User/${userId}/Update`,
        "POST",
        userData,
      );
      console.log("Usuário atualizado com sucesso:", result);
      return result;
    } catch (error) {
      console.error("Erro ao atualizar dados do usuário:", error);
      throw error;
    }
  }

  /**
   * Altera a senha do usuário
   * POST /User/{UserId}/ChangePassword
   * @param userId ID do usuário (GUID)
   * @param newPassword Nova senha
   * @param confirmPassword Confirmação da nova senha
   * @returns Resultado da operação com status da mensagem
   */
  async changeUserPassword(
    userId: string,
    newPassword: string,
    confirmPassword: string,
  ): Promise<{ MessageStatus: string; Erro?: string }> {
    console.log(
      `BoltApiService.changeUserPassword - userId: ${userId}`,
    );

    try {
      const result = await this.request<{ MessageStatus: string; Erro?: string }>(
        `/Boltapi/chat/v1/User/${userId}/ChangePassword`,
        "POST",
        {
          NewPassword: newPassword,
          ConfirmPassaword: confirmPassword, // Note: API has typo "ConfirmPassaword" instead of "ConfirmPassword"
        },
      );
      console.log("Senha alterada com sucesso:", result);
      return result;
    } catch (error) {
      console.error("Erro ao alterar senha do usuário:", error);
      throw error;
    }
  }

  /**
   * Retorna lista de contatos com filtros
   * GET /Contacts/{EncurtadorURLGUID}
   * @param campanhaGuid GUID da campanha
   * @param params Parâmetros de filtro e ordenação
   * @returns Lista de contatos e mensagens
   */
  async getContacts(campanhaGuid: string, params: {
    ContactNumber?: string;
    ContactName?: string;
    ContactOriginService?: string;
    ContacServicetNumber?: string; // Note: typo intencional da API
    ContactLastUser?: string;
    ContactTag?: string;
    OrderBy?: string;
    Skip?: number;
    Count?: number;
  } = {}): Promise<{ Messages: any[]; Contacts: any[] }> {
    console.log(`BoltApiService.getContacts - campanhaGuid: ${campanhaGuid}, params:`, params);

    try {
      // IMPORTANTE: API RuBOT espera parâmetros nesta ordem específica
      // Construir query string manualmente para garantir a ordem correta
      const queryParts: string[] = [];
      
      // Ordem obrigatória dos parâmetros:
      // 1. ContactNumber
      if (params.ContactNumber !== undefined && params.ContactNumber !== null) {
        queryParts.push(`ContactNumber=${encodeURIComponent(params.ContactNumber)}`);
      }
      // 2. ContactName
      if (params.ContactName !== undefined && params.ContactName !== null) {
        queryParts.push(`ContactName=${encodeURIComponent(params.ContactName)}`);
      }
      // 3. ContactOriginService (REGRA ESPECIAL: se vazio, enviar "0")
      if (params.ContactOriginService !== undefined && params.ContactOriginService !== null) {
        const contactOriginValue = params.ContactOriginService === "" ? "0" : params.ContactOriginService;
        queryParts.push(`ContactOriginService=${encodeURIComponent(contactOriginValue)}`);
      }
      // 4. ContacServicetNumber (typo intencional da API)
      if (params.ContacServicetNumber !== undefined && params.ContacServicetNumber !== null) {
        queryParts.push(`ContacServicetNumber=${encodeURIComponent(params.ContacServicetNumber)}`);
      }
      // 5. ContactLastUser
      if (params.ContactLastUser !== undefined && params.ContactLastUser !== null) {
        queryParts.push(`ContactLastUser=${encodeURIComponent(params.ContactLastUser)}`);
      }
      // 6. ContactTag
      if (params.ContactTag !== undefined && params.ContactTag !== null) {
        queryParts.push(`ContactTag=${encodeURIComponent(params.ContactTag)}`);
      }
      // 7. OrderBy
      if (params.OrderBy !== undefined && params.OrderBy !== null) {
        queryParts.push(`OrderBy=${encodeURIComponent(params.OrderBy)}`);
      }
      // 8. Skip
      if (params.Skip !== undefined && params.Skip !== null) {
        queryParts.push(`Skip=${params.Skip}`);
      }
      // 9. Count
      if (params.Count !== undefined && params.Count !== null) {
        queryParts.push(`Count=${params.Count}`);
      }

      const queryString = queryParts.join('&');
      const endpoint = `/Boltapi/chat/v1/Contacts/${campanhaGuid}${queryString ? '?' + queryString : ''}`;
      
      console.log(`BoltApiService.getContacts - URL completa: ${endpoint}`);
      
      const result = await this.request<{ Messages: any[]; Contacts: any[] }>(
        endpoint,
        "GET",
      );
      console.log(`Contatos retornados: ${result.Contacts?.length || 0} contatos`);
      return result;
    } catch (error) {
      console.error("Erro ao buscar contatos:", error);
      throw error;
    }
  }

  /**
   * Retorna dados de um contato específico
   * GET /Contact/{EncurtadorURLGUID}/{ContactId}
   * @param campanhaGuid GUID da campanha
   * @param contactId ID do contato
   * @returns Dados do contato e mensagens
   */
  async getContactById(campanhaGuid: string, contactId: string): Promise<{ Messages: any[]; Contact: any }> {
    console.log(`BoltApiService.getContactById - campanhaGuid: ${campanhaGuid}, contactId: ${contactId}`);

    try {
      const result = await this.request<{ Messages: any[]; Contact: any }>(
        `/Boltapi/chat/v1/Contact/${campanhaGuid}/${contactId}`,
        "GET",
      );
      console.log("Dados do contato retornados:", result.Contact);
      return result;
    } catch (error) {
      console.error("Erro ao buscar dados do contato:", error);
      throw error;
    }
  }

  /**
   * Retorna a contagem de tickets para a campanha
   * GET /TicketsCount/{EncurtadorURLGUID}
   * @param campanhaGuid GUID da campanha
   * @returns Contagem de tickets
   */
  async getTicketsCount(campanhaGuid: string): Promise<any> {
    console.log(`BoltApiService.getTicketsCount - campanhaGuid: ${campanhaGuid}`);

    try {
      const result = await this.request<any>(
        `/Boltapi/chat/v1/TicketsCount/${campanhaGuid}`,
        "GET",
      );
      console.log("Contagem de tickets retornada:", result);
      return result;
    } catch (error) {
      console.error("Erro ao buscar contagem de tickets:", error);
      throw error;
    }
  }
}

// Exporta a classe para uso em outros módulos
export default BoltApiService;
