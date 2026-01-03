import { Request, Response, NextFunction } from "express";
import { User } from "@shared/schema";

/**
 * Middleware para verificar se o usuário está autenticado
 * Retorna 401 Unauthorized se o usuário não estiver autenticado
 */
export function isAuthenticated(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (req.isAuthenticated()) {
    return next();
  }
  return res
    .status(401)
    .json({ error: "Não autorizado. Faça login para acessar este recurso." });
}

/**
 * Middleware para verificar se o usuário tem autenticação RuBOT
 * Retorna 403 Forbidden se o usuário não tiver autenticação RuBOT
 */
export function hasRubotAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res
      .status(401)
      .json({ error: "Não autorizado. Faça login para acessar este recurso." });
  }

  if (!req.user.rubotAuth) {
    return res
      .status(403)
      .json({ error: "Acesso negado. Autenticação necessária." });
  }

  return next();
}

/**
 * Middleware para verificar a autenticação de webhooks
 * Usa uma chave de API específica para webhooks que deve ser enviada no header ou query params
 *
 * Esta segurança é mais simples que a autenticação de usuário, mas ainda protege
 * contra chamadas não autorizadas aos webhooks.
 */
export function validateWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // A chave de API pode ser enviada no header ou como um parâmetro de query
  const apiKey = req.headers["x-api-key"] || req.query.apiKey;

  // O token que será verificado deve ser configurado como uma variável de ambiente
  const webhookToken =
    process.env.WEBHOOK_TOKEN || "boltdesk-webhook-secret-key";

  if (!apiKey || apiKey !== webhookToken) {
    console.error("Tentativa de acesso não autorizado ao webhook", {
      ip: req.ip,
      path: req.path,
    });

    return res.status(401).json({
      success: false,
      error: "Acesso não autorizado ao webhook",
    });
  }

  return next();
}

/**
 * Middleware para validar o secret do webhook de notificações
 * Verifica o header X-Webhook-Secret contra a variável de ambiente WEBHOOK_SECRET
 */
export function validateWebhookSecret(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const providedSecret = req.headers["x-webhook-secret"];

  const webhookSecret = process.env.WEBHOOK_SECRET;

  console.error("Secret recebido:", webhookSecret);

  if (!webhookSecret) {
    console.error("WEBHOOK_SECRET não configurado no servidor");
    return res.status(500).json({
      success: false,
      error: "Configuração de webhook inválida no servidor",
    });
  }

  if (!providedSecret || providedSecret !== webhookSecret) {
    console.error(
      "Tentativa de acesso não autorizado ao webhook de notificações",
      {
        ip: req.ip,
        path: req.path,
        hasSecret: !!providedSecret,
      },
    );

    return res.status(401).json({
      success: false,
      error: "Acesso não autorizado. Secret de webhook inválido.",
    });
  }

  return next();
}

/**
 * Middleware para garantir que o usuário autenticado só pode acessar seus próprios recursos
 * Valida que o ID na rota é um UUID válido e corresponde ao rubotUserId do usuário autenticado
 * Retorna 403 Forbidden se não for o próprio usuário ou se o ID não for um UUID válido
 */
export function ensureUserOwnership(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const requestedId = req.params.id;
  const authenticatedUser = req.user as User;

  // Validar formato UUID
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(requestedId)) {
    return res.status(400).json({
      error: "INVALID_ID",
      message: "ID deve ser um UUID válido",
    });
  }

  // Verificar se usuário tem rubotUserId
  if (!authenticatedUser.rubotUserId) {
    return res.status(403).json({
      error: "FORBIDDEN",
      message: "Usuário não possui UUID válido. Faça login novamente.",
    });
  }

  // Verificar se é o próprio usuário
  if (requestedId !== authenticatedUser.rubotUserId) {
    return res.status(403).json({
      error: "FORBIDDEN",
      message: "Você não tem permissão para acessar este recurso",
    });
  }

  next();
}

/**
 * Middleware para garantir que o usuário autenticado só pode acessar seus próprios recursos
 * Versão que aceita um parâmetro customizado (útil para rotas que usam :userId em vez de :id)
 */
export function ensureUserOwnershipParam(
  paramName: string = "id",
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const requestedId = req.params[paramName];
    const authenticatedUser = req.user as User;

    // Validar formato UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(requestedId)) {
      return res.status(400).json({
        error: "INVALID_ID",
        message: "ID deve ser um UUID válido",
      });
    }

    // Verificar se usuário tem rubotUserId
    if (!authenticatedUser.rubotUserId) {
      return res.status(403).json({
        error: "FORBIDDEN",
        message: "Usuário não possui UUID válido. Faça login novamente.",
      });
    }

    // Verificar se é o próprio usuário
    if (requestedId !== authenticatedUser.rubotUserId) {
      return res.status(403).json({
        error: "FORBIDDEN",
        message: "Você não tem permissão para acessar este recurso",
      });
    }

    next();
  };
}
