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