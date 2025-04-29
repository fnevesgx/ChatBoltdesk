import React from 'react';
import { ServerSidebar } from '@/components/ServerSidebar';
import { useAuth } from '@/hooks/use-auth';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps): React.JSX.Element {
  const { user } = useAuth();
  
  if (!user) return <>{children}</>;
  
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Barra lateral estilo Discord - sempre visível em todos os modos */}
      <ServerSidebar currentUser={user} />
      
      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}