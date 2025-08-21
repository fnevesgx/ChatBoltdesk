// Atualizando importações para React 19
import { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
  useQueryClient
} from "@tanstack/react-query";
import { User } from "@shared/schema";
import { getQueryFn, apiRequest, isRubotSessionExpiredError } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { forceDisconnectWebSocket } from "../lib/websocket";
import { useTranslation } from "@/lib/translations";
import { useLanguageContext } from "@/lib/LanguageContext";
import { useSessionExpiration } from "@/lib/SessionExpirationContext";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<User, Error, RegisterData>;
};

type LoginData = {
  username: string;
  password: string;
};

type RegisterData = {
  username: string;
  password: string;
  fullName: string;
};

// React 19: definindo um valor padrão explícito para o contexto
export const AuthContext = createContext<AuthContextType | null>(null);

// React 19: adicionando tipagem explícita para o componente provider
export function AuthProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { language } = useLanguageContext();
  const { t } = useTranslation(language);
  const { handleSessionExpired, handleLogout } = useSessionExpiration();

  const {
    data: user = null,
    error,
    isLoading,
  } = useQuery<User | null>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const loginMutation = useMutation<User, Error, LoginData>({
    mutationFn: async (credentials: LoginData) => {
      try {
        // Autenticar com nossa API que agora faz a ponte com o RuBOT
        const res = await apiRequest("POST", "/api/login", credentials);
        
        // Verificar se a resposta não é de sucesso e lançar um erro explicitamente
        if (!res.ok) {
          if (res.status === 401) {
            throw new Error("Verifique se o usuário e a senha informados estão corretos.");
          }
          const errorData = await res.json().catch(() => ({ message: t('serverResponseError') }));
          throw new Error(errorData.message || t('invalidCredentials'));
        }
        
        // Obter dados do usuário da resposta
        const userData = await res.json();
        
        // Verificar se os dados de autenticação do RuBOT estão presentes
        if (!userData.rubotAuth || !userData.rubotAuth.token) {
          throw new Error(t('authErrorDesc'));
        }
        
        return userData;
      } catch (error) {
        // Garantir que qualquer WebSocket existente seja desconectado em caso de erro
        try {
          forceDisconnectWebSocket();
        } catch (disconnectError) {
          console.error("Erro ao desconectar WebSocket:", disconnectError);
        }
        
        // Propagar o erro para ser tratado pelo onError
        throw error;
      }
    },
    onSuccess: (user: User) => {
      // Atualizar estado do usuário autenticado
      queryClient.setQueryData(["/api/user"], user);
      
      toast({
        title: "Login realizado com sucesso",
        description: `Bem-vindo, ${user.fullName || user.username}!`,
      });
    },
    onError: (error: Error) => {
      console.error("[Auth] Erro de autenticação:", error.message);
      
      // Verificar se é um erro de sessão expirada
      if (error.name === 'AuthenticationError' || isRubotSessionExpiredError(error) || 
          error.message.includes('Sessão expirada') || error.message.includes('SESSION_EXPIRED')) {
        console.warn("[Auth] Erro de sessão expirada detectado durante login:", error);
        
        // Limpar dados do usuário e cache completo
        queryClient.setQueryData(["/api/user"], null);
        queryClient.invalidateQueries();
        
        // Garantir logout no servidor para limpar a sessão
        apiRequest("POST", "/api/logout").catch(() => {
          console.log("[Auth] Falha ao fazer logout forçado após sessão expirada");
        });
        
        // Invocar o handler para sessão expirada
        handleSessionExpired();
        return;
      }
      
      // Limpar qualquer dado de usuário que possa existir
      queryClient.setQueryData(["/api/user"], null);
      
      // Garantir logout no servidor em caso de erro
      apiRequest("POST", "/api/logout").catch(() => {
        console.log("[Auth] Falha ao fazer logout forçado após erro de login");
      });
      
      toast({
        title: t('authError'),
        description: error.message || t('invalidCredentials'),
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation<User, Error, RegisterData>({
    mutationFn: async (userData: RegisterData) => {
      const res = await apiRequest("POST", "/api/register", userData);
      return await res.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
      toast({
        title: "Conta criada com sucesso",
        description: `Bem-vindo, ${user.fullName || user.username}!`,
      });
    },
    onError: (error: Error) => {
      console.error("[Auth] Erro durante registro:", error.message);
      
      // Verificar se é um erro de sessão expirada (improvável, mas consistente)
      if (error.name === 'AuthenticationError' || isRubotSessionExpiredError(error)) {
        console.warn("[Auth] Erro de sessão expirada detectado durante registro:", error);
        
        // Limpar dados do usuário (por precaução)
        queryClient.setQueryData(["/api/user"], null);
        
        // Invocar o handler para sessão expirada
        handleSessionExpired();
        return;
      }
      
      toast({
        title: "Falha no registro",
        description: error.message || "Não foi possível criar a conta",
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      try {
        // Primeiro, desconectar o WebSocket para evitar problemas de autenticação
        forceDisconnectWebSocket();
        // Depois, fazer logout no servidor
        await apiRequest("POST", "/api/logout");
      } catch (error) {
        console.error("Erro durante o processo de logout:", error);
        throw error;
      }
    },
    onSuccess: () => {
      // Limpar dados do usuário do cache
      queryClient.setQueryData(["/api/user"], null);
      
      // Invalidar todas as queries para forçar a recarregar dados quando o usuário logar novamente
      queryClient.invalidateQueries();
      
      toast({
        title: t('logoutSuccess'),
        description: t('logoutSuccessDesc'),
      });
      
      // Chamar handleLogout para redirecionar para a página de login
      // Usar setTimeout para permitir que o state seja atualizado antes do redirecionamento
      setTimeout(() => {
        handleLogout();
      }, 100);
    },
    onError: (error: Error) => {
      console.error("[Auth] Erro durante logout:", error.message);
      
      // Limpar dados do usuário independentemente do erro
      queryClient.setQueryData(["/api/user"], null);
      queryClient.invalidateQueries();
      
      // Independentemente do tipo de erro, redirecionar para página de login, não para sessão expirada
      console.log("Redirecionando para página de login após logout (mesmo com erro)");
      
      // Chamar handleLogout para redirecionar para a página de login
      setTimeout(() => {
        handleLogout();
      }, 100);
      
      toast({
        title: t('logoutSuccess'),
        description: t('logoutSuccessDesc'),
        variant: "default",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook useAuth com tipagem de retorno explícita para o React 19
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return context;
}