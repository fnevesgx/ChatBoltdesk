import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
// ThemeProvider já importado no ThemeContextProvider
import { LanguageProvider } from "./lib/LanguageContext";
import { ThemeContextProvider } from "./lib/ThemeContext";
import { AuthProvider } from "./hooks/use-auth";
import { SessionExpirationProvider } from "./lib/SessionExpirationContext";
import { ProtectedRoute } from "./lib/protected-route";
import NotFound from "@/pages/not-found";
import NotFoundProtected from "@/pages/not-found-protected";
import ChatApp from "@/pages/ChatApp";
import AuthPage from "@/pages/auth-page";
import DepartamentosPage from "@/pages/DepartamentosPage";
import SettingsPage from "@/pages/SettingsPage";
import FeedbackFormPage from "@/pages/standalone/feedback-form";
import SessionExpiredPage from "@/pages/SessionExpiredPage";


// React 19 recomenda tipos mais explícitos

// No React 19, é recomendável definir tipos explícitos para as props e retornos
function Router(): React.JSX.Element {
  return (
    <Switch>
      {/* Rotas protegidas com ServerSidebar */}
      <ProtectedRoute path="/" component={ChatApp} />
      <ProtectedRoute path="/departamentos" component={DepartamentosPage} />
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

// Componente App com tipagem explícita (React 19)
function App(): React.JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ThemeContextProvider>
          <SessionExpirationProvider>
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
