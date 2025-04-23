import { createContext, ReactNode, useContext } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { User } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguageContext } from "../lib/LanguageContext";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: any;
  logoutMutation: any;
  registerMutation: any;
};

type LoginData = Pick<User, "username" | "password">;

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const { language } = useLanguageContext();
  
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      const res = await apiRequest("POST", "/api/login", credentials);
      return await res.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
      
      toast({
        title: language === 'pt-BR' ? 'Login bem-sucedido' : 
               language === 'en-US' ? 'Login successful' : 
               'Inicio de sesión exitoso',
        description: language === 'pt-BR' ? 'Bem-vindo de volta!' : 
                    language === 'en-US' ? 'Welcome back!' : 
                    '¡Bienvenido de vuelta!',
      });
    },
    onError: (error: Error) => {
      toast({
        title: language === 'pt-BR' ? 'Falha no login' : 
               language === 'en-US' ? 'Login failed' : 
               'Error de inicio de sesión',
        description: error.message || (
          language === 'pt-BR' ? 'Nome de usuário ou senha incorretos' : 
          language === 'en-US' ? 'Incorrect username or password' : 
          'Nombre de usuario o contraseña incorrectos'
        ),
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: any) => {
      const res = await apiRequest("POST", "/api/register", userData);
      return await res.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
      
      toast({
        title: language === 'pt-BR' ? 'Conta criada' : 
               language === 'en-US' ? 'Account created' : 
               'Cuenta creada',
        description: language === 'pt-BR' ? 'Sua conta foi criada com sucesso!' : 
                    language === 'en-US' ? 'Your account has been created successfully!' : 
                    '¡Tu cuenta ha sido creada exitosamente!',
      });
    },
    onError: (error: Error) => {
      toast({
        title: language === 'pt-BR' ? 'Falha no registro' : 
               language === 'en-US' ? 'Registration failed' : 
               'Error de registro',
        description: error.message || (
          language === 'pt-BR' ? 'Não foi possível criar a conta' : 
          language === 'en-US' ? 'Could not create account' : 
          'No se pudo crear la cuenta'
        ),
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      
      toast({
        title: language === 'pt-BR' ? 'Logout realizado' : 
               language === 'en-US' ? 'Logged out' : 
               'Sesión cerrada',
        description: language === 'pt-BR' ? 'Você saiu com sucesso!' : 
                    language === 'en-US' ? 'You have been logged out successfully!' : 
                    '¡Has cerrado sesión exitosamente!',
      });
    },
    onError: (error: Error) => {
      toast({
        title: language === 'pt-BR' ? 'Falha no logout' : 
               language === 'en-US' ? 'Logout failed' : 
               'Error al cerrar sesión',
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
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

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}