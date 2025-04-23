import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
  useQueryClient
} from "@tanstack/react-query";
import { User } from "@shared/schema";
import { getQueryFn, apiRequest } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { rubotAuth } from "@/lib/rubotAuth";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<User, Error, RegisterData>;
  rubotUser: RubotUser | null;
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

type RubotUser = {
  userGuid: string;
  token: string;
  campanhas: any[];
  campanhaAtual?: any;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [rubotUser, setRubotUser] = useState<RubotUser | null>(null);

  // Verificar se já existe um token no localStorage
  useEffect(() => {
    const checkExistingAuth = () => {
      const token = rubotAuth.getToken();
      const userGuid = rubotAuth.getUserGuid();
      const campanhas = rubotAuth.getCampanhas();
      
      if (token && userGuid) {
        setRubotUser({
          token,
          userGuid,
          campanhas,
          campanhaAtual: campanhas.length > 0 ? campanhas[0] : undefined
        });
      }
    };
    
    checkExistingAuth();
  }, []);

  const {
    data: user = null,
    error,
    isLoading,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const loginMutation = useMutation<User, Error, LoginData>({
    mutationFn: async (credentials: LoginData) => {
      // Autenticar com a API do RuBOT
      const result = await rubotAuth.getAccessToken(credentials.username, credentials.password);
      
      if (!result.success) {
        throw new Error(result.error || "Falha na autenticação");
      }
      
      // Verificar se temos os dados necessários
      const token = rubotAuth.getToken();
      const userGuid = rubotAuth.getUserGuid();
      const campanhas = rubotAuth.getCampanhas();
      
      if (!token || !userGuid) {
        throw new Error("Dados de autenticação incompletos");
      }
      
      // Armazenar os dados do usuário RuBOT
      setRubotUser({
        token,
        userGuid,
        campanhas,
        campanhaAtual: campanhas.length > 0 ? campanhas[0] : undefined
      });
      
      // Depois de autenticar com RuBOT, autenticar com nossa API local
      // Podemos personalizar isso ou remover caso não seja necessário
      try {
        const res = await apiRequest("POST", "/api/login", credentials);
        return await res.json();
      } catch (err) {
        // Se falhar o login local, cria um usuário temporário baseado nos dados do RuBOT
        const userInfo = {
          id: 1,
          username: credentials.username,
          fullName: credentials.username,
          password: "",
          source: "RuBOT",
          status: "Available",
          avatar: null,
          phone: null,
          email: null,
          company: null,
          location: null,
          enableAudioTranscription: true,
          clientSettings: { language: 'pt-BR', maxAudioLength: 60 },
        };
        
        // Armazenar no localStorage para persistência
        localStorage.setItem("localUser", JSON.stringify(userInfo));
        
        return userInfo as User;
      }
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
      toast({
        title: "Login realizado com sucesso",
        description: `Bem-vindo, ${user.fullName || user.username}!`,
      });
    },
    onError: (error: Error) => {
      // Limpar dados de autenticação em caso de erro
      rubotAuth.logout();
      setRubotUser(null);
      
      toast({
        title: "Falha no login",
        description: error.message || "Usuário ou senha incorretos",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation<User, Error, RegisterData>({
    mutationFn: async (userData: RegisterData) => {
      // Para o registro podemos usar apenas nossa API local
      // ou implementar um registro no RuBOT se disponível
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
      toast({
        title: "Falha no registro",
        description: error.message || "Não foi possível criar a conta",
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      // Limpar autenticação RuBOT
      rubotAuth.logout();
      setRubotUser(null);
      
      // Limpar localStorage
      localStorage.removeItem("localUser");
      
      // Chamar logout da API local
      try {
        await apiRequest("POST", "/api/logout");
      } catch (e) {
        console.log("Erro ao fazer logout da API local, continuando...");
      }
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      // Invalidar todas as queries para forçar a recarregar dados quando o usuário logar novamente
      queryClient.invalidateQueries();
      
      toast({
        title: "Logout realizado com sucesso",
        description: "Você foi desconectado do sistema",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao fazer logout",
        description: error.message || "Tente novamente",
        variant: "destructive",
      });
    },
  });

  // Verificar se temos usuário local mas não temos user da API
  useEffect(() => {
    if (!user && !isLoading) {
      const localUserStr = localStorage.getItem("localUser");
      if (localUserStr && rubotUser) {
        try {
          const localUser = JSON.parse(localUserStr);
          queryClient.setQueryData(["/api/user"], localUser);
        } catch (e) {
          console.error("Erro ao parsear usuário local:", e);
        }
      }
    }
  }, [user, isLoading, rubotUser, queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
        rubotUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return context;
}