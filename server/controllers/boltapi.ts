import { Request, Response } from 'express';
import BoltApiService from '../services/boltapi';
import { User } from '@shared/schema';

// Interface para erros de autenticação
interface AuthError extends Error {
  name: string;
}

/**
 * Controlador para operações da API Boltapi
 * Facilita o acesso aos métodos da BoltApiService a partir de rotas Express
 */
export class BoltApiController {
  /**
   * Obtém uma instância do serviço BoltApi a partir da requisição autenticada
   * @param req Requisição Express
   * @returns Instância do serviço BoltApiService ou null se não for possível criar
   */
  private static getService(req: Request): BoltApiService | null {
    // Verifica se o usuário está autenticado
    if (!req.user) {
      console.error("Usuário não autenticado");
      return null;
    }

    // Cria o serviço a partir do usuário autenticado
    return BoltApiService.fromUser(req, req.user as User);
  }

  /**
   * Verifica se o serviço foi criado corretamente e responde com erro caso não tenha sido
   * @param service Serviço BoltApiService
   * @param res Resposta Express
   * @returns true se o serviço é válido, false caso contrário
   */
  private static validateService(service: BoltApiService | null, res: Response): service is BoltApiService {
    if (!service) {
      res.status(401).json({ 
        error: "UNAUTHORIZED",
        message: "Não foi possível acessar a API Boltapi. Verifique a autenticação." 
      });
      return false;
    }
    return true;
  }
  
  /**
   * Método helper para tratar erros de API uniformemente
   * Identifica e trata erros de autenticação/sessão expirada
   */
  private static handleApiError(error: unknown, res: Response): void {
    // Verificar se é um erro de autenticação
    if (error instanceof Error) {
      console.error("Tratando erro da API Boltapi:", error.name, error.message);
      
      // Verificar nome de erro específico
      if (error.name === 'AuthenticationError') {
        console.warn("Erro de autenticação explícito detectado na API Boltapi");
        res.status(401).json({
          error: "SESSION_EXPIRED",
          message: "A sessão na API expirou. Faça login novamente."
        });
        return;
      }
      
      // Verificar por mensagens de erro relacionadas à autenticação
      const errorMessage = error.message.toLowerCase();
      if (
        errorMessage.includes('session_expired') || 
        errorMessage.includes('sessão expirada') ||
        errorMessage.includes('token inválido') ||
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('401')
      ) {
        console.warn("Erro de autenticação detectado na mensagem da API Boltapi:", errorMessage);
        res.status(401).json({
          error: "SESSION_EXPIRED",
          message: "Sessão inválida ou expirada. Faça login novamente."
        });
        return;
      }
    }
    
    // Se não for um erro de autenticação reconhecido, tratar como erro genérico
    console.error("Erro genérico da API Boltapi:", error);
    res.status(500).json({ 
      error: "INTERNAL_SERVER_ERROR",
      message: error instanceof Error ? error.message : "Erro desconhecido ao acessar a API"
    });
  }

