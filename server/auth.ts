import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User } from "@shared/schema";
import MemoryStore from "memorystore";
import axios from "axios";
import qs from "qs";
import { BoltApiService } from "./services/boltapi";

// Interface para os dados de autenticação do RuBOT
interface RubotAuthData {
  userGuid: string;
  token: string;
  campanhas: any[];
  campanhaAtual?: any;
  clienteCodigo: string;
}

// Criamos uma declaração de tipo para corresponder ao User real
type AppUser = {
  id: number;
  rubotUserId: string | null; // Primary identifier from RuBOT API
  username: string;
  password: string;
  fullName: string | null;
  nickname: string | null;
  avatar: string | null;
  status: string | null;
  phone: string | null;
  countryCode: string | null;
  email: string | null;
  company: string | null;
  location: string | null;
  source: string | null;
  enableAudioTranscription: boolean | null;
  clientSettings: any;
  metadata: string | null;
  rubotAuth?: RubotAuthData;
};

// Estendendo o Express.User para usar nosso tipo
declare global {
  namespace Express {
    // Use type em vez de interface para evitar erros de compatibilidade
    interface User extends AppUser {}
  }
}

const scryptAsync = promisify(scrypt);

// Interface para os dados do usuário RuBOT
interface RuBOTUserData {
  userGuid: string;
  token: string;
  campanhas: any[];
  campanhaAtual?: any;
  clienteCodigo?: string;
}

// Determina a URL base do serviço baseada no ambiente
export function getUrlService(hostname: string): string {
  // URL base corrigida sem o termo RuBOT_DesenvolvimentoDesenvolvimentoRuBOT
  return hostname.indexOf("localhost") < 0
    ? "https://desenvolvimento.boltdesk.io"
    : "https://chat.boltdesk.io";
}

/**
 * Busca dados do cliente da API RuBOT através do endpoint PrRetornaClienteSdtReact
 * @param userGuid GUID do usuário autenticado
 * @param token Token de autenticação do RuBOT
 * @param campanhaGuid GUID da campanha selecionada
 * @param urlService URL base do serviço RuBOT
 * @returns Objeto com os dados do cliente e código do cliente
 */
export async function fetchRuBOTClientData(
  userGuid: string,
  token: string,
  campanhaGuid: string,
  urlService: string,
): Promise<{ clienteCodigo: string; [key: string]: any }> {
  try {
    console.log(
      `Buscando dados do cliente RuBOT para userGuid=${userGuid}, campanhaGuid=${campanhaGuid}`,
    );

    // Configuração do cabeçalho com token de autenticação
    const config = {
      headers: {
        "Content-Type": "application/json",
        Authorization: `OAuth ${token}`,
        Accept: "application/json, text/plain, */*",
      },
    };

    // Parâmetros da requisição
    const params = {
      EncurtadorUrlGUID: campanhaGuid,
      UsuarioGUID: userGuid,
    };

    // Log dos parâmetros da requisição
    console.log(
      `Parâmetros para API PrRetornaClienteSdtReact:`,
      JSON.stringify(params, null, 2),
    );

    // Fazer a requisição para a API do RuBOT
    const response = await axios.post(
      `${urlService}/REST/PrRetornaClienteSdtReact`, // Adicionada a barra após urlService
      params,
      config,
    );

    console.log(
      "Resposta da API de cliente:",
      JSON.stringify(response.data, null, 2),
    );

    // Extrair código do cliente da resposta (se disponível)
    let clienteCodigo = "0";
    if (
      response.data &&
      response.data.sdtClienteChatReact &&
      response.data.sdtClienteChatReact.clientecodigo
    ) {
      clienteCodigo =
        response.data.sdtClienteChatReact.clientecodigo.toString();
    }

    return {
      ...(response.data?.sdtClienteChatReact || {}),
      clienteCodigo,
    };
  } catch (error) {
    console.error("Erro ao buscar dados do cliente RuBOT:", error);
    throw error;
  }
}

