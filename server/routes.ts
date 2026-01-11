import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import {
  insertMessageSchema,
  insertUserSchema,
  insertTagSchema,
  insertContactTagSchema,
  Message,
  User,
  insertContactSchema,
  Contact,
  Campanha,
  insertDepartamentoSchema,
  Departamento,
} from "@shared/schema";
import { transcribeAudio } from "./openai";
import fs from "fs";
import multer from "multer";
import path from "path";
import { log } from "./vite";
import { WebSocketServer, WebSocket } from "ws";
import { setupAuth, hashPassword } from "./auth";
import axios from "axios";
import { getUrlService } from "./auth";
import session from "express-session";
import { submitFeedback, upload } from "./controllers/feedback";
import BoltApiController from "./controllers/boltapi";
import BoltApiService from "./services/boltapi";
import {
  isAuthenticated,
  hasRubotAuth,
  validateWebhook,
  validateWebhookSecret,
  ensureUserOwnership,
  ensureUserOwnershipParam,
} from "./middleware/auth";

// Declaração para estender a sessão do Express
declare module "express-session" {
  interface SessionData {
    contacts?: Record<string, User>;
  }
}

// Tipo para mapear conexões WebSocket aos usuários
interface WebSocketConnection {
  userIdentifier: string; // Can be rubotUserId (UUID) or legacy numeric ID as string
  socket: WebSocket;
}

