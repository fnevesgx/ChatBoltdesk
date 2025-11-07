import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
// ThemeProvider já importado no ThemeContextProvider
import { LanguageProvider } from "./lib/LanguageContext";
import { ThemeContextProvider } from "./lib/ThemeContext";
import { AuthProvider } from "./hooks/use-auth";
import { SessionExpirationProvider, useSessionExpiration } from "./lib/SessionExpirationContext";
import { ProtectedRoute } from "./lib/protected-route";
import NotFound from "@/pages/not-found";
import NotFoundProtected from "@/pages/not-found-protected";
import ChatApp from "@/pages/ChatApp";
import AuthPage from "@/pages/auth-page";
import DepartamentosPage from "@/pages/DepartamentosPage";
import ContactsManagementPage from "@/pages/ContactsManagementPage";
import SettingsPage from "@/pages/SettingsPage";
import FeedbackFormPage from "@/pages/standalone/feedback-form";
import SessionExpiredPage from "@/pages/SessionExpiredPage";
import { useEffect } from "react";


// React 19 recomenda tipos mais explícitos

// No React 19, é recomendável definir tipos explícitos para as props e retornos
function Router(): React.JSX.Element {
  return (
    <Switch>
      {/* Rotas protegidas com ServerSidebar */}
      <ProtectedRoute path="/" component={ChatApp} />
      <ProtectedRoute path="/departamentos" component={DepartamentosPage} />
      <ProtectedRoute path="/contatos" component={ContactsManagementPage} />
      <ProtectedRoute path="/estatisticas" component={NotFoundProtected} />
      <ProtectedRoute path="/configuracoes" component={SettingsPage} />
      
      {/* Rotas públicas sem ServerSidebar */}
      <Route path="/auth">
        <AuthPage />
      </Route>
      
      {/* Página de sessão expirada */}
      <Route path="/session-expired">
        <SessionExpiredPage />
      </Route>
      
      {/* Páginas standalone não precisam de autenticação */}
      <Route path="/standalone/feedback">
        <FeedbackFormPage />
      </Route>
      
      {/* Página 404 - versão não autenticada */}
      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

// Monitor de sessões expiradas
function SessionExpirationMonitor(): React.JSX.Element {
  const { sessionExpired, handleSessionExpired } = useSessionExpiration();
  const [, navigate] = useLocation();

  // Escuta os eventos globais de erro HTTP 401/403
  useEffect(() => {
    const handleUnauthorizedResponse = (event: CustomEvent<any>) => {
      console.log("Event handler: evento 401 detectado", event.detail);
      
      // Verificações para evitar redirecionamentos incorretos
      const currentPath = window.location.pathname;
      const detail = event.detail || {};
      
      // Se estamos na página de login/auth, ignoramos o evento
      if (currentPath === '/auth' || currentPath === '/login') {
        console.log("Ignorando evento 401 na página de autenticação");
        return;
      }
      
      // Se a requisição for para /api/user e estamos verificando autenticação, ignorar
      if (detail.isUserCheck) {
        console.log("Ignorando evento 401 para verificação de usuário");
        return;
      }
      
      // Se for um processo de login ou autenticação de WebSocket, ignorar
      if (detail.isLoginProcess || detail.isWebSocketAuth || detail.isAuthPage) {
        console.log("Ignorando evento 401 durante processo de autenticação");
        return;
      }
      
      // Se passar por todas as verificações, é uma sessão expirada genuína
      console.log("Sessão realmente expirada, redirecionando...");
      handleSessionExpired();
    };

    // Criar tipo personalizado para o Event
    window.addEventListener('unauthorized-response', handleUnauthorizedResponse as EventListener);
    
    return () => {
      window.removeEventListener('unauthorized-response', handleUnauthorizedResponse as EventListener);
    };
  }, [handleSessionExpired]);

  // Redirecionar para a página de sessão expirada quando o estado mudar
  useEffect(() => {
    if (sessionExpired) {
      console.log("Redirecionando para página de sessão expirada");
      navigate('/session-expired');
    }
  }, [sessionExpired, navigate]);

  return <></>; // Este componente não renderiza nada
}

// Componente App com tipagem explícita (React 19)
function App(): React.JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ThemeContextProvider>
          <SessionExpirationProvider>
            <SessionExpirationMonitor />
            <AuthProvider>
              <TooltipProvider>
                <Toaster />
                <Router />
              </TooltipProvider>
            </AuthProvider>
          </SessionExpirationProvider>
        </ThemeContextProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
