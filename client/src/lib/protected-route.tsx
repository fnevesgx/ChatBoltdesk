import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route } from "wouter";
import { Layout } from "@/components/Layout";

// Usando tipagem mais explícita com React 19
export function ProtectedRoute({
  path,
  component: Component,
}: {
  path: string;
  component: React.ComponentType<any>; // Tipagem mais específica para o React 19
}): React.JSX.Element {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Route path={path}>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </Route>
    );
  }

  // Verifica se tem autenticação 
  if (!user) {
    return (
      <Route path={path}>
        <Redirect to="/auth" />
      </Route>
    );
  }

  // Renderiza o componente dentro do Layout que inclui a ServerSidebar
  return (
    <Route path={path}>
      <Layout>
        <Component />
      </Layout>
    </Route>
  );
}