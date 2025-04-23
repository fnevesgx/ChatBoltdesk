import passport from 'passport'; 
import { Strategy as LocalStrategy } from 'passport-local';
import { Express } from 'express';
import session from 'express-session';
import { scrypt, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { storage } from './storage';
import { User } from '@shared/schema';
import MemoryStore from 'memorystore';
import axios from 'axios';
import qs from 'qs';

// Interface para a resposta da API de contadores do RuBOT
interface RubotCountersData {
  clienteCodigo?: string;
  totalizadores?: {
    atendimentoTotalAtivo?: number;
    atendimentoTotalFila?: number;
    atendimentoTotalFinalizado?: number;
  };
  [key: string]: any;
}

// Interface para os dados de autenticação do RuBOT
interface RubotAuthData {
  userGuid: string;
  token: string;
  campanhas: any[];
  campanhaAtual?: any;
}

// Criamos uma declaração de tipo para corresponder ao User real
type AppUser = {
  id: number;
  username: string;
  password: string;
  fullName: string | null;
  avatar: string | null;
  status: string | null;
  phone: string | null;
  email: string | null;
  company: string | null;
  location: string | null;
  source: string | null;
  enableAudioTranscription: boolean | null;
  clientSettings: any;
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
  clienteCodigo?: string; // Campo adicionado para armazenar o código do cliente
}

// Função para buscar os dados de contadores (totalizadores) e o código do cliente
async function fetchRuBOTCounters(
  userGuid: string, 
  token: string, 
  campanhaGuid: string, 
  urlService: string
): Promise<RubotCountersData> {
  try {
    console.log('Buscando dados de contadores do RuBOT...');
    
    // Prepara os parâmetros para a requisição
    const params = {
      ClienteCodigo: "74", // Começamos com valor padrão, será substituído pelo valor real após a primeira chamada
      EncurtadorURlGUID: campanhaGuid,
      UsuarioGUID: userGuid.trim(),
      UsuarioVisTodosContatoChat: "S",
      UsuarioGUIDCollection: "" // Este campo pode vir a ser usado em implementações futuras
    };
    
    // Log dos parâmetros da requisição
    console.log(`Requisição para API RuBOT - URL: ${urlService}REST/prRetornaQdeReact`);
    console.log(`Parâmetros da API RuBOT:`, JSON.stringify(params, null, 2));
    
    // Configuração da requisição
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `OAuth ${token}`
      }
    };
    
    // Fazer a requisição para a API do RuBOT
    const response = await axios.post(
      `${urlService}REST/prRetornaQdeReact`,
      params,
      config
    );
    
    // Log da resposta
    console.log('Resposta da API RuBOT (prRetornaQdeReact):', response.data);
    
    // Extrai os dados necessários
    const countersData: RubotCountersData = {
      clienteCodigo: response.data?.ClienteCodigo?.toString() || "0",
      totalizadores: {
        atendimentoTotalAtivo: response.data?.AtendimentoTotalAtivo || 0,
        atendimentoTotalFila: response.data?.AtendimentoTotalFila || 0,
        atendimentoTotalFinalizado: response.data?.AtendimentoTotalFinalizado || 0
      }
    };
    
    return countersData;
  } catch (error) {
    console.error('Erro ao buscar contadores do RuBOT:', error);
    // Retornamos um objeto vazio em caso de erro
    return { clienteCodigo: "0" };
  }
}

// Determina a URL base do serviço baseada no ambiente
export function getUrlService(hostname: string): string {
  return (hostname.indexOf('localhost') < 0)
    ? 'https://rubot.com.br/backoffice/'
    : 'https://desenvolvimento.rubot.com.br/homologa/';
}

