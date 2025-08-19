import React, { useState } from 'react';
import { ServerSidebar } from '@/components/ServerSidebar';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/Header';
import { useLanguageContext } from '@/lib/LanguageContext';
import { DepartamentosContent } from '@/components/DepartamentosContent';
import { 
  ChevronLeft,
  ChevronRight,
  Building2
} from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuth();
  const { t } = useLanguageContext();
  const [selectedTab, setSelectedTab] = useState("departments");
  const [showSidebar, setShowSidebar] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(true);
  
  if (!user) return null;

  return (
    <div className="flex h-screen bg-background">
      {/* Barra lateral do servidor - visível apenas quando showSidebar for true */}
      {showSidebar && <ServerSidebar currentUser={user} />}
      
      {/* Conteúdo principal */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header com seletor de campanha, tema e idioma */}
        <Header isMobile={false} onMobileMenuToggle={() => setShowSidebar(!showSidebar)} />
        
        {/* Conteúdo principal com a barra lateral de configurações */}
        <div className="flex flex-1 overflow-hidden">
          {/* Barra lateral de opções de configuração (similar à lista de contatos) */}
          <div className={`${showOptionsMenu ? 'w-72' : 'w-16'} border-r border-border bg-card flex flex-col overflow-hidden transition-all duration-300`}>
            {/* Cabeçalho com título e botão de toggle */}
            <div className="p-4 border-b flex items-center justify-between">
              {showOptionsMenu && <h2 className="text-lg font-semibold">{t('settings')}</h2>}
              <button 
                onClick={() => setShowOptionsMenu(!showOptionsMenu)} 
                className={`p-1.5 rounded-md bg-card hover:bg-primary/10 hover:text-primary transition-colors ${!showOptionsMenu ? 'mx-auto' : ''}`}
                title={showOptionsMenu ? "Colapsar menu" : "Expandir menu"}
              >
                {showOptionsMenu ? 
                  <ChevronLeft className="h-5 w-5" /> : 
                  <ChevronRight className="h-5 w-5" />
                }
              </button>
            </div>

            {/* Navegação de configurações */}
            <div className="flex-1 overflow-auto">
              {showOptionsMenu ? (
                <>
                  <div className="p-2">
                    <h3 className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Configurações
                    </h3>
                    <div className="space-y-1 mt-1">
                      <button
                        onClick={() => setSelectedTab("departments")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "departments" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <Building2 className="mr-2 h-4 w-4" />
                        {t('departments')}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center pt-4 space-y-4">
                  <button
                    onClick={() => setSelectedTab("departments")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "departments" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('departments')}
                  >
                    <Building2 className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* Área de conteúdo principal (similar à área de chat) */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Conteúdo da configuração selecionada */}
            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-3xl">
                {selectedTab === "departments" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('departments')}</h1>
                      <p className="text-muted-foreground mb-6">Gerencie os departamentos da sua organização</p>
                    </div>
                    
                    {/* Integração do componente DepartamentosContent */}
                    <DepartamentosContent fullPage={false} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}