import { useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/Header";
import { ServerSidebar } from "@/components/ServerSidebar";
import { DepartamentosContent } from "@/components/DepartamentosContent";

export default function DepartamentosPage() {
  const { user } = useAuth();
  
  return (
    <div className="flex h-screen bg-background">
      {/* Barra lateral */}
      <ServerSidebar currentUser={user!} />
      
      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header com logo */}
        <Header isMobile={false} />
        
        <div className="flex-1 overflow-auto px-4 py-6">
          <DepartamentosContent fullPage={true} />
        </div>
      </div>
    </div>
  );
}