import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Função para checar se um erro é de sessão expirada do RuBOT
export function isRubotSessionExpiredError(error: unknown): boolean {
  if (error instanceof Error) {
    const errorMessage = error.message.toLowerCase();
    
    // Verificar pelo novo formato de erro padronizado do backend
    if (
      errorMessage.includes('"error":"session_expired"') ||
      errorMessage.includes('"error":"unauthorized"') ||
      errorMessage.includes('"error":"authentication failed"')
    ) {
      return true;
    }
    
    // Palavras-chave que indicam expiração de sessão em português
    const sessionExpiredKeywordsPT = [
      'sessão do usuário foi finalizada',
      'sessão expirada',
      'sessão inválida',
      'token expirado',
      'token inválido',
      'faça login novamente',
      'não autorizado',
      'autenticação necessária'
    ];
    
    // Palavras-chave que indicam expiração de sessão em inglês
    const sessionExpiredKeywordsEN = [
      'session expired',
      'invalid session',
      'token expired',
      'invalid token',
      'login again',
      'user session terminated',
      'unauthorized',
      'authentication required'
    ];
    
    // Códigos de erro comuns para sessão expirada
    const isErrorCode = 
      errorMessage.includes('401:') || 
      errorMessage.includes('403:') || 
      errorMessage.includes('code":"21"') ||
      errorMessage.includes('code":"401"') ||
      errorMessage.includes('code":"403"');
    
    // Verifica se alguma das palavras-chave está presente
    const hasPTKeyword = sessionExpiredKeywordsPT.some(keyword => 
      errorMessage.includes(keyword)
    );
    
    const hasENKeyword = sessionExpiredKeywordsEN.some(keyword => 
      errorMessage.includes(keyword)
    );
    
    // Se tiver código de erro E uma das palavras-chave, ou se tiver mensagens específicas conhecidas
    return (isErrorCode && (hasPTKeyword || hasENKeyword)) || 
           errorMessage.includes('401: {"error":') ||
           errorMessage.includes('401: {"error":{"code":"21","message":"a sessão do usuário foi finalizada, faça login novamente"}}');
  }
  return false;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    
    // Verificar se é um erro de autenticação (401)
    if (res.status === 401) {
      // Obter a URL solicitada da resposta
      const requestUrl = res.url || '';
      // Verificar se é uma requisição de verificação de usuário (/api/user)
      const isUserCheck = requestUrl.endsWith('/api/user');
      const isLoginProcess = requestUrl.endsWith('/api/login');
      
      try {
        // Tentar parsear como JSON para verificar se é o novo formato padronizado
        const errorData = JSON.parse(text);
        
        if ((errorData.error === 'SESSION_EXPIRED' || errorData.error === 'UNAUTHORIZED') && !isUserCheck) {
          // Não disparar evento para verificações iniciais de usuário
          // Disparar evento global para notificar sobre a sessão expirada somente para outras rotas
          window.dispatchEvent(new CustomEvent('unauthorized-response', { 
            detail: { 
              status: res.status, 
              error: errorData, 
              isUserCheck,
              isLoginProcess
            } 
          }));
          
          const authError = new Error(`${res.status}: ${text}`);
          authError.name = 'AuthenticationError';
          throw authError;
        }
      } catch (e) {
        // Se não for um JSON válido, continuar normalmente
        // mas ainda assim disparar o evento para sessão expirada, exceto para verificações de usuário
        if (!isUserCheck) {
          window.dispatchEvent(new CustomEvent('unauthorized-response', { 
            detail: { 
              status: res.status, 
              error: text,
              isUserCheck,
              isLoginProcess
            } 
          }));
        }
      }
    }
    
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  urlOrOptions: string | RequestInit,
  optionsOrData?: RequestInit | unknown,
  data?: unknown
): Promise<Response> {
  let url: string;
  let options: RequestInit;

  // Compatibility with old signature: apiRequest(method, url, data)
  if (typeof urlOrOptions === 'string' && typeof optionsOrData === 'string') {
    const method = urlOrOptions;
    url = optionsOrData as string;
    options = {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: data instanceof FormData ? data : (data ? JSON.stringify(data) : undefined),
    };
  }
  // Current signature: apiRequest(url, options?)
  else if (typeof urlOrOptions === 'string') {
    url = urlOrOptions;
    
    // O segundo argumento pode ser opções ou dados
    if (optionsOrData && 'method' in (optionsOrData as RequestInit)) {
      options = optionsOrData as RequestInit;
    } else {
      // Se não for opções, assume-se que é dados para um POST
      options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(optionsOrData),
      };
    }
  } else {
    throw new Error('URL must be provided as first argument');
  }

  // Garantir que credentials sempre seja 'include'
  options.credentials = 'include';
  
  // Garantir que o cabeçalho Content-Type esteja definido para requisições com corpo
  if (options.body && !options.headers) {
    options.headers = { 'Content-Type': 'application/json' };
  }

  console.log(`API Request: ${options.method || 'GET'} ${url}`);
  
  try {
    const res = await fetch(url, options);
    console.log(`API Response: ${res.status} ${res.statusText} for ${options.method || 'GET'} ${url}`);
    
    // Verificar explicitamente por erro 401 para tratar como erro de autenticação
    if (res.status === 401) {
      const text = await res.text();
      
      // Verificar se é uma requisição de verificação de usuário ou login
      const isUserCheck = url && url.endsWith('/api/user');
      const isLoginProcess = url && url.endsWith('/api/login');
      
      // Não disparar evento para verificações de usuário durante o processo inicial
      if (isUserCheck && window.location.pathname === '/auth') {
        console.log('Ignorando erro 401 para verificação de usuário durante login');
        const authError = new Error(`${res.status}: ${text}`);
        authError.name = 'AuthenticationError';
        throw authError;
      }
      
      try {
        // Tentar parsear como JSON para verificar se é o novo formato padronizado
        const errorData = JSON.parse(text);
        if (errorData.error === 'SESSION_EXPIRED' || errorData.error === 'UNAUTHORIZED') {
          console.warn("Erro de autenticação detectado em apiRequest:", errorData);
          
          // Disparar evento global para notificar sobre a sessão expirada
          window.dispatchEvent(new CustomEvent('unauthorized-response', { 
            detail: { 
              status: res.status, 
              error: errorData,
              isUserCheck,
              isLoginProcess
            } 
          }));
          
          const authError = new Error(`${res.status}: ${text}`);
          authError.name = 'AuthenticationError';
          throw authError;
        }
      } catch (e) {
        // Se não for um JSON válido, continuar normalmente
        // mas ainda manter como erro 401
        
        // Disparar evento global para notificar sobre a sessão expirada, exceto em certas situações
        if (!isUserCheck || window.location.pathname !== '/auth') {
          window.dispatchEvent(new CustomEvent('unauthorized-response', { 
            detail: { 
              status: res.status, 
              error: text,
              isUserCheck,
              isLoginProcess
            } 
          }));
        }
        
        const authError = new Error(`${res.status}: ${text}`);
        authError.name = 'AuthenticationError';
        throw authError;
      }
    }
    
    // Don't throw automatically to allow the component to handle the response
    return res;
  } catch (error) {
    console.error(`API request failed for ${options.method || 'GET'} ${url}:`, error);
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    try {
      const res = await fetch(queryKey[0] as string, {
        credentials: "include",
      });

      if (res.status === 401) {
        // Capturar o corpo da resposta para análise
        const text = await res.text();
        
        // Verificar se estamos na página de login ou autenticação
        const isAuthPage = window.location.pathname === '/auth' || window.location.pathname === '/login';
        
        // Verificar se é uma requisição de verificação de usuário
        const requestPath = queryKey[0] as string;
        const isUserCheck = requestPath === '/api/user';
        
        console.log(`getQueryFn: ${requestPath} | isAuthPage: ${isAuthPage} | isUserCheck: ${isUserCheck}`);
        
        // Não emitir eventos para verificações de usuário durante processo de login/autenticação
        if (isUserCheck && isAuthPage) {
          console.log('Ignorando erro 401 para verificação de usuário durante processo de autenticação');
          if (unauthorizedBehavior === "returnNull") {
            return null;
          }
          // Criar erro sem lançar para evitar unhandled rejection
          const error = new Error(`${res.status}: ${text}`);
          error.name = 'AuthenticationError';
          return Promise.reject(error);
        }
        
        try {
          // Tentar parsear como JSON
          const errorData = JSON.parse(text);
          
          // Disparar evento para notificar sobre a resposta não autorizada
          // Apenas se não for uma verificação inicial de usuário
          if (!isUserCheck || !isAuthPage) {
            window.dispatchEvent(new CustomEvent('unauthorized-response', { 
              detail: { 
                status: res.status, 
                error: errorData,
                isUserCheck,
                isAuthPage
              } 
            }));
          }
        } catch (e) {
          // Se não for JSON válido, disparar evento com o texto original
          // Apenas se não for uma verificação inicial de usuário
          if (!isUserCheck || !isAuthPage) {
            window.dispatchEvent(new CustomEvent('unauthorized-response', { 
              detail: { 
                status: res.status, 
                error: text,
                isUserCheck,
                isAuthPage
              } 
            }));
          }
        }
        
        if (unauthorizedBehavior === "returnNull") {
          return null;
        }
      }

      await throwIfResNotOk(res);
      return await res.json();
    } catch (error) {
      // Se for um erro de autenticação, precisamos garantir que ele seja propagado para ser tratado pelo hook useBoltApi
      if (error instanceof Error && error.name === 'AuthenticationError') {
        console.warn('Erro de autenticação detectado em getQueryFn:', error.message);
        throw error;
      }
      
      // Propagar outros erros normalmente
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
