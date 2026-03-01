import React, { useState } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { useLanguageContext } from "@/lib/LanguageContext";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CampanhaSelector } from "@/components/CampanhaSelector";
import { Campanha } from "@shared/schema";

interface HeaderProps {
  isMobile?: boolean;
  onMobileMenuToggle?: () => void;
  onMobileProfileToggle?: () => void;
}

export function Header({
  isMobile = false,
  onMobileMenuToggle,
  onMobileProfileToggle,
}: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguageContext();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedCampanha, _setSelectedCampanha] = useState<Campanha | null>(
    user?.rubotAuth?.campanhaAtual || null,
  );

  // Função para gerenciar a mudança de campanha
  const handleCampanhaChange = async (campanha: Campanha | null) => {
    try {
      // Atualizar o estado com a nova campanha
      _setSelectedCampanha(campanha);

      // Especificar o GUID da campanha como parâmetro para a API
      const campanhaGuid = campanha?.EncurtadorURLGUID || null;

      // Atualizar a sessão via API (opcional, depende do backend)
      try {
        await fetch("/api/user/campanha", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ campanhaGuid }),
        });

        // Invalidar todas as queries para forçar a recarga dos dados
        if (user) {
          queryClient.invalidateQueries({
            queryKey: [`/api/users/${user.id}/contacts`],
          });

          // Força a recarga dos contatos
          queryClient.refetchQueries({
            queryKey: [`/api/users/${user.id}/contacts`],
          });
        }
      } catch (error) {
        console.error("Erro ao atualizar campanha na sessão:", error);
      }

      return true;
    } catch (error) {
      console.error("Erro ao mudar de campanha:", error);
      // Ignorar erros de rede/conexão silenciosamente
      const errorMessage = (error as Error)?.message || "";
      // Ignorar erros sem mensagem ou erros de rede
      if (
        !errorMessage ||
        errorMessage.includes("Network") ||
        errorMessage.includes("Failed to fetch") ||
        errorMessage.includes("connection") ||
        errorMessage.includes("ECONNREFUSED") ||
        errorMessage.includes("timeout")
      ) {
        console.warn(
          "Erro de conexão ignorado:",
          errorMessage || "sem mensagem",
        );
        return false;
      }
      console.error("Erro ao mudar campanha:", error, "Header.tsx:86");
      toast({
        title: t("connectionError"),
        description: t("errorLoadingContacts"),
        variant: "destructive",
      });
      return false;
    }
  };

  return (
    <header className="bg-card shadow-sm p-3 flex items-center justify-between z-10">
      <div className="flex items-center space-x-2">
        {isMobile && onMobileMenuToggle && (
          <button
            onClick={onMobileMenuToggle}
            className="text-foreground focus:outline-none"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        )}

        {/* Logo Boltdesk */}
        <div className="flex items-center">
          <img
            src="/assets/boltdesk-logo.png"
            alt="Boltdesk Logo"
            className="h-8 sm:h-10"
          />
        </div>
      </div>

      {/* Seletor de Campanhas - centralizado */}
      <div className="flex-1 flex justify-center">
        {user?.rubotAuth?.campanhas && (
          <CampanhaSelector
            campanhas={user.rubotAuth.campanhas}
            selectedCampanha={selectedCampanha}
            onChange={handleCampanhaChange}
          />
        )}
      </div>

      <div className="flex items-center space-x-3">
        {/* Controles de tema e idioma */}
        <div className="hidden sm:flex items-center space-x-2">
          {/* Switch de tema (sol/lua) */}
          <div className="flex items-center bg-muted rounded-full p-1">
            <span
              className={`inline-flex p-1 ${theme === "light" ? "text-primary" : "text-muted-foreground"}`}
            >
              <Sun size={14} />
            </span>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(checked: boolean) =>
                setTheme(checked ? "dark" : "light")
              }
              className="mx-1 h-5 w-9"
            />
            <span
              className={`inline-flex p-1 ${theme === "dark" ? "text-primary" : "text-muted-foreground"}`}
            >
              <Moon size={14} />
            </span>
          </div>

          {/* Selector de idioma */}
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-[110px] h-8 text-xs">
              <SelectValue
                placeholder={
                  language === "pt-BR"
                    ? "Português"
                    : language === "en-US"
                      ? "English"
                      : "Español"
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pt-BR" className="text-xs">
                Português
              </SelectItem>
              <SelectItem value="en-US" className="text-xs">
                English
              </SelectItem>
              <SelectItem value="es-ES" className="text-xs">
                Español
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Botão para exibir detalhes do perfil em telas móveis */}
        {isMobile && onMobileProfileToggle && (
          <button
            onClick={onMobileProfileToggle}
            className="text-foreground focus:outline-none"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
