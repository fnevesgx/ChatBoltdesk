import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Função para checar se um erro é de sessão expirada do RuBOT
export function isRubotSessionExpiredError(error: unknown): boolean {
  if (error instanceof Error) {
    // Verifica se a mensagem de erro contém a mensagem específica de sessão expirada do RuBOT
    return error.message.includes('A sessão do usuário foi finalizada, faça login novamente') ||
           // Também verifica o caso em que a mensagem pode vir em outro formato
           error.message.includes('401: {"error":{"code":"21","message":"A sessão do usuário foi finalizada, faça login novamente"}}');
  }
  return false;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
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
    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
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