// Função para autenticar com o RuBOT
async function authenticateWithRuBOT(
  username: string,
  password: string,
  hostname: string,
): Promise<RuBOTUserData> {
  try {
    // Criptografa a senha conforme requerido pela API do RuBOT
    // Usamos unescape para manter compatibilidade com a implementação do cliente
    const encrypted = Buffer.from(
      unescape(encodeURIComponent(password)),
    ).toString("base64");

    // Configura o clientID (valor padrão se não especificado)
    const clientId = randomBytes(16).toString("hex");

    // Determina a URL do serviço
    const urlService = getUrlService(hostname);
    console.log("URL do serviço de autenticação:", urlService);

    // Prepara os dados para a requisição
    const data = qs.stringify({
      Login: username,
      EncPass: encrypted,
      ClientId: clientId,
    });

    // URL completa da requisição
    const fullUrl = `${urlService}/aprloginrubot.aspx`;
    console.log("URL completa de autenticação:", fullUrl);

    // Gerar comando cURL para debug
    const curlCommand = `curl -X POST \\
      "${fullUrl}" \\
      -H "Content-Type: application/x-www-form-urlencoded" \\
      -d "Login=${username}&EncPass=${encrypted}&ClientId=${clientId}"`;

    console.log("Comando cURL para autenticação:");
    console.log(curlCommand);

    // Configuração da requisição
    const config = {
      method: "post",
      url: fullUrl,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json, text/plain, */*",
      },
      data: data,
      validateStatus: (status: number) => true, // Permitir qualquer status para logar detalhes
    };

    // Faz a requisição para a API do RuBOT
    console.log(
      `Tentando autenticar usuário '${username}' no serviço RuBOT...`,
    );
    const response = await axios(config);

    // Log do status da resposta
    console.log(`Status da resposta de autenticação: ${response.status}`);
    console.log(
      `Headers da resposta: ${JSON.stringify(response.headers, null, 2)}`,
    );

    // Se for 401, log específico de erro de autenticação
    if (response.status === 401) {
      console.error(
        `Erro 401 Unauthorized na autenticação RuBOT. Verifique credenciais.`,
      );
      throw new Error("Credenciais inválidas para acesso ao serviço");
    }

    // Se for outro erro (não 2xx), log e lança erro
    if (response.status < 200 || response.status >= 300) {
      console.error(`Erro HTTP ${response.status} ao autenticar com o RuBOT`);
      console.error(
        `Conteúdo da resposta: ${JSON.stringify(response.data).substring(0, 500)}`,
      );
      throw new Error(`Serviço RuBOT indisponível (HTTP ${response.status})`);
    }

    // Log resumido dos dados recebidos
    console.log(
      `Resposta de autenticação recebida. Tokens disponíveis: ${
        response.data && response.data.sdtAccessToken ? "Sim" : "Não"
      }`,
    );

    // Verifica se a resposta contém os dados esperados
    if (
      response.data &&
      response.data.sdtAccessToken &&
      response.data.sdtAccessToken.access_token
    ) {
      console.log("Token de acesso RuBOT obtido com sucesso");

      const userData: RuBOTUserData = {
        userGuid: response.data.sdtAccessToken.user_guid,
        token: response.data.sdtAccessToken.access_token,
        campanhas: response.data.Campanhas || [],
        campanhaAtual:
          response.data.Campanhas?.length === 1
            ? response.data.Campanhas[0]
            : undefined,
      };

      console.log(
        `Usuário autenticado com sucesso. Total de campanhas: ${userData.campanhas.length}`,
      );
      return userData;
    }

    // Se não tiver os dados esperados na resposta, lança erro
    console.error(
      "Resposta da API não contém tokens necessários:",
      JSON.stringify(response.data).substring(0, 200),
    );
    throw new Error("Resposta inválida da API (sem token de acesso)");
  } catch (error: any) {
    // Erro específico para API 401
    if (error.response && error.response.status === 401) {
      console.error(
        "Erro 401 Unauthorized na autenticação RuBOT:",
        error.response.data
          ? JSON.stringify(error.response.data).substring(0, 500)
          : "Sem dados na resposta",
      );
      throw new Error("Credenciais inválidas para acesso.");
    }

    // Erros de rede ou conexão
    if (
      error.code === "ECONNREFUSED" ||
      error.code === "ENOTFOUND" ||
      error.code === "ETIMEDOUT"
    ) {
      console.error(
        `Erro de conexão com o serviço RuBOT (${error.code}):`,
        error.message,
      );
      throw new Error(
        "Serviço inacessível no momento. Tente novamente mais tarde.",
      );
    }

    // Outros erros
    console.error("Erro na autenticação com RuBOT:", error.message);
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(
        `Headers: ${JSON.stringify(error.response.headers, null, 2)}`,
      );
      console.error(
        `Dados: ${JSON.stringify(error.response.data).substring(0, 500)}`,
      );
    }

    // Propaga o erro para ser tratado na rota de login
    throw new Error(
      error.message || "Credenciais inválidas ou serviço indisponível",
    );
  }
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  const MemStore = MemoryStore(session);

  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "boltdesk-secret-key",
    resave: false,
    saveUninitialized: false,
    store: new MemStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    }),
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false);
        } else {
          return done(null, user);
        }
      } catch (error) {
        return done(error);
      }
    }),
  );

  // Serialize: usar apenas rubotUserId (UUID obrigatório)
  passport.serializeUser((user, done) => {
    if (!user.rubotUserId) {
      return done(new Error("Usuário sem UUID. Login inválido."));
    }
    done(null, user.rubotUserId);
  });

  // Deserialize: usar apenas rubotUserId (UUID)
  passport.deserializeUser(async (rubotUserId: string, done) => {
    try {
      // Validar formato UUID
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(rubotUserId)) {
        return done(new Error("ID de sessão inválido. Faça login novamente."));
      }

      const user = await storage.getUserByRubotUserId(rubotUserId);
      if (!user) {
        return done(new Error("Usuário não encontrado. Faça login novamente."));
      }

      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      const existingUser = await storage.getUserByUsername(req.body.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const user = await storage.createUser({
        ...req.body,
        password: await hashPassword(req.body.password),
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/login", async (req, res, next) => {
    try {
      const { username, password } = req.body;

      // Verificar se é um usuário local primeiro
      let user = await storage.getUserByUsername(username);
      let needsRubotReauth = false;

      if (user && (await comparePasswords(password, user.password))) {
        // Se o usuário é de origem RuBOT mas não tem rubotAuth, precisa reautenticar
        if (
          user.source === "RuBOT" &&
          (!user.rubotAuth || !user.rubotAuth.token)
        ) {
          console.log(
            "Usuário RuBOT sem token detectado. Forçando reautenticação...",
          );
          needsRubotReauth = true;
        }
        // Se o usuário tem dados de autenticação RuBOT, validar se o token ainda é válido
        else if (
          user.rubotAuth &&
          user.rubotAuth.token &&
          user.rubotAuth.userGuid
        ) {
          try {
            console.log(
              "Validando token RuBOT existente para usuário local...",
            );
            const urlService = getUrlService(req.hostname);
            const campanhaGuid =
              user.rubotAuth.campanhas?.length > 0
                ? user.rubotAuth.campanhas[0].EncurtadorURLGUID
                : "";

            if (campanhaGuid) {
              // Testa o token fazendo uma requisição simples à API
              await fetchRuBOTClientData(
                user.rubotAuth.userGuid,
                user.rubotAuth.token,
                campanhaGuid,
                urlService,
              );
              console.log("Token RuBOT validado com sucesso");
            }
          } catch (error) {
            console.error(
              "Token RuBOT inválido ou expirado para usuário local:",
              error,
            );

            // Se o token está expirado, limpar os dados RuBOT e tentar reautenticação
            if (
              error instanceof Error &&
              (error.name === "AuthenticationError" ||
                error.message.includes("SESSION_EXPIRED") ||
                error.message.includes("401") ||
                error.message.includes("sessão expirada"))
            ) {
              console.log(
                "Token expirado detectado. Limpando e tentando nova autenticação RuBOT...",
              );
              await storage.updateUser(user.id, {
                rubotAuth: undefined,
              });

              // Marca que precisa fazer reautenticação RuBOT
              needsRubotReauth = true;
            }
          }
        }

        // Se o token está válido OU é usuário puramente local (não RuBOT), fazer login local
        if (!needsRubotReauth) {
          req.login(user, (err) => {
            if (err) {
              console.error("Erro ao criar sessão local:", err);
              return res.status(500).json({
                message: "Erro ao criar sessão de usuário",
              });
            }
            return res.status(200).json(user);
          });
          return;
        }

        // Se needsRubotReauth = true, continua para autenticação RuBOT abaixo
        console.log("Tentando reautenticação com RuBOT API...");
      }

      try {
        // Se não for usuário local, tenta autenticar com o RuBOT
        const rubotUser = await authenticateWithRuBOT(
          username,
          password,
          req.hostname,
        );

        // Se chegou aqui, a autenticação no RuBOT foi bem-sucedida
        // Verifica se o usuário já existe no sistema local
        let user = await storage.getUserByUsername(username);

        if (!user) {
          // Se o usuário não existe no sistema local, cria um usuário temporário
          user = await storage.createUser({
            username,
            password: await hashPassword(password), // Armazenamos a senha criptografada
            fullName: username, // Usa o username como nome completo por padrão
            source: "RuBOT",
            status: "Available",
            avatar: null,
            phone: null,
            email: null,
            company: null,
            location: null,
            metadata: null,
            enableAudioTranscription: true,
            clientSettings: { language: "pt-BR", maxAudioLength: 60 },
          });
        }

        // Pega a URL do serviço
        const urlService = getUrlService(req.hostname);

        // Seleciona a campanha para buscar os dados do cliente (primeiro da lista ou a selecionada por padrão)
        const campanhaGuid =
          rubotUser.campanhaAtual?.EncurtadorURLGUID ||
          (rubotUser.campanhas?.length > 0
            ? rubotUser.campanhas[0].EncurtadorURLGUID
            : "");

        // Busca os dados do cliente do RuBOT via PrRetornaClienteSdtReact
        let clienteCodigo = "0";
        try {
          if (campanhaGuid && rubotUser.userGuid && rubotUser.token) {
            const clientData = await fetchRuBOTClientData(
              rubotUser.userGuid,
              rubotUser.token,
              campanhaGuid,
              urlService,
            );

            // Atualiza o código do cliente se encontrado
            if (clientData.clienteCodigo) {
              clienteCodigo = clientData.clienteCodigo;
              console.log(`Código do cliente obtido: ${clienteCodigo}`);
            }
          }
        } catch (error) {
          console.error("Erro ao buscar dados do cliente RuBOT:", error);
          // Se o erro for de autenticação/sessão expirada, falhar o login
          if (
            error instanceof Error &&
            (error.name === "AuthenticationError" ||
              error.message.includes("SESSION_EXPIRED") ||
              error.message.includes("401") ||
              error.message.includes("sessão expirada") ||
              error.message.includes("token inválido"))
          ) {
            console.error("Token RuBOT inválido ou expirado durante login");
            throw new Error(
              "Token inválido ou expirado. Faça login novamente.",
            );
          }
          // Para outros erros, continuamos com o login
        }
        console.log(`rubotUser: ${rubotUser}`);
        // Buscar dados completos do usuário via ReturnUserbyId API
        let rubotUserData = null;
        try {
          console.log(
            `Buscando dados completos do usuário RuBOT (userGuid: ${rubotUser.userGuid})...`,
          );
          const boltApiService = new BoltApiService(
            urlService,
            rubotUser.token,
            rubotUser.userGuid,
          );

          rubotUserData = await boltApiService.getUserById(rubotUser.userGuid);
          console.log("Dados do usuário obtidos com sucesso:", rubotUserData);
        } catch (error) {
          console.error(
            "Erro ao buscar dados do usuário via ReturnUserbyId:",
            error,
          );
          // Rejeitar login se não conseguir obter dados do usuário (incluindo UserIdOut)
          throw new Error(
            "UUID do usuário não disponível. Não é possível fazer login sem UUID válido.",
          );
        }

        // Validar que UserIdOut está disponível (obrigatório)
        if (!rubotUserData?.UserIdOut) {
          throw new Error(
            "UUID do usuário não disponível. Não é possível fazer login sem UUID válido.",
          );
        }

        // Atualiza o usuário com todas as informações do RuBOT em um único update
        await storage.updateUser(user.id, {
          rubotUserId: rubotUserData.UserIdOut, // Obrigatório - sempre usar UserIdOut
          fullName: rubotUserData?.UserName || user.fullName,
          nickname: rubotUserData?.UserNickName || user.nickname,
          email: rubotUserData?.UserEmail || user.email,
          phone: rubotUserData?.UserNumberWhatsapp || user.phone,
          countryCode: rubotUserData?.UserCountryPhone
            ? `+${rubotUserData.UserCountryPhone}`
            : user.countryCode,
          avatar: rubotUserData?.URLAvatar || user.avatar,
          rubotAuth: {
            userGuid: rubotUser.userGuid,
            token: rubotUser.token,
            campanhas: rubotUser.campanhas,
            campanhaAtual: rubotUser.campanhaAtual,
            clienteCodigo: clienteCodigo,
          },
          clientSettings: {
            ...((user.clientSettings as object) || {}),
            rubotUserData: rubotUserData,
          },
        });
        console.log(
          "Dados locais do usuário atualizados com informações do RuBOT (incluindo rubotUserId):",
          rubotUserData?.UserIdOut,
        );

        // Obter o usuário atualizado para garantir que as informações foram salvas
        const updatedUser = await storage.getUser(user.id);

        if (!updatedUser) {
          throw new Error("Erro ao atualizar usuário após autenticação");
        }

        // Criar objeto do usuário com informações RuBOT para a sessão
        const userWithRuBOT = updatedUser;

        // Força logout de qualquer sessão anterior para garantir estado limpo
        if (req.isAuthenticated()) {
          await new Promise<void>((resolve) => {
            req.logout((err) => {
              if (err)
                console.error("Erro ao fazer logout da sessão anterior:", err);
              resolve();
            });
          });
        }

        // Autentica o usuário na sessão
        req.login(userWithRuBOT, (err) => {
          if (err) {
            console.error("Erro ao criar sessão:", err);
            return res.status(500).json({
              message: "Erro ao criar sessão de usuário",
            });
          }
          return res.status(200).json(userWithRuBOT);
        });
      } catch (error) {
        // Se houve erro na autenticação no RuBOT, não tentaremos autenticação local
        // já que o usuário provavelmente quis fazer login com RuBOT e falhou
        console.log(
          "Falha na autenticação RuBOT:",
          error instanceof Error ? error.message : "Erro desconhecido",
        );

        // Garantimos que o usuário não está autenticado após falha
        if (req.isAuthenticated()) {
          await new Promise<void>((resolve) => {
            req.logout((err) => {
              if (err) console.error("Erro ao fazer logout após falha:", err);
              resolve();
            });
          });
        }

        // Retornamos erro de autenticação diretamente
        return res.status(401).json({
          message: "Credenciais inválidas para acesso.",
        });
      }
    } catch (error) {
      console.error(
        "Erro no processo de login:",
        error instanceof Error ? error.message : "Erro desconhecido",
      );

      // Garantimos que o usuário não está autenticado após qualquer erro
      if (req.isAuthenticated()) {
        await new Promise<void>((resolve) => {
          req.logout((err) => {
            if (err)
              console.error("Erro ao fazer logout após erro geral:", err);
            resolve();
          });
        });
      }

      return res
        .status(401)
        .json({ message: "Credenciais inválidas para acesso." });
    }
  });

  app.post("/api/logout", async (req, res, next) => {
    try {
      // Limpar rubotAuth do storage antes de fazer logout
      if (req.isAuthenticated() && req.user?.id) {
        console.log("Limpando dados RuBOT do usuário durante logout");
        await storage.updateUser(req.user.id, {
          rubotAuth: undefined,
        });
      }

      req.logout((err) => {
        if (err) return next(err);
        res.sendStatus(200);
      });
    } catch (error) {
      console.error("Erro ao limpar dados durante logout:", error);
      next(error);
    }
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });
}