  /**
   * Controlador para listar campanhas
   */
  static async listaCampanhas(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const campanhas = await service.listaCampanhas();
      res.json(campanhas);
    } catch (error) {
      console.error("Erro ao listar campanhas:", error);
      BoltApiController.handleApiError(error, res);
    }
  }

  /**
   * Controlador para listar campanhas por ID
   */
  static async listaCampanhasById(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const campanhas = await service.listaCampanhasById(campanhaGuid);
      res.json(campanhas);
    } catch (error) {
      console.error("Erro ao listar campanhas por ID:", error);
      res.status(500).json({ error: "Erro ao buscar campanhas por ID" });
    }
  }

  /**
   * Controlador para listar usuários
   */
  static async listaUsuarios(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const usuarios = await service.listaUsuarios();
      res.json(usuarios);
    } catch (error) {
      console.error("Erro ao listar usuários:", error);
      res.status(500).json({ error: "Erro ao buscar usuários" });
    }
  }

  /**
   * Controlador para listar usuários com parâmetros
   */
  static async listaUsuariosWithParams(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const params = req.body;
      const usuarios = await service.listaUsuariosWithParams(params);
      res.json(usuarios);
    } catch (error) {
      console.error("Erro ao listar usuários com parâmetros:", error);
      res.status(500).json({ error: "Erro ao buscar usuários com os parâmetros fornecidos" });
    }
  }

  /**
   * Controlador para retornar usuários por campanha
   */
  static async retornaUsuarios(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const usuarios = await service.retornaUsuarios(campanhaGuid);
      res.json(usuarios);
    } catch (error) {
      console.error("Erro ao retornar usuários:", error);
      res.status(500).json({ error: "Erro ao buscar usuários da campanha" });
    }
  }

  /**
   * Controlador para retornar tags
   */
  static async retornaTags(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const tags = await service.retornaTags(campanhaGuid);
      res.json(tags);
    } catch (error) {
      console.error("Erro ao retornar tags:", error);
      res.status(500).json({ error: "Erro ao buscar tags" });
    }
  }

  /**
   * Controlador para listar departamentos
   */
  static async listaDepartamentos(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const departamentos = await service.listaDepartamentos();
      res.json(departamentos);
    } catch (error) {
      console.error("Erro ao listar departamentos:", error);
      res.status(500).json({ error: "Erro ao buscar departamentos" });
    }
  }

  /**
   * Controlador para listar contatos
   */
  static async listaContatos(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const contatos = await service.listaContatos(campanhaGuid, req.body);
      res.json(contatos);
    } catch (error) {
      console.error("Erro ao listar contatos:", error);
      BoltApiController.handleApiError(error, res);
    }
  }

  /**
   * Controlador para assumir atendimento na fila
   */
  static async assumirFila(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.assumirFila(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao assumir fila:", error);
      res.status(500).json({ error: "Erro ao assumir atendimento na fila" });
    }
  }

  /**
   * Controlador para atualizar contato
   */
  static async atualizaContato(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.atualizaContato(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao atualizar contato:", error);
      res.status(500).json({ error: "Erro ao atualizar contato" });
    }
  }

  /**
   * Controlador para assumir atendimento
   */
  static async assumirAtendimento(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const resultado = await service.assumirAtendimento(req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao assumir atendimento:", error);
      res.status(500).json({ error: "Erro ao assumir atendimento" });
    }
  }

  /**
   * Controlador para encerrar atendimento
   */
  static async encerrarAtendimento(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.encerrarAtendimento(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao encerrar atendimento:", error);
      res.status(500).json({ error: "Erro ao encerrar atendimento" });
    }
  }

  /**
   * Controlador para alterar atendente
   */
  static async alterarAtendente(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const resultado = await service.alterarAtendente(req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao alterar atendente:", error);
      res.status(500).json({ error: "Erro ao alterar atendente" });
    }
  }

  /**
   * Controlador para estender horário de atendimento
   */
  static async estenderHorarioAtendimento(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.estenderHorarioAtendimento(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao estender horário:", error);
      res.status(500).json({ error: "Erro ao estender horário de atendimento" });
    }
  }

  /**
   * Controlador para atualizar campanha do usuário
   */
  static async atualizaCampanhaUsuarioChat(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.atualizaCampanhaUsuarioChat(campanhaGuid);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao atualizar campanha do usuário:", error);
      res.status(500).json({ error: "Erro ao atualizar campanha do usuário" });
    }
  }

  /**
   * Controlador para buscar respostas rápidas
   */
  static async rapidResponses(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const respostas = await service.rapidResponses(campanhaGuid);
      res.json(respostas);
    } catch (error) {
      console.error("Erro ao buscar respostas rápidas:", error);
      res.status(500).json({ error: "Erro ao buscar respostas rápidas" });
    }
  }

  /**
   * Controlador para buscar modelos de mensagens
   */
  static async modeloMensagens(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const modelos = await service.modeloMensagens(campanhaGuid);
      res.json(modelos);
    } catch (error) {
      console.error("Erro ao buscar modelos de mensagens:", error);
      res.status(500).json({ error: "Erro ao buscar modelos de mensagens" });
    }
  }

  /**
   * Controlador para listar mensagens
   */
  static async listaMensagens(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const mensagens = await service.listaMensagens(campanhaGuid, req.body);
      res.json(mensagens);
    } catch (error) {
      console.error("Erro ao listar mensagens:", error);
      res.status(500).json({ error: "Erro ao listar mensagens" });
    }
  }

  /**
   * Controlador para enviar pesquisa de satisfação
   */
  static async enviarPesquisaDeSatisfacao(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.enviarPesquisaDeSatisfacao(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao enviar pesquisa de satisfação:", error);
      res.status(500).json({ error: "Erro ao enviar pesquisa de satisfação" });
    }
  }

  /**
   * Controlador para enviar mensagem com template
   */
  static async enviarMensagemTemplate(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.enviarMensagemTemplate(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao enviar mensagem com template:", error);
      res.status(500).json({ error: "Erro ao enviar mensagem com template" });
    }
  }

  /**
   * Controlador para marcar mensagens como visualizadas
   */
  static async marcarVisualizado(req: Request, res: Response) {
    try {
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { campanhaGuid } = req.params;
      if (!campanhaGuid) {
        return res.status(400).json({ error: "GUID da campanha não fornecido" });
      }

      const resultado = await service.marcarVisualizado(campanhaGuid, req.body);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao marcar como visualizado:", error);
      res.status(500).json({ error: "Erro ao marcar mensagens como visualizadas" });
    }
  }

  /**
   * Controlador para atualizar o status do usuário no chat (Online/Ocupado)
   */
  static async updateUserChatStatus(req: Request, res: Response) {
    try {
      console.log("Iniciando updateUserChatStatus");
      console.log("Parâmetros recebidos:", req.params, req.body);
      
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const { userId } = req.params;
      if (!userId) {
        console.log("ID do usuário não fornecido");
        return res.status(400).json({ error: "ID do usuário não fornecido" });
      }

      const { status } = req.body;
      if (status === undefined || ![1, 2].includes(status)) {
        console.log("Status inválido:", status);
        return res.status(400).json({ error: "Status inválido. Use 1 (Online) ou 2 (Ocupado)" });
      }

      console.log(`Chamando service.updateUserChatStatus - userId: ${userId}, status: ${status}`);
      const resultado = await service.updateUserChatStatus(userId, status);
      console.log("Resultado da operação:", resultado);
      res.json(resultado);
    } catch (error) {
      console.error("Erro ao atualizar status do usuário:", error);
      res.status(500).json({ error: "Erro ao atualizar status do usuário" });
    }
  }

  /**
   * Controlador para executar logoff do usuário na API RuBOT
   */
  static async logoff(req: Request, res: Response) {
    try {
      console.log("Executando logoff na API RuBOT");
      
      const service = BoltApiController.getService(req);
      if (!BoltApiController.validateService(service, res)) return;

      const resultado = await service.logoff();
      console.log("Resultado do logoff na API RuBOT:", resultado);
      res.json({ success: true, message: "Logoff realizado com sucesso na API RuBOT" });
    } catch (error) {
      console.error("Erro ao executar logoff na API RuBOT:", error);
      res.status(500).json({ error: "Erro ao executar logoff na API RuBOT" });
    }
  }
}

export default BoltApiController;