// Schema de validação para webhook de notificações
const webhookNotificationSchema = z.object({
  userIds: z
    .array(z.string().uuid())
    .min(1, "Pelo menos um userId deve ser fornecido"),
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Configurar autenticação
  setupAuth(app);

  // Middleware para garantir que o usuário está autenticado
  const ensureAuthenticated = (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({
      error: "UNAUTHORIZED",
      message: "Usuário não autenticado",
    });
  };

  // Helper function to get user by UUID (only accepts valid UUIDs)
  const getUserByUuid = async (uuid: string): Promise<User | undefined> => {
    // Validar formato UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(uuid)) {
      return undefined;
    }

    return await storage.getUserByRubotUserId(uuid);
  };

  // Middleware para capturar e tratar erros de API
  const handleApiError = (error: unknown, req: Request, res: Response) => {
    console.error("Erro na requisição à API:", error);

    // Verificar se é um erro de autenticação/sessão expirada
    if (error instanceof Error) {
      // Verificar nome de erro específico usado no backend
      if (
        error.name === "AuthenticationError" ||
        error.message.includes("SESSION_EXPIRED")
      ) {
        return res.status(401).json({
          error: "SESSION_EXPIRED",
          message: "Sua sessão expirou. Faça login novamente para continuar.",
        });
      }

      // Verificar mensagens de erro comuns para problemas de autenticação
      const errorMessage = error.message.toLowerCase();
      if (
        errorMessage.includes("401") ||
        errorMessage.includes("403") ||
        errorMessage.includes("unauthorized") ||
        errorMessage.includes("não autorizado") ||
        errorMessage.includes("acesso negado") ||
        errorMessage.includes("access denied") ||
        errorMessage.includes("sessão expirada") ||
        errorMessage.includes("session expired") ||
        errorMessage.includes("token inválido") ||
        errorMessage.includes("invalid token")
      ) {
        return res.status(401).json({
          error: "SESSION_EXPIRED",
          message:
            "Sessão inválida ou expirada. Faça login novamente para continuar.",
        });
      }
    }

    // Para outros tipos de erro, prosseguir com um erro 500 padrão
    return res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      message:
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao acessar a API",
    });
  };

  // Inicializar servidor WebSocket com um caminho distinto para não conflitar com o HMR do Vite
  const wss = new WebSocketServer({
    noServer: true,
    path: "/ws",
  });

  httpServer.on("upgrade", (request, socket, head) => {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  });

  // Manter um registro das conexões ativas
  const connections: WebSocketConnection[] = [];

  // Gerenciar conexões WebSocket
  wss.on("connection", (ws: WebSocket) => {
    log("Nova conexão WebSocket estabelecida", "express");

    // Estado da conexão
    let connectionInfo: WebSocketConnection | null = null;

    // Definir timeout para autenticação - se o cliente não autenticar em 5 segundos, fecha a conexão
    const authTimeout = setTimeout(() => {
      if (!connectionInfo) {
        log("Timeout de autenticação WebSocket - fechando conexão", "express");
        ws.send(
          JSON.stringify({
            type: "auth_error",
            message: "Timeout de autenticação",
          }),
        );
        ws.close();
      }
    }, 5000);

    // Tratar mensagens recebidas
    ws.on("message", async (message: string) => {
      try {
        const data = JSON.parse(message.toString());

        // Autenticação inicial do usuário
        if (data.type === "auth") {
          // Validate that userId exists and is not undefined/null
          if (
            !data.userId ||
            data.userId === "undefined" ||
            data.userId === "null"
          ) {
            log(
              `Tentativa de autenticação WebSocket com ID inválido ou vazio`,
              "express",
            );
            ws.send(
              JSON.stringify({
                type: "auth_error",
                message: "ID de usuário inválido",
              }),
            );
            ws.close();
            return;
          }

          const userIdentifier = String(data.userId);
          
          // Validar formato UUID
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          if (!uuidRegex.test(userIdentifier)) {
            log(
              `Tentativa de autenticação WebSocket com ID não-UUID: ${userIdentifier}`,
              "express",
            );
            ws.send(
              JSON.stringify({
                type: "auth_error",
                message: "ID deve ser um UUID válido",
              }),
            );
            ws.close();
            return;
          }
          
          const sessionId = data.sessionId;

          // Verificar se a sessão é válida
          if (!sessionId) {
            log(`Tentativa de autenticação WebSocket sem sessionId`, "express");
            ws.send(
              JSON.stringify({
                type: "auth_error",
                message: "Sessão inválida",
              }),
            );
            ws.close();
            return;
          }

          // Verificar authToken
          const authToken = data.authToken;
          if (
            authToken !== process.env.SESSION_SECRET &&
            authToken !== "boltdesk-secret-key"
          ) {
            log(
              `Tentativa de autenticação WebSocket inválida para usuário ${userIdentifier}`,
              "express",
            );
            ws.send(
              JSON.stringify({
                type: "auth_error",
                message: "Credenciais inválidas",
              }),
            );
            ws.close();
            return;
          }

          // CRITICAL: Verify user exists before allowing connection (apenas UUIDs)
          try {
            const user = await getUserByUuid(userIdentifier);

            if (!user) {
              log(
                `Usuário ${userIdentifier} não encontrado no banco de dados - fechando conexão`,
                "express",
              );
              ws.send(
                JSON.stringify({
                  type: "auth_error",
                  message: "Usuário não encontrado",
                }),
              );
              ws.close();
              return;
            }

            // User exists - proceed with authentication
            clearTimeout(authTimeout);

            // Criar conexão para o usuário
            connectionInfo = { userIdentifier, socket: ws };
            connections.push(connectionInfo);

            // Log usando UUID
            log(`Usuário ${userIdentifier} autenticado via WebSocket`, "express");

            // Responder com confirmação
            ws.send(
              JSON.stringify({
                type: "auth_success",
                userId: userIdentifier,
              }),
            );
          } catch (error) {
            log(
              `Erro ao verificar usuário ${userIdentifier}: ${error}`,
              "express",
            );
            ws.send(
              JSON.stringify({
                type: "auth_error",
                message: "Erro ao verificar usuário",
              }),
            );
            ws.close();
          }
        }
      } catch (error) {
        log(`Erro ao processar mensagem WebSocket: ${error}`, "express");
      }
    });

    // Limpar conexão quando ela for fechada
    ws.on("close", () => {
      if (connectionInfo) {
        const index = connections.findIndex(
          (c) => c.userIdentifier === connectionInfo!.userIdentifier,
        );
        if (index !== -1) {
          connections.splice(index, 1);

          // Log usando rubotUserId se for UUID, caso contrário mostra como ID legado
          const displayId = connectionInfo.userIdentifier.match(
            /^[a-f0-9-]{36}$/i,
          )
            ? connectionInfo.userIdentifier
            : `ID:${connectionInfo.userIdentifier}`;
          log(`Usuário ${displayId} desconectado do WebSocket`, "express");
        }
      }
    });
  });

  // Função para enviar mensagem para um usuário específico (supports both numeric ID and rubotUserId)
  const sendMessageToUser = (userIdentifier: string | number, data: any) => {
    const identifier = String(userIdentifier);
    const userConnections = connections.filter(
      (conn) => conn.userIdentifier === identifier,
    );

    userConnections.forEach((conn) => {
      if (conn.socket.readyState === WebSocket.OPEN) {
        conn.socket.send(JSON.stringify(data));
      }
    });
  };

  // Configure multer for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
  });

  // Configure multer for avatar uploads (disk storage)
  const avatarStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.join(
        process.cwd(),
        "server/public/uploads/avatars",
      );
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const userId = (req.user as User)?.id || "unknown";
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      cb(null, `user-${userId}-${timestamp}${ext}`);
    },
  });

  const uploadAvatar = multer({
    storage: avatarStorage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
      const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(
          new Error(
            "Tipo de arquivo inválido. Apenas JPEG, PNG e GIF são permitidos.",
          ),
        );
      }
    },
  });

  // API routes - require authentication

  // Endpoint para upload de avatar
  app.post(
    "/api/upload/avatar",
    ensureAuthenticated,
    uploadAvatar.single("avatar"),
    async (req, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({ message: "Nenhum arquivo enviado" });
        }

        // Construir URL pública do avatar
        const protocol = req.protocol;
        const host = req.get("host");
        const avatarUrl = `${protocol}://${host}/uploads/avatars/${req.file.filename}`;

        log(`Avatar uploaded: ${avatarUrl}`, "express");

        res.json({
          url: avatarUrl,
          filename: req.file.filename,
          size: req.file.size,
        });
      } catch (error) {
        console.error("Erro no upload do avatar:", error);
        res.status(500).json({ message: "Erro ao fazer upload do avatar" });
      }
    },
  );

  app.get("/api/users/:id", ensureAuthenticated, ensureUserOwnership, async (req, res) => {
    const user = await getUserByUuid(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Don't return password in API response
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Endpoint para buscar dados do usuário da API RuBOT
  app.get("/api/users/:id/rubot", ensureAuthenticated, ensureUserOwnership, async (req, res) => {
    const user = await getUserByUuid(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verificar se o usuário tem integração RuBOT
    if (!user.rubotAuth || !user.rubotAuth.userGuid || !user.rubotAuth.token) {
      return res.status(404).json({ message: "Integração não configurada" });
    }

    try {
      const boltApiService = BoltApiService.fromUser(req, user);

      if (!boltApiService) {
        return res
          .status(500)
          .json({ message: "Falha ao inicializar serviço de API" });
      }

      // Buscar dados do usuário na API RuBOT
      const rubotUserData = await boltApiService.getUserById(
        user.rubotAuth.userGuid,
      );

      // Mapear dados do formato RuBOT para o formato Boltdesk
      const mappedData = {
        fullName: rubotUserData.UserName,
        nickname: rubotUserData.UserNickName,
        countryCode: rubotUserData.UserCountryPhone
          ? `+${rubotUserData.UserCountryPhone}`
          : null,
        phone: rubotUserData.UserNumberWhatsapp,
        avatar: rubotUserData.URLAvatar,
        email: rubotUserData.UserEmail,
        administrator: rubotUserData.UserAdministrator,
        department: rubotUserData.UserDepartment,
        profileName: rubotUserData.UserProfileName,
        userIdOut: rubotUserData.UserIdOut,
      };

      res.json(mappedData);
    } catch (error) {
      console.error("Error fetching user data from RuBOT:", error);

      // Verificar se é um erro de autenticação
      if (
        error instanceof Error &&
        (error.name === "AuthenticationError" ||
          error.message.includes("SESSION_EXPIRED"))
      ) {
        return handleApiError(error, req, res);
      }

      // Para outros erros, retornar erro genérico
      res.status(500).json({ message: "Erro ao buscar dados do usuário" });
    }
  });

  // Endpoint para alterar senha do usuário
  app.post(
    "/api/users/:id/change-password",
    ensureAuthenticated,
    ensureUserOwnership,
    async (req, res) => {
      const user = await getUserByUuid(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      try {
        const { newPassword, confirmPassword } = req.body;

        if (!newPassword) {
          return res.status(400).json({ message: "New password is required" });
        }

        if (!confirmPassword) {
          return res
            .status(400)
            .json({ message: "Password confirmation is required" });
        }

        if (newPassword !== confirmPassword) {
          return res.status(400).json({ message: "Passwords do not match" });
        }

        if (newPassword.length < 8) {
          return res
            .status(400)
            .json({ message: "Password must be at least 8 characters long" });
        }

        // Se o usuário está autenticado via RuBOT, usar a API do RuBOT para alterar senha
        if (user.rubotAuth && user.rubotAuth.userGuid && user.rubotAuth.token) {
          const boltApiService = BoltApiService.fromUser(req, user);

          if (!boltApiService) {
            console.error("Não foi possível criar o serviço BoltApi");
            return res.status(500).json({
              message:
                "Não foi possível processar a solicitação. Verifique sua autenticação.",
            });
          }

          try {
            const result = await boltApiService.changeUserPassword(
              user.rubotAuth.userGuid,
              newPassword,
              confirmPassword,
            );

            // Verificar se houve erro retornado pela API
            if (result.Erro) {
              console.error("Erro retornado pela API RuBOT:", result.Erro);
              return res.status(400).json({
                message: result.Erro || "Erro ao alterar senha",
              });
            }

            // Também atualizar a senha localmente com hash
            const hashedPassword = await hashPassword(newPassword);
            await storage.updateUser(user.id, { password: hashedPassword });

            return res.json({
              message: result.MessageStatus || "Password changed successfully",
            });
          } catch (error: any) {
            console.error("Erro ao alterar senha via RuBOT API:", error);

            // Verificar se é um erro de autenticação/sessão expirada
            if (
              error instanceof Error &&
              (error.name === "AuthenticationError" ||
                error.message.includes("SESSION_EXPIRED") ||
                error.message.toLowerCase().includes("401"))
            ) {
              return handleApiError(error, req, res);
            }

            // Para outros erros, retornar erro genérico
            return res.status(500).json({
              message:
                error.message || "Erro ao alterar senha. Tente novamente.",
            });
          }
        }

        // Usuário local - atualizar apenas localmente com hash
        const hashedPassword = await hashPassword(newPassword);
        await storage.updateUser(user.id, { password: hashedPassword });

        res.json({ message: "Password changed successfully" });
      } catch (error) {
        console.error("Error changing password:", error);
        res.status(500).json({ message: "Error changing password" });
      }
    },
  );

  app.patch("/api/users/:id", ensureAuthenticated, ensureUserOwnership, async (req, res) => {
    const user = await getUserByUuid(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    try {
      const updateData = req.body;

      // Guardar caminho do avatar antigo para deletar DEPOIS do update bem-sucedido
      let oldAvatarPath: string | null = null;
      if (
        updateData.avatar &&
        user.avatar &&
        user.avatar !== updateData.avatar
      ) {
        // Verificar se o avatar antigo é do nosso servidor (contém /uploads/avatars/)
        if (user.avatar.includes("/uploads/avatars/")) {
          const filename = user.avatar.split("/uploads/avatars/").pop();
          if (filename) {
            oldAvatarPath = path.join(
              process.cwd(),
              "server/public/uploads/avatars",
              filename,
            );
          }
        }
      }

      // Se o usuário tem integração RuBOT, sincronizar dados com a API
      if (user.rubotAuth && user.rubotAuth.userGuid && user.rubotAuth.token) {
        try {
          const boltApiService = BoltApiService.fromUser(req, user);

          if (boltApiService) {
            // Mapear dados do formato do Boltdesk para o formato da API RuBOT
            const rubotUserData: {
              UserName?: string;
              UserNickName?: string;
              UserCountryPhone?: number;
              UserNumberWhatsapp?: string;
              URLAvatar?: string;
            } = {};

            if (updateData.fullName !== undefined) {
              rubotUserData.UserName = updateData.fullName;
            }
            if (updateData.nickname !== undefined) {
              rubotUserData.UserNickName = updateData.nickname;
            }
            if (updateData.countryCode !== undefined) {
              // Converter código do país de string "+55" para número 55
              const countryCodeNum = parseInt(
                updateData.countryCode.replace("+", ""),
              );
              if (!isNaN(countryCodeNum)) {
                rubotUserData.UserCountryPhone = countryCodeNum;
              }
            }
            if (updateData.phone !== undefined) {
              rubotUserData.UserNumberWhatsapp = updateData.phone;
            }
            if (updateData.avatar !== undefined) {
              rubotUserData.URLAvatar = updateData.avatar;
            }

            // Atualizar na API RuBOT
            console.log(
              `Sincronizando dados do usuário ${user.rubotAuth.userGuid} com API RuBOT:`,
              rubotUserData,
            );

            await boltApiService.updateUserById(
              user.rubotAuth.userGuid,
              rubotUserData,
            );

            console.log("Dados sincronizados com sucesso na API RuBOT");
          }
        } catch (rubotError) {
          // Log do erro mas continua com a atualização local
          console.error("Erro ao sincronizar com API RuBOT:", rubotError);
          // Não bloqueia a atualização local se houver erro na API RuBOT
        }
      }

      // Atualizar no banco de dados local
      const updatedUser = await storage.updateUser(user.id, updateData);

      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Deletar avatar antigo SOMENTE após update bem-sucedido
      if (oldAvatarPath) {
        try {
          if (fs.existsSync(oldAvatarPath)) {
            fs.unlinkSync(oldAvatarPath);
            log(
              `Avatar antigo deletado: ${path.basename(oldAvatarPath)}`,
              "express",
            );
          }
        } catch (error) {
          console.error("Erro ao deletar avatar antigo:", error);
          // Não interromper a resposta se falhar ao deletar
        }
      }

      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Error updating user" });
    }
  });

  app.get("/api/users", ensureAuthenticated, async (req, res) => {
    const username = req.query.username as string;
    if (username) {
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password, ...userWithoutPassword } = user;
      return res.json(userWithoutPassword);
    }

    res.status(400).json({ message: "Username parameter is required" });
  });

  // Permitir registro de usuários sem autenticação (usado apenas para login inicial)
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const newUser = await storage.createUser(userData);

      // Don't return password in API response
      const { password, ...userWithoutPassword } = newUser;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res
          .status(400)
          .json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating user" });
    }
  });

  app.get("/api/users/:id/contacts", ensureAuthenticated, ensureUserOwnership, async (req, res) => {
    const user = await getUserByUuid(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(
      "Buscando contatos para o usuário:",
      user.rubotUserId || user.id,
      "com query params:",
      req.query,
    );

    // Verifica se o usuário tem autenticação RuBOT
    if (user?.rubotAuth && user.rubotAuth.userGuid && user.rubotAuth.token) {
      try {
        // Usar o BoltApiController para acessar o serviço BoltApi
        const boltApiService = BoltApiService.fromUser(req, user);

        if (!boltApiService) {
          console.error("Não foi possível criar o serviço BoltApi");
          return res.status(401).json({
            error:
              "Não foi possível acessar a API Boltapi. Verifique a autenticação.",
          });
        }

        // Mapear status do frontend para parâmetros da nova API ListContactsChat
        // status_ticket: A = Em atendimento, F = Encerrados, "" = Todos
        // queue_ticket: S = Na fila, N = Não na fila, "" = Todos
        // bot_status: S = Bot, N = Não bot, "" = Todos
        // group_status: S = Grupo, N = Não grupo, "" = Todos
        const status = (req.query.status as string) || "A";

        let apiParams: {
          status_ticket: string;
          queue_ticket: string;
          bot_status: string;
          group_status: string;
          search_contacts?: string;
          Skip?: number;
          Count?: number;
        } = {
          status_ticket: "",
          queue_ticket: "",
          bot_status: "",
          group_status: "",
        };

        switch (status) {
          case "I": // Fila
            apiParams.queue_ticket = "S";
            break;
          case "F": // Encerrados (Finalizados)
            apiParams.status_ticket = "F";
            break;
          case "A": // Em atendimento
            apiParams.status_ticket = "A";
            break;
          case "B": // Bot
            apiParams.bot_status = "S";
            break;
          case "S": // Grupo (S = group Status)
            apiParams.group_status = "S";
            break;
          case "T": // Todos - envia status_ticket = "T" para buscar todos
            apiParams.status_ticket = "T";
            break;
          // default: Todos - não envia filtros (todos vazios)
        }

        // Adicionar parâmetro de busca se fornecido
        if (req.query.search_contacts) {
          apiParams.search_contacts = req.query.search_contacts as string;
        }

        // Adicionar paginação se fornecida
        if (req.query.Skip) {
          apiParams.Skip = parseInt(req.query.Skip as string, 10);
        }
        if (req.query.Count) {
          apiParams.Count = parseInt(req.query.Count as string, 10);
        }

        // Pega parâmetros do header ou query se existirem
        const encurtadorURLGUID =
          (req.query.campanhaGuid as string) ||
          user.rubotAuth.campanhaAtual?.EncurtadorURLGUID ||
          (user.rubotAuth.campanhas?.length > 0
            ? user.rubotAuth.campanhas[0].EncurtadorURLGUID
            : "");

        // Fazer a requisição para a API do BoltApi utilizando o novo método ListContactsChat
        let response;
        try {
          response = await boltApiService.listaContatos(
            encurtadorURLGUID,
            apiParams,
          );
        } catch (error) {
          return handleApiError(error, req, res);
        }

        // Verificar se a resposta contém os dados esperados
        if (response) {
          // Converter os dados do formato ListContactsChat para o formato esperado pelo chat
          const contacts = response.map((contact: any) => {
            // De acordo com o schema SdtContatosApi na documentação YAML
            // Determinar o tipo de mensagem
            let messageType = "text";
            let lastMessageContent = contact.ultima_mensagem_contato || "";

            // Definir o idioma para mensagens (usando pt-BR como padrão)
            const language = "pt-BR"; // Padrão fixo para mensagens

            // Mapear tipo de mensagem baseado no campo midia_ultimamensgagem_contato
            // Utiliza campo midia_ultimamensgagem_contato para determinar o tipo de mídia
            switch (contact.midia_ultimamensgagem_contato || "texto") {
              case "audio":
              case "áudio":
                messageType = "audio";
                lastMessageContent =
                  "🔊 " + (language === "pt-BR" ? "Áudio" : "Audio");
                break;
              case "imagem":
              case "image":
                messageType = "image";
                lastMessageContent =
                  "📷 " + (language === "pt-BR" ? "Foto" : "Photo");
                break;
              case "video":
              case "vídeo":
                messageType = "video";
                lastMessageContent =
                  "🎥 " + (language === "pt-BR" ? "Vídeo" : "Video");
                break;
              case "documento":
              case "document":
              case "file":
              case "arquivo":
                messageType = "file";
                lastMessageContent =
                  "📄 " + (language === "pt-BR" ? "Arquivo" : "File");
                break;
              case "contato":
              case "contact":
              case "v-card":
              case "vcard":
                messageType = "vcard";
                lastMessageContent =
                  "📱 " +
                  (language === "pt-BR" ? "Cartão de contato" : "Contact card");
                break;
              case "localização":
              case "location":
                messageType = "location";
                lastMessageContent =
                  "📍 " + (language === "pt-BR" ? "Localização" : "Location");
                break;
              case "sticker":
              case "figurinha":
                messageType = "sticker";
                lastMessageContent =
                  "🎭 " + (language === "pt-BR" ? "Figurinha" : "Sticker");
                break;
              case "texto":
              case "text":
              default:
                messageType = "text";
                lastMessageContent = contact.ultima_mensagem_contato || "";

                // Verificar se é um menu de opções (JSON com structure de menu)
                try {
                  const parsedMessage = JSON.parse(lastMessageContent);
                  if (
                    parsedMessage &&
                    typeof parsedMessage === "object" &&
                    (parsedMessage.sections ||
                      parsedMessage.buttonText ||
                      parsedMessage.description === "Menu")
                  ) {
                    messageType = "menu";
                    lastMessageContent =
                      "📋 " +
                      (language === "pt-BR"
                        ? "Menu de opções"
                        : "Options menu");
                  }
                } catch (e) {
                  // Não é JSON, manter como texto normal
                }
                break;
            }

            // Determinar o status do contato baseado nos parâmetros de busca
            let contactStatus = "inProgress"; // Default
            if (apiParams.queue_ticket === "S") {
              contactStatus = "queue";
            } else if (apiParams.status_ticket === "F") {
              contactStatus = "closed";
            } else if (apiParams.status_ticket === "A") {
              contactStatus = "inProgress";
            } else if (apiParams.bot_status === "S") {
              contactStatus = "bot";
            } else if (apiParams.group_status === "S") {
              contactStatus = "group";
            }

            // Extrair o ticket number do campo id_atendimento (formatando como AT-XXXXXX)
            let ticketNumber = "";
            if (contact.id_atendimento) {
              ticketNumber = `AT-${contact.id_atendimento}`;
            }

            // Mapear para o formato de contato do nosso sistema
            // Usamos phone (número do celular) como identificador único em vez de ID
            const phone =
              contact.numero_contato ||
              contact.numero_mask_contato ||
              String(Date.now() + Math.floor(Math.random() * 1000));

            // Remove caracteres não numéricos do telefone para gerar um ID numérico
            const phoneNumeric = phone.replace(/\D/g, "");

            // Gera um ID numérico a partir do telefone, mantendo o máximo de dígitos possível
            // dentro do limite de um número inteiro no JavaScript
            // Number.MAX_SAFE_INTEGER é 9007199254740991 (16 dígitos)
            // Então usamos no máximo os primeiros 15 dígitos para ficar seguro
            const numDigits = Math.min(phoneNumeric.length, 15);
            const phoneId = parseInt(phoneNumeric.substring(0, numDigits));

            // Mapeamento da situação de atendimento para status na interface
            let situacaoStatus = contactStatus;
            if (contact.situacao_atendimento) {
              if (contact.situacao_atendimento === "aberto") {
                situacaoStatus = "inProgress";
              } else if (contact.situacao_atendimento === "fechado") {
                situacaoStatus = "closed";
              } else if (contact.situacao_atendimento === "fila") {
                situacaoStatus = "queue";
              }
            }

            // Determinar a tag a partir do campo tag_contato (se existir)
            const tagInfo = contact.tag_contato
              ? { tagName: contact.tag_contato }
              : null;

            return {
              id: phoneId, // ID gerado a partir do telefone completo
              rubotUserId: null, // Contacts don't have rubotUserId
              username: phone || contact.alias_contato || "Unknown",
              password: "", // Campo necessário pela interface User, não utilizado para contatos
              fullName: contact.alias_contato || phone || "Unknown",
              nickname: null,
              avatar: contact.foto_contato || null, // Usar campo foto_contato da API (URL da foto)
              status: situacaoStatus, // Usar status da situação do atendimento se disponível
              phone,
              countryCode: null,
              email: contact.email_contato || null,
              company: null,
              location: null,
              source: contact.origem_contato || "whatsapp", // nome do canal: whatsapp, facebook, telegram, etc.
              enableAudioTranscription: true,
              clientSettings: {}, // Campo necessário pela interface User
              // Mapear qtd_mensagens_atendimento para unreadCount (contador de mensagens não lidas)
              unreadCount: contact.qtd_mensagens_atendimento 
                ? (typeof contact.qtd_mensagens_atendimento === 'number' 
                    ? contact.qtd_mensagens_atendimento 
                    : parseInt(String(contact.qtd_mensagens_atendimento), 10) || 0)
                : 0,
              lastMessage: lastMessageContent,
              lastMessageType: messageType,
              lastMessageTime: contact.horario_ultimamensagem_contato
                ? new Date(contact.horario_ultimamensagem_contato)
                : new Date(),
              ticketNumber,
              maskedPhone: contact.numero_mask_contato || null, // Número do contato mascarado para exibição
              contactTag: contact.tag_contato || null, // Tag do contato vinda da API
              idAtendimento: contact.id_atendimento || null, // ID do atendimento
              nomeAtendente: contact.nome_ultimoatendente?.trim() || null, // Nome do último atendente
              // Mapear data_hora_atendimento (data e hora do atendimento)
              dataHoraAtendimento: contact.data_hora_atendimento 
                ? new Date(contact.data_hora_atendimento)
                : null,
              metadata: JSON.stringify({
                celular: phone,
                id_contato: contact.id_contato,
                campanhaGuid: encurtadorURLGUID,
                externalSystem: "RuBOT",
                observacao: contact.observacao_contato,
                departamento: contact.departamento_atendimento || "",
                tipoAtendimento: contact.tipo_atendimento || "",
                integracao: contact.integracao_contato || "",
                dataAtendimento: contact.data_atendimento || "",
                falarAtendente: contact.falar_atendente_contato || "N",
                tempoAtendimento: contact.tempo_atendimento || "",
                tagContato: contact.tag_contato || "",
                idAtendente: contact.id_ultimoatendente?.trim() || "",
                nomeAtendente: contact.nome_ultimoatendente?.trim() || "",
              }),
            } as User;
          });
          console.log("Contatos recebidos da API RuBOT:", contacts);

          // Armazenar os contatos na sessão do usuário
          if (!req.session.contacts) {
            req.session.contacts = {};
          }

          // Criar um objeto indexado pelo PHONE para acesso mais rápido
          const contactsMap = contacts.reduce(
            (acc: Record<string, User>, contact: User) => {
              if (contact.phone) {
                // Usar o telefone como chave (sem formatação)
                const phoneKey = contact.phone.replace(/\D/g, "");
                acc[phoneKey] = contact;
              } else {
                // Fallback para ID como string se não tiver telefone
                acc[String(contact.id)] = contact;
              }
              return acc;
            },
            {} as Record<string, User>,
          );

          // Armazenar na sessão
          req.session.contacts = contactsMap;

          // Salvar a sessão antes de responder
          req.session.save((err) => {
            if (err) {
              console.error("Erro ao salvar contatos na sessão:", err);
            }
            console.log("Contatos armazenados na sessão do usuário");
            return res.json(contacts);
          });
        } else {
          console.error("API RuBOT não retornou dados de contatos esperados");

          // Em caso de falha, usamos o método padrão de buscar contatos do storage local
          const localContacts = await storage.getContacts(user.id);
          const enrichedContacts = await Promise.all(
            localContacts.map(async (contact) => {
              const contactRelation = await storage.getContact(
                user.id,
                contact.id,
              );
              return {
                ...contact,
                unreadCount: contactRelation?.unreadCount || 0,
                isGroup: contactRelation?.isGroup || false,
              };
            }),
          );

          // Armazenar os contatos na sessão
          if (!req.session.contacts) {
            req.session.contacts = {};
          }

          // Criar um objeto indexado pelo PHONE para acesso mais rápido
          const contactsMap = enrichedContacts.reduce(
            (acc: Record<string, User>, contact: User) => {
              if (contact.phone) {
                // Usar o telefone como chave (sem formatação)
                const phoneKey = contact.phone.replace(/\D/g, "");
                acc[phoneKey] = contact;
              } else {
                // Fallback para ID como string se não tiver telefone
                acc[String(contact.id)] = contact;
              }
              return acc;
            },
            {} as Record<string, User>,
          );

          // Armazenar na sessão
          req.session.contacts = contactsMap;

          // Salvar a sessão antes de responder
          req.session.save((err) => {
            if (err) {
              console.error("Erro ao salvar contatos locais na sessão:", err);
            }
            console.log("Contatos locais armazenados na sessão do usuário");
            return res.json(enrichedContacts);
          });
        }
      } catch (error) {
        console.error("Erro ao buscar contatos da API RuBOT:", error);

        // Verificar se é um erro de sessão expirada usando o handler centralizado
        if (
          error instanceof Error &&
          (error.name === "AuthenticationError" ||
            error.message.includes("SESSION_EXPIRED") ||
            error.message.toLowerCase().includes("401"))
        ) {
          return handleApiError(error, req, res);
        }

        // Em caso de outros erros, usar o método padrão
        const contacts = await storage.getContacts(user.id);

        // Enrich contacts with additional info like unread counts
        const enrichedContacts = await Promise.all(
          contacts.map(async (contact) => {
            const contactRelation = await storage.getContact(
              user.id,
              contact.id,
            );
            return {
              ...contact,
              unreadCount: contactRelation?.unreadCount || 0,
              isGroup: contactRelation?.isGroup || false,
            };
          }),
        );

        // Armazenar os contatos na sessão
        if (!req.session.contacts) {
          req.session.contacts = {};
        }

        // Criar um objeto indexado pelo PHONE para acesso mais rápido
        const contactsMap = enrichedContacts.reduce<Record<string, User>>(
          (acc, contact) => {
            if (contact.phone) {
              // Usar o telefone como chave (sem formatação)
              const phoneKey = contact.phone.replace(/\D/g, "");
              acc[phoneKey] = contact;
            } else {
              // Fallback para ID como string se não tiver telefone
              acc[String(contact.id)] = contact;
            }
            return acc;
          },
          {},
        );

        // Armazenar na sessão
        req.session.contacts = contactsMap;

        // Salvar a sessão antes de responder
        req.session.save((err) => {
          if (err) {
            console.error("Erro ao salvar contatos na sessão:", err);
          }
          console.log(
            "Contatos armazenados na sessão do usuário (fallback RuBOT)",
          );
          return res.json(enrichedContacts);
        });
      }
    } else {
      // Usuário não tem autenticação RuBOT, usar método padrão
      const contacts = await storage.getContacts(user.id);

      // Enrich contacts with additional info like unread counts
      const enrichedContacts = await Promise.all(
        contacts.map(async (contact) => {
          const contactRelation = await storage.getContact(user.id, contact.id);
          return {
            ...contact,
            unreadCount: contactRelation?.unreadCount || 0,
            isGroup: contactRelation?.isGroup || false,
          };
        }),
      );

      // Armazenar os contatos na sessão
      if (!req.session.contacts) {
        req.session.contacts = {};
      }

      // Criar um objeto indexado pelo PHONE para acesso mais rápido
      const contactsMap = enrichedContacts.reduce<Record<string, User>>(
        (acc, contact) => {
          if (contact.phone) {
            // Usar o telefone como chave (sem formatação)
            const phoneKey = contact.phone.replace(/\D/g, "");
            acc[phoneKey] = contact;
          } else {
            // Fallback para ID como string se não tiver telefone
            acc[String(contact.id)] = contact;
          }
          return acc;
        },
        {},
      );

      // Armazenar na sessão
      req.session.contacts = contactsMap;

      // Salvar a sessão antes de responder
      req.session.save((err) => {
        if (err) {
          console.error("Erro ao salvar contatos na sessão:", err);
        }
        console.log("Contatos armazenados na sessão do usuário (local)");
        return res.json(enrichedContacts);
      });
    }
  });

  app.get("/api/messages", ensureAuthenticated, async (req, res) => {
    const senderId = parseInt(req.query.senderId as string);
    const receiverId = parseInt(req.query.receiverId as string);
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    console.log("/api/messages", req.query);

    // if (isNaN(senderId) || isNaN(receiverId)) {
    //   return res.status(400).json({ message: "Invalid sender or receiver ID" });
    // }

    // Tenta obter o contato da sessão primeiro
    let contact: User | undefined;

    // Buscar o contato pelo ID convertido para string
    const receiverIdStr = String(receiverId);

    console.log("buscando na sessão", receiverId, req.session.contacts);

    // Primeiro tentamos encontrar o contato diretamente pelo ID como string
    if (req.session.contacts && req.session.contacts[receiverIdStr]) {
      console.log("Usando contato da sessão (ID) para buscar mensagens");
      contact = req.session.contacts[receiverIdStr];
    } else {
      // Se não encontrar pelo ID, percorrer os contatos procurando pelo ID numérico
      if (req.session.contacts) {
        // Procurar em todos os contatos da sessão
        for (const key in req.session.contacts) {
          const sessionContact = req.session.contacts[key];
          if (sessionContact && sessionContact.id === receiverId) {
            console.log("Contato encontrado na sessão através do ID numérico");
            contact = sessionContact;
            break;
          }
        }
      }

      // Se ainda não encontrou, busca do banco de dados
      if (!contact) {
        console.log(
          "Contato não encontrado na sessão, buscando no banco de dados",
        );
        contact = await storage.getUser(receiverId);
      }
    }

    // Verifica se o usuário tem autenticação RuBOT e se o contato tem metadados
    if (req.user?.rubotAuth && contact?.metadata) {
      try {
        // Busca as mensagens diretamente da API do RuBOT com suporte a paginação
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const messages = await fetchRuBOTMessages(
          req.user,
          contact,
          page,
          limit,
        );
        return res.json(messages);
      } catch (error) {
        console.error("Erro ao buscar mensagens do RuBOT:", error);

        // Verificar se é um erro de sessão expirada
        if (
          error instanceof Error &&
          (error.name === "AuthenticationError" ||
            error.message.includes("SESSION_EXPIRED") ||
            error.message.toLowerCase().includes("401"))
        ) {
          return handleApiError(error, req, res);
        }

        // Para outros erros, usar resposta de erro padrão
        return res.status(500).json({
          error: "API_ERROR",
          message: "Erro ao buscar mensagens",
          details: error instanceof Error ? error.message : String(error),
        });
      }
    } else {
      return res.status(400).json({
        message: "Informações necessárias para buscar mensagens indisponíveis",
        details: !req.user?.rubotAuth
          ? "Sem autenticação RuBOT"
          : "Contato sem metadados",
      });
    }
  });

  app.post("/api/sendmessages", ensureAuthenticated, async (req, res) => {
    log("vai enviar mensagem:" + req.body);

    try {
      console.log("vai enviar mensagem:", req.body);

      // Garantir que todas as propriedades esperadas estão presentes
      const messageData = {
        senderId: req.body.senderId,
        receiverId: req.body.receiverId,
        content: req.body.content || "",
        mediaUrl: req.body.mediaUrl || null,
        mediaType: req.body.mediaType || null,
        transcription: req.body.transcription || null,
        replyToId: req.body.replyToId || null,
        timestamp: req.body.timestamp
          ? new Date(req.body.timestamp)
          : new Date(),
        isRead: req.body.isRead || false,
      };

      // Enviar mensagem via BoltDesk API para canais externos
      try {
        const sender = await storage.getUser(messageData.senderId);
        const receiver = await storage.getUser(messageData.receiverId);
        console.log("Sender: ", sender);
        console.log("Receiver: ", receiver);

        if (sender && sender.rubotAuth) {
          const success = await sendMessageToBoltDesk(
            sender,
            messageData.receiverId,
            messageData.content,
            messageData.mediaType || "text",
          );

          if (success) {
            log(
              `Mensagem enviada com sucesso via BoltDesk API para ${messageData.receiverId}`,
              "express",
            );
          } else {
            log(
              `Falha ao enviar mensagem via BoltDesk API para ${messageData.receiverId}`,
              "express",
            );
          }
        }
      } catch (boltdeskError) {
        log(
          `Erro na integração BoltDesk: ${boltdeskError instanceof Error ? boltdeskError.message : "Erro desconhecido"}`,
          "express",
        );
        // Não bloquear o fluxo principal se a integração falhar
      }

      res.status(201).json(messageData);
    } catch (error) {
      if (error instanceof z.ZodError) {
        log("Validation error: " + JSON.stringify(error.errors));
        return res
          .status(400)
          .json({ message: "Invalid message data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating message" });
    }
  });

  app.patch("/api/messages/:id/read", async (req, res) => {
    const messageId = parseInt(req.params.id);
    if (isNaN(messageId)) {
      return res.status(400).json({ message: "Invalid message ID" });
    }

    const updatedMessage = await storage.markMessageAsRead(messageId);
    if (!updatedMessage) {
      return res.status(404).json({ message: "Message not found" });
    }

    // You might also want to update unread counts for the contact

    res.json(updatedMessage);
  });

  // Endpoint para download de arquivos via proxy
  app.get("/api/download", async (req, res) => {
    try {
      const { url, filename } = req.query;

      if (!url || typeof url !== "string") {
        return res.status(400).json({ message: "URL é obrigatória" });
      }

      console.log(`Iniciando download via proxy para: ${url}`);

      // Fazer requisição para o arquivo
      const response = await axios.get(url, {
        responseType: "stream",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "*/*",
        },
        timeout: 30000, // 30 segundos
      });

      // Definir headers para download
      const contentType =
        response.headers["content-type"] || "application/octet-stream";
      const contentLength = response.headers["content-length"];

      // Nome do arquivo baseado na URL ou parâmetro
      let downloadFilename = filename as string;
      if (!downloadFilename) {
        const urlPath = new URL(url).pathname;
        downloadFilename = urlPath.split("/").pop() || `download-${Date.now()}`;
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${downloadFilename}"`,
      );

      if (contentLength) {
        res.setHeader("Content-Length", contentLength);
      }

      // Pipe do stream da resposta para o cliente
      response.data.pipe(res);

      console.log(`Download iniciado com sucesso: ${downloadFilename}`);
    } catch (error) {
      console.error("Erro no download via proxy:", error);

      if (axios.isAxiosError(error)) {
        if (error.response) {
          return res.status(error.response.status).json({
            message: `Erro ao acessar arquivo: ${error.response.status}`,
          });
        } else if (error.request) {
          return res.status(504).json({
            message: "Timeout ou erro de conexão ao acessar arquivo",
          });
        }
      }

      res.status(500).json({ message: "Erro interno no download" });
    }
  });

  // Audio transcription route
  app.post(
    "/api/messages/:id/transcribe",
    upload.single("audio"),
    async (req, res) => {
      try {
        const messageId = parseInt(req.params.id);
        if (isNaN(messageId)) {
          return res.status(400).json({ message: "Invalid message ID" });
        }

        const message = await storage.getMessageById(messageId);
        if (!message) {
          return res.status(404).json({ message: "Message not found" });
        }

        // Only process audio type messages
        if (message.mediaType !== "audio") {
          return res
            .status(400)
            .json({ message: "Message is not an audio message" });
        }

        if (!req.file) {
          return res.status(400).json({ message: "No audio file provided" });
        }

        // Verificar se o cliente (receptor) tem a funcionalidade de transcrição de áudio habilitada
        const receiver = await storage.getUser(message.receiverId);
        if (!receiver) {
          return res.status(404).json({ message: "Receiver not found" });
        }

        // Se a transcrição não estiver habilitada para este cliente, retornar erro
        if (!receiver.enableAudioTranscription) {
          return res.status(403).json({
            message: "Audio transcription is not enabled for this client",
            enabledForClient: false,
          });
        }

        // Check if OpenAI API key is available
        if (!process.env.OPENAI_API_KEY) {
          return res
            .status(500)
            .json({ message: "OpenAI API key not configured" });
        }

        // Generate a unique filename for the temp file
        const timestamp = Date.now();
        const filename = `audio_${messageId}_${timestamp}.webm`;

        // Obter configurações específicas do cliente (como idioma) para a transcrição
        const clientSettings = receiver.clientSettings || {};
        // Verificar e extrair configurações do JSON
        const settings =
          typeof clientSettings === "string"
            ? JSON.parse(clientSettings)
            : (clientSettings as Record<string, any>);

        const language = settings.language || "pt-BR"; // Idioma padrão se não especificado
        const maxAudioLength = settings.maxAudioLength || 60; // Duração máxima em segundos, padrão 60s

        // Verificar se o arquivo de áudio não excede o limite de duração (implementação simplificada)
        // Em uma implementação real, você checaria a duração real do arquivo de áudio

        // Transcribe the audio file
        log(
          `Transcribing audio file for message ${messageId} in language ${language}...`,
          "express",
        );
        const transcription = await transcribeAudio(
          req.file.buffer,
          filename,
          language,
        );

        // Update the message with the transcription
        const updatedMessage = await storage.updateMessageTranscription(
          messageId,
          transcription,
        );

        // Notificar via WebSocket sobre a transcrição completada
        if (updatedMessage) {
          // Notificar o remetente
          sendMessageToUser(updatedMessage.senderId, {
            type: "transcription_complete",
            message: updatedMessage,
          });

          // Notificar o destinatário
          sendMessageToUser(updatedMessage.receiverId, {
            type: "transcription_complete",
            message: updatedMessage,
          });

          log(
            `Notificação de transcrição enviada via WebSocket para os usuários ${updatedMessage.senderId} e ${updatedMessage.receiverId}`,
            "express",
          );
        }

        res.json(updatedMessage);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        log(`Error transcribing audio: ${errorMessage}`, "express");
        res.status(500).json({
          message: `Failed to transcribe audio: ${errorMessage}`,
        });
      }
    },
  );

  app.get("/api/users/:userId/contacts/:contactId/media", ensureAuthenticated, ensureUserOwnershipParam("userId"), async (req, res) => {
    const user = await getUserByUuid(req.params.userId);
    const contactId = parseInt(req.params.contactId);

    if (!user || isNaN(contactId)) {
      return res.status(400).json({ message: "Invalid user or contact ID" });
    }

    const media = await storage.getSharedMedia(user.id, contactId);
    res.json(media);
  });

  // Contact Management routes
  app.get(
    "/api/contacts/manage",
    isAuthenticated,
    hasRubotAuth,
    async (req, res) => {
      try {
        const user = req.user as User;
        const boltApiService = BoltApiService.fromUser(req, user);

        if (!boltApiService) {
          return res.status(401).json({
            error: "Não foi possível acessar a API. Verifique a autenticação.",
          });
        }

        // Obter GUID da campanha
        const campanhaGuid =
          (req.query.campanhaGuid as string) ||
          user.rubotAuth?.campanhaAtual?.EncurtadorURLGUID ||
          (user.rubotAuth?.campanhas && user.rubotAuth.campanhas.length > 0
            ? user.rubotAuth.campanhas[0].EncurtadorURLGUID
            : "");

        if (!campanhaGuid) {
          return res.status(400).json({
            error: "GUID da campanha não encontrado",
          });
        }

        // Construir parâmetros de filtro com os nomes corretos da API (em inglês)
        // IMPORTANTE: API RuBOT sempre espera receber os 6 campos de pesquisa (mesmo que vazios)
        // REGRA ESPECIAL: ContactOriginService deve ser "0" quando vazio (não string vazia)
        const params: any = {
          // Campos de pesquisa obrigatórios (sempre enviados, ordem específica)
          ContactNumber: (req.query.ContactNumber as string) || "",
          ContactName: (req.query.ContactName as string) || "",
          ContactOriginService:
            (req.query.ContactOriginService as string) || "0",
          ContacServicetNumber:
            (req.query.ContacServicetNumber as string) || "", // Note: typo intencional
          ContactLastUser: (req.query.ContactLastUser as string) || "",
          ContactTag: (req.query.ContactTag as string) || "",
          // Parâmetros de paginação e ordenação
          OrderBy: (req.query.OrderBy as string) || "1",
          Skip: req.query.Skip ? parseInt(req.query.Skip as string) : 0,
          Count: req.query.Count ? parseInt(req.query.Count as string) : 20,
        };

        // Buscar contatos via API
        const result = await boltApiService.getContacts(campanhaGuid, params);

        res.json(result);
      } catch (error) {
        return handleApiError(error, req, res);
      }
    },
  );

  app.get(
    "/api/contacts/manage/:contactId",
    isAuthenticated,
    hasRubotAuth,
    async (req, res) => {
      try {
        const user = req.user as User;
        const boltApiService = BoltApiService.fromUser(req, user);

        if (!boltApiService) {
          return res.status(401).json({
            error: "Não foi possível acessar a API. Verifique a autenticação.",
          });
        }

        // Obter GUID da campanha
        const campanhaGuid =
          (req.query.campanhaGuid as string) ||
          user.rubotAuth?.campanhaAtual?.EncurtadorURLGUID ||
          (user.rubotAuth?.campanhas && user.rubotAuth.campanhas.length > 0
            ? user.rubotAuth.campanhas[0].EncurtadorURLGUID
            : "");

        if (!campanhaGuid) {
          return res.status(400).json({
            error: "GUID da campanha não encontrado",
          });
        }

        const contactId = req.params.contactId;

        console.log(`[DEBUG] Buscando detalhes do contato:`);
        console.log(`  - contactId recebido: ${contactId}`);
        console.log(`  - campanhaGuid: ${campanhaGuid}`);
        console.log(`  - userGuid: ${user.rubotAuth?.userGuid}`);

        // Buscar dados do contato via API
        const result = await boltApiService.getContactById(
          campanhaGuid,
          contactId,
        );

        console.log(`[DEBUG] Resposta da API RuBOT:`, {
          hasContact: !!result.Contact,
          contactIdRetornado: result.Contact?.id_contato,
          hasMessages: result.Messages?.length > 0,
          firstMessage: result.Messages?.[0],
        });

        // Se o contato retornado está vazio (404 da API RuBOT), retornar erro amigável
        if (!result.Contact || !result.Contact.id_contato) {
          console.warn(
            `[WARN] API RuBOT retornou contato vazio para ID: ${contactId}`,
          );
          console.warn(`[WARN] Messages da API:`, result.Messages);
          return res.status(404).json({
            error: "Contato não encontrado",
            messages: result.Messages,
            debug: {
              contactId,
              campanhaGuid,
            },
          });
        }

        res.json(result);
      } catch (error) {
        return handleApiError(error, req, res);
      }
    },
  );

  // Rota para atualizar contato
  app.put(
    "/api/contacts/manage/:contactId",
    isAuthenticated,
    hasRubotAuth,
    async (req, res) => {
      try {
        const user = req.user as User;
        const boltApiService = BoltApiService.fromUser(req, user);

        if (!boltApiService) {
          return res.status(401).json({
            error: "Não foi possível acessar a API. Verifique a autenticação.",
          });
        }

        // Obter GUID da campanha
        const campanhaGuid =
          (req.query.campanhaGuid as string) ||
          user.rubotAuth?.campanhaAtual?.EncurtadorURLGUID ||
          (user.rubotAuth?.campanhas && user.rubotAuth.campanhas.length > 0
            ? user.rubotAuth.campanhas[0].EncurtadorURLGUID
            : "");

        if (!campanhaGuid) {
          return res.status(400).json({
            error: "GUID da campanha não encontrado",
          });
        }

        const contactId = req.params.contactId;
        const updateData = req.body;

        // Atualizar contato via API RuBOT
        const result = await boltApiService.atualizaContato(campanhaGuid, {
          id_contato: contactId,
          ...updateData,
        });

        res.json(result);
      } catch (error) {
        return handleApiError(error, req, res);
      }
    },
  );

  // Rota para contagem de tickets
  app.get(
    "/api/tickets/count",
    isAuthenticated,
    hasRubotAuth,
    async (req, res) => {
      try {
        const user = req.user as User;
        const boltApiService = BoltApiService.fromUser(req, user);

        if (!boltApiService) {
          return res.status(401).json({
            error: "Não foi possível acessar a API. Verifique a autenticação.",
          });
        }

        const campanhaGuid =
          (req.query.campanhaGuid as string) ||
          user.rubotAuth?.campanhaAtual?.EncurtadorURLGUID ||
          (user.rubotAuth?.campanhas && user.rubotAuth.campanhas.length > 0
            ? user.rubotAuth.campanhas[0].EncurtadorURLGUID
            : "");

        if (!campanhaGuid) {
          return res.status(400).json({
            error: "GUID da campanha não encontrado",
          });
        }

        const result = await boltApiService.getTicketsCount(campanhaGuid);
        res.json(result);
      } catch (error) {
        // Não invalidar a sessão se o endpoint TicketsCount falhar
        // Apenas retornar zeros silenciosamente para não bloquear o login
        console.error("Erro ao buscar contagem de tickets (não fatal):", error);
        return res.json({
          EmAtendimento: 0,
          Fila: 0,
          Encerrados: 0,
          Bot: 0,
          Grupo: 0,
        });
      }
    },
  );

  // Tag routes
  app.get("/api/users/:userId/tags", ensureAuthenticated, ensureUserOwnershipParam("userId"), async (req, res) => {
    const user = await getUserByUuid(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const tags = await storage.getTags(user.id);
    res.json(tags);
  });

  app.post("/api/users/:userId/tags", isAuthenticated, ensureUserOwnershipParam("userId"), async (req, res) => {
    try {
      const user = await getUserByUuid(req.params.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tagData = insertTagSchema.parse({
        ...req.body,
        userId: user.id,
        createdAt: new Date(),
      });

      const newTag = await storage.createTag(tagData);
      res.status(201).json(newTag);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res
          .status(400)
          .json({ message: "Invalid tag data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating tag" });
    }
  });

  app.get(
    "/api/contacts/:contactId/tags",
    isAuthenticated,
    async (req, res) => {
      const contactId = parseInt(req.params.contactId);
      if (isNaN(contactId)) {
        return res.status(400).json({ message: "Invalid contact ID" });
      }

      const tags = await storage.getContactTags(contactId);
      res.json(tags);
    },
  );

  app.post(
    "/api/contacts/:contactId/tags/:tagId",
    isAuthenticated,
    async (req, res) => {
      try {
        const contactId = parseInt(req.params.contactId);
        const tagId = parseInt(req.params.tagId);

        if (isNaN(contactId) || isNaN(tagId)) {
          return res.status(400).json({ message: "Invalid contact or tag ID" });
        }

        const tag = await storage.getTag(tagId);
        if (!tag) {
          return res.status(404).json({ message: "Tag not found" });
        }

        const contactTag = await storage.addTagToContact(contactId, tagId);
        res.status(201).json(contactTag);
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error adding tag to contact" });
      }
    },
  );

  app.delete(
    "/api/contacts/:contactId/tags/:tagId",
    isAuthenticated,
    async (req, res) => {
      const contactId = parseInt(req.params.contactId);
      const tagId = parseInt(req.params.tagId);

      if (isNaN(contactId) || isNaN(tagId)) {
        return res.status(400).json({ message: "Invalid contact or tag ID" });
      }

      const removed = await storage.removeTagFromContact(contactId, tagId);
      if (!removed) {
        return res
          .status(404)
          .json({ message: "Tag not associated with contact" });
      }

      res.status(204).end();
    },
  );

  // Authentication is now handled by passport in auth.ts

  // Função auxiliar para enviar mensagens via BoltDesk API usando EnviarMensagem
  async function sendMessageToBoltDesk(
    user: User,
    contact: User,
    messageContent: string,
    messageType: string = "text",
  ): Promise<boolean> {
    try {
      console.log("sendMessageBoltDesk", "User", user);

      if (!user.rubotAuth?.token || !contact) {
        log(
          `Dados insuficientes para enviar mensagem via BoltDesk: token=${!!user.rubotAuth?.token}, phone=${!!contact.phone}`,
          "express",
        );
        return false;
      }

      const urlService = getUrlService(
        user.rubotAuth.campanhaAtual?.EncurtadorURLWhatsOficial || "",
      );
      const url = `${urlService}/boltapi/chat/v1/EnviarMensagem/${user.rubotAuth.campanhaAtual?.EncurtadorURLGUID}`;

      // Codificar mensagem em base64 conforme especificação da API
      const mensagem64 = Buffer.from(messageContent, "utf8").toString("base64");

      // Estrutura de dados para EnviarMensagem conforme API spec
      const requestData = {
        origem_servico: 1, // 1 para WhatsApp (conforme padrão da API)
        numero_telefone: contact,
        mensagem64: mensagem64,
        resposta_codigo: 0, // Código padrão para nova mensagem
      };

      console.log("Dados do request", url, requestData, user.rubotAuth.token);
      const response = await axios.post(url, requestData, {
        headers: {
          Authorization: `Bearer ${user.rubotAuth.token}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      });

      if (response.status === 200 && response.data) {
        log(
          `Mensagem enviada com sucesso via BoltDesk para ${contact.phone}. Código da mensagem: ${response.data.codigo_mensagem}`,
          "express",
        );
        log(`Resposta do RuBOT: ${response.data.RubotResponse}`, "express");
        return true;
      } else {
        log(
          `Erro ao enviar mensagem via BoltDesk: Status ${response.status}`,
          "express",
        );
        return false;
      }
    } catch (error) {
      log(
        `Erro ao enviar mensagem via BoltDesk API: ${error instanceof Error ? error.message : "Erro desconhecido"}`,
        "express",
      );
      if (axios.isAxiosError(error) && error.response) {
        log(
          `Detalhes do erro HTTP: Status ${error.response.status}, Data: ${JSON.stringify(error.response.data)}`,
          "express",
        );
      }
      return false;
    }
  }

  // Função para buscar mensagens da API do RuBOT
  async function fetchRuBOTMessages(
    user: User,
    contact: User,
    page: number = 1,
    limit: number = 20,
  ): Promise<Message[]> {
    // Verifica se o contato tem os metadados necessários
    let celular = contact.phone; // Usar o telefone direto do contato
    let campanhaGuid = "";

    if (contact.metadata) {
      // Parse dos metadados do contato se estiverem disponíveis
      try {
        const metadata = JSON.parse(contact.metadata as string);
        // Se o celular não estiver definido, tentamos pegá-lo dos metadados
        if (!celular) {
          celular = metadata.celular;
        }
        // Sempre pegamos campanhaGuid dos metadados
        campanhaGuid = metadata.campanhaGuid;
      } catch (error) {
        console.error("Erro ao analisar metadados do contato:", error);
      }
    } else if (user.rubotAuth?.campanhaAtual?.EncurtadorURLGUID) {
      // Se não tiver metadados mas tiver a campanha na autenticação, usamos ela
      campanhaGuid = user.rubotAuth.campanhaAtual.EncurtadorURLGUID;
    }

    if (!celular || !campanhaGuid) {
      throw new Error(
        "Informações insuficientes para buscar mensagens (telefone ou campanha ausente)",
      );
    }

    // Obter a URL do serviço RuBOT
    const urlService = getUrlService("rubot.com.br"); // Usando o domínio padrão

    // Verificar se o usuário tem rubotAuth definido
    if (!user.rubotAuth) {
      throw new Error("Autenticação não encontrada para o usuário");
    }

    // Configuração do cabeçalho com token de autenticação
    const config = {
      headers: {
        "Content-Type": "application/json",
        Authorization: `OAuth ${user.rubotAuth.token}`,
        Accept: "application/json, text/plain, */*",
      },
    };
    // Parâmetros da requisição
    const params = {};

    console.log(
      `Buscando mensagens do RuBOT para celular=${celular}, campanhaGuid=${campanhaGuid}`,
    );
    console.log(
      `Parâmetros para API ListaMensagens:`,
      JSON.stringify(params, null, 2),
    );
    // Construir a URL final com o celular
    const finalUrl = `${urlService}/Boltapi/chat/v1/ListaMensagens/${campanhaGuid}/${celular}`;
    // Gerar o comando cURL equivalente para debug
    const curlCommand = `curl -X POST \\
      "${finalUrl}" \\
      -H "Content-Type: application/json" \\
      -H "Authorization: OAuth ${user.rubotAuth.token}" \\
      -d '${JSON.stringify(params)}'`;

    console.log("Comando cURL equivalente:");
    console.log(curlCommand);

    try {
      const response = await axios.post(finalUrl, params, config);

      // Log da resposta
      console.log("Status da resposta:", response.status);
      console.log(
        "Headers da resposta:",
        JSON.stringify(response.headers, null, 2),
      );
      console.log("Conteúdo da resposta:", response.data);
      console.log("Tamanho da resposta:", response.data.length);
      return processarRespostaAPI(response, user, contact);
    } catch (error: any) {
      console.error("Erro ao chamar API ListaMensagens:", error.message);
      if (error.response) {
        console.error("Status do erro:", error.response.status);
        console.error(
          "Headers da resposta de erro:",
          JSON.stringify(error.response.headers, null, 2),
        );
        console.error(
          "Dados da resposta de erro:",
          JSON.stringify(error.response.data).substring(0, 1000),
        );
      }
      return []; // Retornar array vazio se houver erro
    }
  }

  // Função auxiliar para processar a resposta da API
  function processarRespostaAPI(
    response: any,
    user: User,
    contact: User,
  ): Message[] {
    // Garantir que temos uma resposta válida
    if (!response || !response.data) {
      console.error("Resposta da API inválida ou vazia");
      return [];
    }

    // Determinar se estamos usando a nova API ou a antiga
    const isNewApi = Array.isArray(response.data.Mensagens);
    const messageData = isNewApi
      ? response.data?.Mensagens
      : response.data?.SdtChatMessageReact || [];

    console.log(
      `Resposta da API de mensagens recebida. Formato: ${isNewApi ? "Nova API (array)" : "API antiga (objeto)"}, Total de mensagens: ${messageData.length}`,
    );

    // Mapear as mensagens da API para o formato da nossa aplicação
    const messages: Message[] = [];

    if (messageData.length > 0) {
      // Converter e retornar as mensagens
      messageData.forEach((msg: any) => {
        // Determinar se a mensagem é do cliente ou do atendente
        // No novo formato: mensagens do tipo 'pergunta' são do cliente e tipo 'resposta' são do atendente
        const isFromClient = msg.tipo_mensagem === "pergunta";

        // Determinar o tipo de mensagem e mídia
        let mediaType: string | null = null;
        let mediaUrl: string | null = null;

        // Mapear o tipo de mídia do novo formato
        switch (msg.tipo_midia_mensagem?.toLowerCase()) {
          case "imagem":
            mediaType = "image";
            mediaUrl = msg.url_midia_mensagem || msg.texto_mensagem;
            break;
          case "audio":
          case "áudio":
            mediaType = "audio";
            mediaUrl = msg.url_midia_mensagem || msg.texto_mensagem;
            break;
          case "video":
          case "vídeo":
            mediaType = "video";
            mediaUrl = msg.url_midia_mensagem || msg.texto_mensagem;
            break;
          case "file":
          case "arquivo":
          case "documento":
            mediaType = "file";
            mediaUrl = msg.url_midia_mensagem || msg.texto_mensagem;
            break;
          case "v-card":
          case "vcard":
          case "contact":
          case "contato":
            mediaType = "vcard";
            mediaUrl = null; // v-card não tem URL, só o conteúdo
            break;
          case "texto":
          default:
            mediaType = null;
            mediaUrl = null;
        }

        // Extrair o conteúdo da mensagem
        let content = msg.texto_mensagem || "";

        // Para arquivos, usar o nome do arquivo como conteúdo se disponível
        if (mediaType === "file" && msg.file_name) {
          content = msg.file_name;
        }

        // Criar objeto de mensagem no formato da aplicação
        messages.push({
          id: Date.now() + Math.floor(Math.random() * 1000), // Gerar ID único
          senderId: isFromClient ? contact.id : user.id,
          receiverId: isFromClient ? user.id : contact.id,
          content: content,
          mediaUrl: mediaUrl,
          mediaType: mediaType,
          timestamp: new Date(msg.horario_Mensagem || msg.horario_mensagem),
          isRead: true,
          replyToId: null,
          transcription: null,
          metadata: JSON.stringify({
            tipo_mensagem: msg.tipo_mensagem,
            tipo_midia_original: msg.tipo_midia_mensagem,
            file_name: msg.file_name || null,
            file_thumb: msg.file_thumb || null,
          }),
        });
      });
    }

    // Ordenar mensagens por data
    return messages.sort((a, b) => {
      const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return timeA - timeB;
    });
  }

  // Webhook para receber mensagens de sistemas externos (RuBOT)
  // Usa validação especial para webhook em vez de autenticação de usuário
  app.post("/api/webhook/message", validateWebhook, async (req, res) => {
    try {
      const {
        campanhaGuid,
        message,
        userId,
        mediaUrl = null,
        mediaType = null,
      } = req.body;

      if (!campanhaGuid) {
        return res.status(400).json({
          success: false,
          message: "O campo campanhaGuid é obrigatório",
        });
      }

      if (!message && !mediaUrl) {
        return res.status(400).json({
          success: false,
          message: "É necessário fornecer message ou mediaUrl",
        });
      }

      // Decodificar mensagem de Base64
      let decodedMessage = "";
      if (message) {
        try {
          // Verificar se a mensagem é base64 válida
          if (/^[A-Za-z0-9+/=]+$/.test(message.trim())) {
            // Decodificar de base64 para UTF-8
            const buffer = Buffer.from(message, "base64");
            decodedMessage = buffer.toString("utf-8");
            log(
              `Mensagem decodificada de base64: "${decodedMessage}"`,
              "express",
            );
          } else {
            // Se não for base64 válido, usar a mensagem original
            decodedMessage = message;
            log(
              `Mensagem não estava em formato base64, usando o original`,
              "express",
            );
          }
        } catch (error: any) {
          // Em caso de erro na decodificação, usar a mensagem original
          log(
            `Erro ao decodificar mensagem base64: ${error.message || "Erro desconhecido"}`,
            "express",
          );
          decodedMessage = message;
        }
      }

      // Mapear o campanhaGuid para o usuário do sistema
      // Aqui você pode ter uma tabela ou mapeamento para identificar
      // qual usuário do sistema corresponde ao campanhaGuid

      // Para demonstração, vamos considerar um mapeamento fixo
      // Em produção, isso viria de um banco de dados
      const receiverId = userId || 1; // UserId do destinatário ou padrão
      const botId = 2; // ID do bot no sistema (por exemplo Sarah)

      // Criar a mensagem no formato do sistema
      const newMessage = await storage.createMessage({
        senderId: botId,
        receiverId: receiverId,
        content: decodedMessage || "",
        mediaUrl: mediaUrl,
        mediaType: mediaType,
        timestamp: new Date(),
        isRead: false,
        // Metadados específicos para integração
        metadata: JSON.stringify({
          campanhaGuid: campanhaGuid,
          source: "webhook",
          externalSystem: "RuBOT",
          originalMessageFormat: message !== decodedMessage ? "base64" : "text",
        }),
      });

      // Notificar o usuário via WebSocket
      sendMessageToUser(receiverId, {
        type: "new_message",
        message: newMessage,
      });

      // Log de mensagem recebida
      log(
        `Mensagem de webhook recebida e processada para campanhaGuid: ${campanhaGuid}`,
        "express",
      );

      // Retornar sucesso
      res.status(201).json({
        success: true,
        message: "Mensagem processada com sucesso",
        messageId: newMessage.id,
      });
    } catch (error) {
      console.error("Erro ao processar mensagem via webhook:", error);
      res.status(500).json({
        success: false,
        message: "Erro interno ao processar mensagem",
      });
    }
  });

  // Endpoint para atualizar a campanha atual do usuário
  app.post("/api/user/campanha", ensureAuthenticated, async (req, res) => {
    try {
      const { campanhaGuid } = req.body;
      const user = req.user as User;

      if (!user.rubotAuth) {
        return res.status(400).json({
          success: false,
          message: "Usuário não autenticado",
        });
      }

      // Encontrar a campanha com o GUID fornecido
      const campanha = user.rubotAuth!.campanhas.find(
        (c) => c.EncurtadorURLGUID === campanhaGuid,
      );

      if (campanhaGuid && !campanha) {
        return res.status(404).json({
          success: false,
          message: "Campanha não encontrada",
        });
      }

      // Atualizar a campanha atual na sessão
      if (req.user && user.rubotAuth) {
        // Usamos o operador de não-nulidade, já que verificamos acima
        user.rubotAuth!.campanhaAtual = campanha;

        // Salvar na sessão
        req.session.save((err) => {
          if (err) {
            console.error("Erro ao salvar sessão:", err);
            return res.status(500).json({
              success: false,
              message: "Erro ao atualizar campanha na sessão",
            });
          }

          return res.status(200).json({
            success: true,
            message: "Campanha atualizada com sucesso",
            campanha,
          });
        });
      } else {
        return res.status(400).json({
          success: false,
          message: "Não foi possível atualizar a campanha",
        });
      }
    } catch (error) {
      console.error("Erro ao atualizar campanha:", error);
      res.status(500).json({
        success: false,
        message: "Erro interno do servidor",
      });
    }
  });

  // Endpoint para enviar resposta às mensagens do RuBOT
  // Usa validação especial para webhook em vez de autenticação de usuário
  app.post("/api/webhook/response", validateWebhook, async (req, res) => {
    try {
      const {
        messageId, // ID da mensagem original que está sendo respondida
        content, // Conteúdo da resposta
        campaignGuid, // Campanha associada à mensagem original
        metadata = {}, // Metadados adicionais
      } = req.body;

      if (!messageId) {
        return res.status(400).json({
          success: false,
          message: "O campo messageId é obrigatório",
        });
      }

      if (!content) {
        return res.status(400).json({
          success: false,
          message: "O campo content é obrigatório",
        });
      }

      // Converter conteúdo para base64 antes de enviar de volta ao sistema externo
      const contentBase64 = Buffer.from(content).toString("base64");

      // Aqui você implementaria a lógica para enviar esta resposta para o seu sistema RuBOT
      // Por exemplo, fazendo uma chamada HTTP para o endpoint do RuBOT

      // Em uma implementação real, você faria algo como:
      /*
      const response = await fetch('https://desenvolvimento.rubot.com.br/homologacore/api/response', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_API_KEY'
        },
        body: JSON.stringify({
          messageId: messageId,
          content: contentBase64,
          campaignGuid: campaignGuid,
          timestamp: new Date().toISOString()
        })
      });
      
      const responseData = await response.json();
      */

      // Para fins de demonstração, apenas logamos a resposta
      log(
        `Resposta enviada para o sistema RuBOT: messageId=${messageId}, conteúdo em base64=${contentBase64}`,
        "express",
      );

      // Retornar sucesso
      res.status(200).json({
        success: true,
        message: "Resposta enviada com sucesso para o sistema externo",
        originalMessageId: messageId,
        encodedResponse: contentBase64,
      });
    } catch (error) {
      console.error("Erro ao processar resposta:", error);
      res.status(500).json({
        success: false,
        message: "Erro interno ao processar resposta",
      });
    }
  });

  // Endpoint para consultar mapeamento de campanhaGuid
  // Usa validação especial para webhook em vez de autenticação de usuário
  app.get("/api/webhook/campaigns", validateWebhook, async (req, res) => {
    try {
      // Aqui retornaríamos a lista de campanhas mapeadas
      // Em um sistema real, isso viria de um banco de dados

      res.json({
        campaigns: [
          {
            campanhaGuid: "cam-001",
            userId: 1,
            name: "Campanha Principal",
            active: true,
          },
          {
            campanhaGuid: "cam-002",
            userId: 3,
            name: "Campanha Secundária",
            active: true,
          },
        ],
      });
    } catch (error) {
      console.error("Erro ao consultar campanhas:", error);
      res.status(500).json({ message: "Erro interno ao consultar campanhas" });
    }
  });

  // Rota para atualizar as configurações de transcrição de áudio de um usuário
  // Rota para salvar a preferência de tema do usuário
  app.patch(
    "/api/users/:userId/theme",
    ensureAuthenticated,
    ensureUserOwnershipParam("userId"),
    async (req, res) => {
      try {
        const user = await getUserByUuid(req.params.userId);
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        const { theme } = req.body;

        if (!theme || (theme !== "light" && theme !== "dark")) {
          return res.status(400).json({
            message: 'Invalid theme value. Must be "light" or "dark"',
          });
        }

        // Atualiza as configurações do usuário para incluir o tema
        const clientSettings =
          typeof user.clientSettings === "string"
            ? JSON.parse(user.clientSettings)
            : (user.clientSettings as Record<string, any>) || {};

        // Atualiza o tema nas configurações
        clientSettings.theme = theme;

        // Salva as configurações atualizadas
        const updatedUser = await storage.updateUser(user.id, {
          clientSettings: clientSettings,
        });

        res.json({
          success: true,
          message: "Theme preference saved successfully",
          theme,
        });
      } catch (error) {
        console.error("Error saving theme preference:", error);
        res.status(500).json({ message: "Error saving theme preference" });
      }
    },
  );

  app.patch(
    "/api/users/:userId/transcription-settings",
    ensureAuthenticated,
    ensureUserOwnershipParam("userId"),
    async (req, res) => {
      try {
        const user = await getUserByUuid(req.params.userId);
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        const { enableAudioTranscription, clientSettings } = req.body;

        // Validar que enableAudioTranscription é booleano
        if (typeof enableAudioTranscription !== "boolean") {
          return res.status(400).json({
            message: "enableAudioTranscription must be a boolean value",
          });
        }

        // Validar que clientSettings contém os campos necessários
        if (clientSettings && typeof clientSettings === "object") {
          // Validar idioma
          if (
            clientSettings.language &&
            !["pt-BR", "en-US", "es-ES"].includes(clientSettings.language)
          ) {
            return res.status(400).json({
              message: "Invalid language. Must be one of: pt-BR, en-US, es-ES",
            });
          }

          // Validar duração máxima do áudio
          if (
            clientSettings.maxAudioLength &&
            (typeof clientSettings.maxAudioLength !== "number" ||
              clientSettings.maxAudioLength < 10 ||
              clientSettings.maxAudioLength > 180)
          ) {
            return res.status(400).json({
              message:
                "Invalid maxAudioLength. Must be a number between 10 and 180 seconds",
            });
          }
        }

        // Atualizar o usuário com as novas configurações
        const updatedUser = await storage.updateUser(user.id, {
          enableAudioTranscription,
          clientSettings,
        });

        if (!updatedUser) {
          return res.status(500).json({ message: "Failed to update user" });
        }

        // Remover senha antes de retornar
        const { password: _, ...userWithoutPassword } = updatedUser;

        res.json({
          message: "Transcription settings updated successfully",
          user: userWithoutPassword,
        });
      } catch (error) {
        console.error("Error updating transcription settings:", error);
        res.status(500).json({ message: "Internal server error" });
      }
    },
  );

  // Endpoint para buscar contatos por status (em atendimento, encerrados, fila)
  app.get(
    "/api/users/:id/contacts/status/:status",
    ensureAuthenticated,
    ensureUserOwnership,
    async (req, res) => {
      const user = await getUserByUuid(req.params.id);
      const status = req.params.status; // 'inProgress', 'closed', 'queue'

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Mapear status do frontend para formato da API do RuBOT
      const statusMapping: Record<string, string> = {
        inProgress: "A", // Em atendimento
        closed: "F", // Encerrados
        queue: "I", // Fila
      };

      const apiStatus = statusMapping[status] || "A";

      // Redirecionar para o endpoint principal com query param de status
      req.query.status = apiStatus;

      // Redirecionar para o endpoint principal de contatos
      res.redirect(
        307,
        `/api/users/${req.params.id}/contacts?status=${apiStatus}`,
      );
    },
  );

  // -------------------- API de Departamentos --------------------

  // Listar Departamentos (com paginação e filtro de busca)
  app.get("/api/departamentos", ensureAuthenticated, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || "";

      // Validar parâmetros
      if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({
          message:
            "Invalid pagination parameters. Page must be >= 1 and limit must be between 1 and 100.",
        });
      }

      const result = await storage.getDepartamentos(page, limit, search);

      // Retornar resultado paginado com metadados
      res.json({
        data: result.data,
        meta: {
          total: result.total,
          page,
          limit,
          totalPages: Math.ceil(result.total / limit),
        },
      });
    } catch (error) {
      console.error("Error fetching departamentos:", error);
      res.status(500).json({ message: "Erro ao buscar departamentos" });
    }
  });

  // Obter um departamento específico
  app.get(
    "/api/departamentos/:codigo",
    ensureAuthenticated,
    async (req, res) => {
      try {
        const codigo = parseInt(req.params.codigo);

        if (isNaN(codigo)) {
          return res
            .status(400)
            .json({ message: "Código de departamento inválido" });
        }

        const departamento = await storage.getDepartamento(codigo);

        if (!departamento) {
          return res
            .status(404)
            .json({ message: "Departamento não encontrado" });
        }

        res.json(departamento);
      } catch (error) {
        console.error("Error fetching departamento:", error);
        res.status(500).json({ message: "Erro ao buscar departamento" });
      }
    },
  );

  // Criar novo departamento
  app.post("/api/departamentos", ensureAuthenticated, async (req, res) => {
    try {
      const departamentoData = insertDepartamentoSchema.parse(req.body);

      const novoDepartamento =
        await storage.createDepartamento(departamentoData);

      res.status(201).json(novoDepartamento);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Dados inválidos para o departamento",
          errors: error.errors,
        });
      }

      console.error("Error creating departamento:", error);
      res.status(500).json({ message: "Erro ao criar departamento" });
    }
  });

  // Atualizar departamento existente
  app.put(
    "/api/departamentos/:codigo",
    ensureAuthenticated,
    async (req, res) => {
      try {
        const codigo = parseInt(req.params.codigo);

        if (isNaN(codigo)) {
          return res
            .status(400)
            .json({ message: "Código de departamento inválido" });
        }

        // Verificar se o departamento existe
        const departamentoExistente = await storage.getDepartamento(codigo);

        if (!departamentoExistente) {
          return res
            .status(404)
            .json({ message: "Departamento não encontrado" });
        }

        // Validar os dados de atualização usando o schema
        const dadosAtualizacao = insertDepartamentoSchema.parse(req.body);

        // Atualizar o departamento
        const departamentoAtualizado = await storage.updateDepartamento(
          codigo,
          dadosAtualizacao,
        );

        res.json(departamentoAtualizado);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return res.status(400).json({
            message: "Dados inválidos para atualização do departamento",
            errors: error.errors,
          });
        }

        console.error("Error updating departamento:", error);
        res.status(500).json({ message: "Erro ao atualizar departamento" });
      }
    },
  );

  // Excluir departamento
  app.delete(
    "/api/departamentos/:codigo",
    ensureAuthenticated,
    async (req, res) => {
      try {
        const codigo = parseInt(req.params.codigo);

        if (isNaN(codigo)) {
          return res
            .status(400)
            .json({ message: "Código de departamento inválido" });
        }

        // Verificar se o departamento existe
        const departamentoExistente = await storage.getDepartamento(codigo);

        if (!departamentoExistente) {
          return res
            .status(404)
            .json({ message: "Departamento não encontrado" });
        }

        // Excluir o departamento
        const sucesso = await storage.deleteDepartamento(codigo);

        if (sucesso) {
          res.status(204).send(); // 204 No Content (sucesso sem corpo de resposta)
        } else {
          res.status(500).json({ message: "Erro ao excluir departamento" });
        }
      } catch (error) {
        console.error("Error deleting departamento:", error);
        res.status(500).json({ message: "Erro ao excluir departamento" });
      }
    },
  );

  // Rotas para envio de feedback com suporte a upload de arquivos
  // Esta rota agora exige autenticação para garantir a segurança da API
  // Rota de feedback com upload de arquivo
  app.post("/api/feedback", isAuthenticated, (req, res) => {
    try {
      console.log("Recebendo solicitação de feedback");
      upload.single("mediaFile")(req, res, (err) => {
        if (err) {
          console.error("Erro no upload do arquivo:", err);
          return res.status(400).json({ success: false, message: err.message });
        }

        console.log("Upload de arquivo processado:", req.file ? "Sim" : "Não");
        submitFeedback(req, res);
      });
    } catch (error) {
      console.error("Erro no processamento de feedback:", error);
      res
        .status(500)
        .json({ success: false, message: "Erro interno no servidor" });
    }
  });

  // A rota de feedback autenticado foi migrada para a rota principal de feedback

  // ===== Rotas para a API Boltapi =====

  // ----- Rotas para Campanhas -----
  app.get(
    "/api/boltapi/campanhas",
    ensureAuthenticated,
    BoltApiController.listaCampanhas,
  );
  app.get(
    "/api/boltapi/campanhas/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.listaCampanhasById,
  );

  // ----- Rotas para Usuários -----
  app.get(
    "/api/boltapi/usuarios",
    ensureAuthenticated,
    BoltApiController.listaUsuarios,
  );
  app.post(
    "/api/boltapi/usuarios/buscar",
    ensureAuthenticated,
    BoltApiController.listaUsuariosWithParams,
  );
  app.get(
    "/api/boltapi/usuarios/campanha/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.retornaUsuarios,
  );

  // ----- Rotas para Tags -----
  app.get(
    "/api/boltapi/tags/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.retornaTags,
  );

  // ----- Rotas para Departamentos -----
  app.get(
    "/api/boltapi/departamentos",
    ensureAuthenticated,
    BoltApiController.listaDepartamentos,
  );

  // ----- Rotas para Contatos -----
  app.post(
    "/api/boltapi/contatos/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.listaContatos,
  );
  app.post(
    "/api/boltapi/contatos/:campanhaGuid/atualizar",
    ensureAuthenticated,
    BoltApiController.atualizaContato,
  );

  // ----- Rotas para Atendimentos -----
  app.post(
    "/api/boltapi/atendimentos/fila/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.assumirFila,
  );
  app.post(
    "/api/boltapi/atendimentos/assumir",
    ensureAuthenticated,
    BoltApiController.assumirAtendimento,
  );
  app.post(
    "/api/boltapi/atendimentos/encerrar/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.encerrarAtendimento,
  );
  app.post(
    "/api/boltapi/atendimentos/transferir",
    ensureAuthenticated,
    BoltApiController.alterarAtendente,
  );
  app.post(
    "/api/boltapi/atendimentos/estender/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.estenderHorarioAtendimento,
  );

  // ----- Rotas para Mensagens -----
  app.get(
    "/api/boltapi/mensagens/modelos/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.modeloMensagens,
  );
  app.get(
    "/api/boltapi/mensagens/rapidas/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.rapidResponses,
  );
  app.post(
    "/api/boltapi/mensagens/listar/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.listaMensagens,
  );
  app.post(
    "/api/boltapi/mensagens/template/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.enviarMensagemTemplate,
  );
  app.post(
    "/api/boltapi/mensagens/visualizar/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.marcarVisualizado,
  );

  // ----- Rotas para Ações Especiais -----
  app.get(
    "/api/boltapi/usuario/campanha/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.atualizaCampanhaUsuarioChat,
  );
  app.post(
    "/api/boltapi/pesquisa-satisfacao/:campanhaGuid",
    ensureAuthenticated,
    BoltApiController.enviarPesquisaDeSatisfacao,
  );

  // ----- Rotas para Usuário -----
  app.post(
    "/api/boltapi/usuario/:userId/status",
    ensureAuthenticated,
    BoltApiController.updateUserChatStatus,
  );

  // ----- Rota para Logoff -----
  app.get("/api/boltapi/logoff", ensureAuthenticated, BoltApiController.logoff);

  // ===== Webhook de Notificações =====
  // Endpoint para receber notificações do servidor de produção
  // e enviar via WebSocket para usuários conectados
  app.post(
    "/api/webhooks/notifications",
    validateWebhookSecret,
    async (req, res) => {
      try {
        //console.error("payload", req.body);

        if (req.body) {
          // Trim whitespace from every userId
          if (req.body.userIds) {
            req.body.userIds = req.body.userIds.map((id: string) => id.trim());
          }
          // // Remove spaces from string fields in req.body
          // for (const key in req.body) {
          //   if (typeof req.body[key] === "string") {
          //     req.body[key] = req.body[key].trim();
          //   }
          // }
        }

        console.error("payload", req.body);
        const validationResult = webhookNotificationSchema.safeParse(req.body);
        validationResult.success = true;
        if (!validationResult.success) {
          log(
            `Webhook notification - payload inválido: ${validationResult.error.message}`,
            "express",
          );
          return res.status(400).json({
            success: false,
            error: "Payload inválido",
            details: validationResult.error.errors,
          });
        }

        const { userIds } = req.body;

        log(
          `Webhook notification recebido para ${userIds.length} usuário(s)`,
          "express",
        );

        // Contadores para o relatório
        let notifiedCount = 0;
        let offlineCount = 0;
        let invalidCount = 0;
        const notifiedUsers: string[] = [];
        const offlineUsers: string[] = [];
        const invalidUsers: string[] = [];

        // Iterar sobre cada userId recebido
        for (const userId of userIds) {
          try {
            // Verificar se o usuário existe no sistema
            const user = await getUserByUuid(userId);

            if (!user) {
              log(
                `Webhook notification - Usuário ${userId} não encontrado no sistema`,
                "express",
              );
              invalidCount++;
              invalidUsers.push(userId);
              continue;
            }

            // Buscar conexões WebSocket ativas para este usuário (apenas UUID)
            const userConnections = connections.filter(
              (conn) => conn.userIdentifier === userId,
            );

            if (userConnections.length === 0) {
              log(
                `Webhook notification - Usuário ${userId} não está conectado`,
                "express",
              );
              offlineCount++;
              offlineUsers.push(userId);
              continue;
            }

            // Enviar notificação para todas as conexões ativas do usuário
            const notificationPayload = {
              type: "webhook_notification",
              message:  "Você tem uma nova notificação",
              data:  {},
              timestamp: new Date().toISOString(),
            };

            userConnections.forEach((conn) => {
              if (conn.socket.readyState === WebSocket.OPEN) {
                conn.socket.send(JSON.stringify(notificationPayload));
              }
            });

            log(
              `Webhook notification - Notificação enviada para usuário ${userId} (${userConnections.length} conexão(ões))`,
              "express",
            );
            notifiedCount++;
            notifiedUsers.push(userId);
          } catch (error) {
            log(
              `Webhook notification - Erro ao processar usuário ${userId}: ${error}`,
              "express",
            );
            invalidCount++;
            invalidUsers.push(userId);
          }
        }

        // Retornar relatório detalhado
        const report = {
          success: true,
          total: userIds.length,
          notified: notifiedCount,
          offline: offlineCount,
          invalid: invalidCount,
          details: {
            notifiedUsers,
            offlineUsers,
            invalidUsers,
          },
        };

        log(
          `Webhook notification - Relatório: ${notifiedCount} notificados, ${offlineCount} offline, ${invalidCount} inválidos`,
          "express",
        );

        return res.status(200).json(report);
      } catch (error) {
        log(
          `Webhook notification - Erro no processamento: ${error}`,
          "express",
        );
        return res.status(500).json({
          success: false,
          error: "Erro ao processar webhook de notificações",
          message: error instanceof Error ? error.message : "Erro desconhecido",
        });
      }
    },
  );

  return httpServer;
}