// Função para autenticar com o RuBOT
async function authenticateWithRuBOT(username: string, password: string, hostname: string): Promise<RuBOTUserData> {
  try {
    // Criptografa a senha conforme requerido pela API do RuBOT
    // Usamos unescape para manter compatibilidade com a implementação do cliente
    const encrypted = Buffer.from(unescape(encodeURIComponent(password))).toString('base64');
    
    // Configura o clientID (valor padrão se não especificado)
    const clientId = 'RubotLogin';
    
    // Determina a URL do serviço
    const urlService = getUrlService(hostname);
    
    // Prepara os dados para a requisição
    const data = qs.stringify({
      Login: username,
      EncPass: encrypted,
      ClientId: clientId,
    });
    
    // Configuração da requisição
    const config = {
      method: 'post',
      url: urlService + 'aprloginrubot.aspx',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      data: data,
    };
    
    // Faz a requisição para a API do RuBOT
    const response = await axios(config);
    
    // Verifica se a resposta contém os dados esperados
    if (response.data && response.data.sdtAccessToken && response.data.sdtAccessToken.access_token) {
      const userData: RuBOTUserData = {
        userGuid: response.data.sdtAccessToken.user_guid,
        token: response.data.sdtAccessToken.access_token,
        campanhas: response.data.Campanhas || [],
        campanhaAtual: response.data.Campanhas?.length === 1 ? response.data.Campanhas[0] : undefined
      };
      
      return userData;
    }
    
    // Se não tiver os dados esperados na resposta, lança erro
    throw new Error('Resposta inválida da API RuBOT');
  } catch (error) {
    console.error('Erro na autenticação com RuBOT:', error);
    // Propaga o erro para ser tratado na rota de login
    throw new Error('Credenciais inválidas ou serviço indisponível');
  }
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString('hex')}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split('.');
  const hashedBuf = Buffer.from(hashed, 'hex');
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  const MemStore = MemoryStore(session);

  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || 'boltdesk-secret-key',
    resave: false,
    saveUninitialized: false,
    store: new MemStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    cookie: {
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  };

  app.set('trust proxy', 1);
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

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.post('/api/register', async (req, res, next) => {
    try {
      const existingUser = await storage.getUserByUsername(req.body.username);
      if (existingUser) {
        return res.status(400).json({ message: 'Username already exists' });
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

  app.post('/api/login', async (req, res, next) => {
    try {
      const { username, password } = req.body;
      
      try {
        // Primeiro, tenta autenticar com o RuBOT
        const rubotUser = await authenticateWithRuBOT(username, password, req.hostname);
        
        // Se chegou aqui, a autenticação no RuBOT foi bem-sucedida
        // Verifica se o usuário já existe no sistema local
        let user = await storage.getUserByUsername(username);
        
        if (!user) {
          // Se o usuário não existe no sistema local, cria um usuário temporário
          user = await storage.createUser({
            username,
            password: await hashPassword(password), // Armazenamos a senha criptografada
            fullName: username, // Usa o username como nome completo por padrão
            source: 'RuBOT',
            status: 'Available',
            avatar: null,
            phone: null,
            email: null,
            company: null,
            location: null,
            enableAudioTranscription: true,
            clientSettings: { language: 'pt-BR', maxAudioLength: 60 },
          });
        }
        
        // Pega a URL do serviço
        const urlService = getUrlService(req.hostname);
        
        // Seleciona a campanha para buscar os contadores (primeiro da lista ou a selecionada por padrão)
        const campanhaGuid = rubotUser.campanhaAtual?.EncurtadorURLGUID || 
          (rubotUser.campanhas?.length > 0 ? rubotUser.campanhas[0].EncurtadorURLGUID : "");
        
        // Busca os dados de contadores do RuBOT
        let clienteCodigo = "0";
        try {
          if (campanhaGuid && rubotUser.userGuid && rubotUser.token) {
            const countersData = await fetchRuBOTCounters(
              rubotUser.userGuid,
              rubotUser.token,
              campanhaGuid,
              urlService
            );
            
            // Atualiza o código do cliente se encontrado
            if (countersData.clienteCodigo) {
              clienteCodigo = countersData.clienteCodigo;
              console.log(`Código do cliente obtido: ${clienteCodigo}`);
            }
          }
        } catch (error) {
          console.error("Erro ao buscar contadores do RuBOT:", error);
          // Continuamos com o login mesmo em caso de erro na obtenção dos contadores
        }
        
        // Associa informações do RuBOT com o usuário
        // Primeiro, atualiza o usuário no armazenamento para garantir que as informações sejam persistidas
        await storage.updateUser(user.id, {
          rubotAuth: {
            userGuid: rubotUser.userGuid,
            token: rubotUser.token,
            campanhas: rubotUser.campanhas,
            campanhaAtual: rubotUser.campanhaAtual,
            clienteCodigo: clienteCodigo // Adiciona o código do cliente
          }
        });
        
        // Obter o usuário atualizado para garantir que as informações foram salvas
        const updatedUser = await storage.getUser(user.id);
        
        if (!updatedUser) {
          throw new Error('Erro ao atualizar usuário após autenticação RuBOT');
        }
        
        // Criar objeto do usuário com informações RuBOT para a sessão
        const userWithRuBOT = updatedUser;
        
        // Força logout de qualquer sessão anterior para garantir estado limpo
        if (req.isAuthenticated()) {
          await new Promise<void>((resolve) => {
            req.logout((err) => {
              if (err) console.error("Erro ao fazer logout da sessão anterior:", err);
              resolve();
            });
          });
        }
        
        // Autentica o usuário na sessão
        req.login(userWithRuBOT, (err) => {
          if (err) {
            console.error("Erro ao criar sessão:", err);
            return res.status(500).json({ 
              message: 'Erro ao criar sessão de usuário'
            });
          }
          return res.status(200).json(userWithRuBOT);
        });
        
      } catch (error) {
        // Se houve erro na autenticação no RuBOT, não tentaremos autenticação local
        // já que o usuário provavelmente quis fazer login com RuBOT e falhou
        console.log("Falha na autenticação RuBOT:", 
          error instanceof Error ? error.message : "Erro desconhecido");
        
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
          message: 'Credenciais inválidas para acesso.'
        });
      }
    } catch (error) {
      console.error("Erro no processo de login:", 
        error instanceof Error ? error.message : "Erro desconhecido");
      
      // Garantimos que o usuário não está autenticado após qualquer erro
      if (req.isAuthenticated()) {
        await new Promise<void>((resolve) => {
          req.logout((err) => {
            if (err) console.error("Erro ao fazer logout após erro geral:", err);
            resolve();
          });
        });
      }
      
      return res.status(401).json({ message: 'Credenciais inválidas para acesso.' });
    }
  });

  app.post('/api/logout', (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get('/api/user', (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });
}