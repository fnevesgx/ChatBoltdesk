import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { LogIn } from "lucide-react";
import { useSessionExpiration } from "@/lib/SessionExpirationContext";
import { useTheme } from "next-themes";
import { useLanguageContext } from "@/lib/LanguageContext";
import { Language } from "@/components/AppSettings";
import { queryClient } from "@/lib/queryClient";

export default function SessionExpiredPage() {
  const [, setLocation] = useLocation();
  const { resetSessionExpired } = useSessionExpiration();
  const { theme } = useTheme();
  const { language, t } = useLanguageContext();

  // Estado local para garantir que a página seja renderizada com o mesmo idioma
  // que estava sendo usado antes da sessão expirar
  const [currentLanguage, setCurrentLanguage] = useState<Language>("en-US");

  // Detectar o idioma que estava em uso ou usar o padrão do navegador
  useEffect(() => {
    // Primeiro tenta obter o idioma salvo no localStorage
    const storedLanguage = localStorage.getItem(
      "preferred-language",
    ) as Language | null;

    if (storedLanguage) {
      setCurrentLanguage(storedLanguage);
    } else {
      // Se não houver preferência salva, detecta o idioma do navegador
      const browserLanguage = navigator.language;

      // Mapeia o idioma do navegador para os idiomas suportados
      if (browserLanguage.startsWith("pt")) {
        setCurrentLanguage("pt-BR");
      } else if (browserLanguage.startsWith("es")) {
        setCurrentLanguage("es-ES");
      } else if (browserLanguage.startsWith("en")) {
        setCurrentLanguage("en-US");
      } else {
        // Padrão para inglês se o idioma não for suportado
        setCurrentLanguage("en-US");
      }
    }
  }, []);

  const handleReturnToLogin = () => {
    // Limpar o cache do usuário para evitar redirecionamento indevido
    queryClient.setQueryData(["/api/user"], null);
    queryClient.removeQueries({ queryKey: ["/api/user"] });
    queryClient.clear();
    
    // Resetar o estado de sessão expirada antes de redirecionar
    resetSessionExpired();
    
    // Usar redirecionamento direto do navegador para garantir que a URL mude imediatamente
    window.location.href = "/auth";
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      <div className="max-w-md w-full bg-card rounded-lg shadow-lg p-8 text-center animate-fade-in">
        <div className="flex justify-center mb-6">
          <img
            src="/assets/boltdesk-logo.png"
            alt="BoltDesk Logo"
            className="h-10 mx-auto"
          />
        </div>

        <h1 className="text-2xl font-bold mb-4 text-primary">
          {t("sessionExpired.title")}
        </h1>

        <div className="bg-amber-100 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-md p-4 mb-6">
          <p className="text-amber-800 dark:text-amber-300 text-sm">
            {t("sessionExpired.description")}
          </p>
        </div>

        <p className="text-muted-foreground mb-6">
          {t("sessionExpired.securityNote")}
        </p>

        <Button onClick={handleReturnToLogin} className="w-full">
          <LogIn className="mr-2 h-4 w-4" />
          {t("sessionExpired.backToLogin")}
        </Button>
      </div>
    </div>
  );
}
