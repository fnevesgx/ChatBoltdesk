import React from 'react';
import { ServerSidebar } from '@/components/ServerSidebar';
import { useAuth } from '@/hooks/use-auth';
import useMobileView from '@/hooks/useMobileView';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps): React.JSX.Element {
  const { user } = useAuth();
  const { isMobile } = useMobileView();
  
  if (!user) return <>{children}</>;
  
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Barra lateral estilo Discord - sempre visível em modo desktop */}
      {!isMobile && <ServerSidebar currentUser={user} />}
      
      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}