import { Request, Response, NextFunction } from 'express';

/**
 * Middleware para verificar se o usuário está autenticado
 * Retorna 401 Unauthorized se o usuário não estiver autenticado
 */
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({ error: 'Não autorizado. Faça login para acessar este recurso.' });
}

/**
 * Middleware para verificar se o usuário tem autenticação RuBOT
 * Retorna 403 Forbidden se o usuário não tiver autenticação RuBOT
 */
export function hasRubotAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Não autorizado. Faça login para acessar este recurso.' });
  }
  
  if (!req.user.rubotAuth) {
    return res.status(403).json({ error: 'Acesso negado. Autenticação RuBOT necessária.' });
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
export function validateWebhook(req: Request, res: Response, next: NextFunction) {
  // A chave de API pode ser enviada no header ou como um parâmetro de query
  const apiKey = req.headers['x-api-key'] || req.query.apiKey;
  
  // O token que será verificado deve ser configurado como uma variável de ambiente
  const webhookToken = process.env.WEBHOOK_TOKEN || 'boltdesk-webhook-secret-key';
  
  if (!apiKey || apiKey !== webhookToken) {
    console.error('Tentativa de acesso não autorizado ao webhook', {
      ip: req.ip,
      path: req.path
    });
    
    return res.status(401).json({
      success: false,
      error: "Acesso não autorizado ao webhook"
    });
  }
  
  return next();
}