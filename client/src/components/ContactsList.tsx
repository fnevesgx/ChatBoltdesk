import { useState, useEffect, useRef } from "react";
import { User as BaseUser, Tag } from "@shared/schema";

// Estendendo a interface User para incluir propriedades adicionais usadas na UI
interface User extends BaseUser {
  lastMessageTime?: string;
  ticketNumber?: string;
  lastMessage?: string;
  unreadCount?: number;
}
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import {
  formatMessageDate,
  getSourceIconSvg,
  getSourceName,
  cn,
} from "@/lib/utils";
import {
  FaWhatsapp,
  FaInstagram,
  FaTelegram,
  FaFacebook,
  FaGlobe,
  FaTag,
} from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  webSocketService,
  WebSocketError,
  ConnectionError,
  AuthenticationError,
  MessageError,
} from "@/lib/websocket";
import { useLanguageContext } from "../lib/LanguageContext";
import ContactAvatar from "./ContactAvatar";

interface MenuMessage {
  phone?: string;
  isGroup?: boolean;
  description?: string;
  buttonText?: string;
  sections?: Array<{
    title?: string;
    rows?: Array<{
      rowId?: string;
      title?: string;
    }>;
  }>;
}

function formatLastMessage(message: string): string {
  if (!message) return "";
  
  const trimmed = message.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return message;
  }
  
  try {
    const parsed = JSON.parse(trimmed) as MenuMessage;
    
    if (parsed.sections && Array.isArray(parsed.sections)) {
      const optionCount = parsed.sections.reduce((acc, section) => {
        return acc + (section.rows?.length || 0);
      }, 0);
      
      const description = parsed.description || parsed.buttonText || "Menu";
      return `📋 ${description}${optionCount > 0 ? ` (${optionCount} opções)` : ""}`;
    }
    
    if (parsed.buttonText) {
      return `📋 ${parsed.buttonText}`;
    }
    
    return message;
  } catch {
    const descMatch = trimmed.match(/"description"\s*:\s*"([^"]+)"/);
    const buttonMatch = trimmed.match(/"buttonText"\s*:\s*"([^"]+)"/);
    
    if (descMatch || buttonMatch) {
      const label = descMatch?.[1] || buttonMatch?.[1] || "Menu";
      return `📋 ${label}`;
    }
    
    return message;
  }
}

type ContactStatus =
  | "inProgress"
  | "closed"
  | "queue"
  | "all"
  | "bot"
  | "group";

interface ContactsListProps {
  contacts: User[];
  activeContact: User | null;
  onSelectContact: (contact: User) => void;
  currentUser: User;
  isLoading: boolean;
  activeStatus?: ContactStatus;
  isFetchingMore?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  searchTerm?: string;
  onSearchChange?: (term: string) => void;
}

const ContactsList: React.FC<ContactsListProps> = ({
  contacts,
  activeContact,
  onSelectContact,
  currentUser,
  isLoading,
  activeStatus = "inProgress",
  isFetchingMore = false,
  hasNextPage = false,
  onLoadMore,
  searchTerm = "",
  onSearchChange,
}) => {
  const { language, t } = useLanguageContext();
  const [localSearchQuery, setLocalSearchQuery] = useState(searchTerm);
  const [contactTags, setContactTags] = useState<Record<number, Tag[]>>({});
  const { logoutMutation } = useAuth();
  const { toast } = useToast();
  const [_, navigate] = useLocation();

  const handleLogout = async () => {
    try {
      // Limpar dados locais e WebSocket
      try {
        webSocketService.disconnect();
      } catch (error: unknown) {
        if (error instanceof WebSocketError) {
          console.error("Erro ao desconectar WebSocket:", error.message);
        } else {
          console.error("Erro desconhecido ao desconectar WebSocket:", error);
        }
      }

      // Chamar a API de logout
      await logoutMutation.mutateAsync();

      // Limpar qualquer cache ou dados locais
      localStorage.removeItem("theme");
      localStorage.removeItem("language");
      sessionStorage.clear();

      // Redirecionar para a página de login
      toast({
        title: "Logout efetuado com sucesso",
        description: "Você foi desconectado do sistema",
      });

      navigate("/auth");
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      toast({
        title: "Erro ao fazer logout",
        description: "Tente novamente em alguns instantes",
        variant: "destructive",
      });
    }
  };

  // // Buscar as tags para cada contato
  // useEffect(() => {
  //   const fetchContactTags = async () => {
  //     const tagsData: Record<number, Tag[]> = {};

  //     // Para cada contato, vamos buscar suas tags
  //     await Promise.all(
  //       contacts.map(async (contact) => {
  //         try {
  //           // Criar uma relação entre o contato atual e o usuário logado
  //           const relation =
  //             currentUser.id !== contact.id
  //               ? {
  //                   contact,
  //                   contactId: contact.id,
  //                 }
  //               : null;

  //           try {
  //             if (!relation) return;

  //             const { contact, contactId } = relation;
  //             const response = await fetch(`/api/contacts/${contactId}/tags`);

  //             if (response.ok) {
  //               const tags = await response.json();
  //               if (tags.length > 0) {
  //                 tagsData[contact.id] = tags;
  //               }
  //             }
  //           } catch (error) {
  //             // Just ignore failures silently
  //           }
  //         } catch (error) {
  //           // Just ignore failures silently
  //         }
  //       }),
  //     );

  //     setContactTags(tagsData);
  //   };

  //   if (contacts.length > 0 && currentUser) {
  //     fetchContactTags();
  //   }
  // }, [contacts, currentUser]);

  // Function to render source icon based on user's source property
  const getSourceIcon = (source?: string | null) => {
    switch (source?.toLowerCase()) {
      case "whatsapp":
        return <FaWhatsapp className="text-green-500" title="WhatsApp" />;
      case "instagram":
        return <FaInstagram className="text-pink-500" title="Instagram" />;
      case "telegram":
        return <FaTelegram className="text-blue-500" title="Telegram" />;
      case "facebook":
        return <FaFacebook className="text-blue-600" title="Facebook" />;
      case "web":
      default:
        return <FaGlobe className="text-gray-500" title="Web Chat" />;
    }
  };

  // Handler para mudança no campo de busca
  const handleSearchChange = (value: string) => {
    setLocalSearchQuery(value);
    if (onSearchChange) {
      onSearchChange(value);
    }
  };

  // Sincronizar termo de busca externo com estado local
  useEffect(() => {
    setLocalSearchQuery(searchTerm);
  }, [searchTerm]);

  // Usar contatos diretamente (a busca já é feita via API)
  const filteredContacts = contacts;

  if (isLoading) {
    return (
      <>
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="px-3 py-2 flex items-center">
              <Skeleton className="w-12 h-12 rounded-full" />
              <div className="ml-3 flex-1">
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="p-2 sm:p-3 border-b border-gray-200 dark:border-gray-700">
        <div className="relative">
          <input
            type="text"
            placeholder={t("searchContacts")}
            value={localSearchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 sm:py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg 
                     focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary
                     bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          />
          <svg
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>
      {/* Contacts list */}
      <div
        className="flex-1 overflow-y-auto custom-scrollbar"
        onScroll={(e) => {
          const target = e.currentTarget;
          const scrollBottom =
            target.scrollHeight - target.scrollTop - target.clientHeight;
          if (
            scrollBottom < 100 &&
            hasNextPage &&
            !isFetchingMore &&
            onLoadMore
          ) {
            onLoadMore();
          }
        }}
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : filteredContacts.length > 0 ? (
          <div className="pb-4">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                onClick={() => onSelectContact(contact)}
                className={`p-2 sm:p-3 border-b border-gray-200 dark:border-gray-700 cursor-pointer transition-colors
                          hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                            activeContact?.id === contact.id
                              ? "bg-gray-100 dark:bg-gray-700"
                              : ""
                          }`}
              >
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div className="relative">
                    <ContactAvatar
                      avatar={contact.avatar}
                      name={contact.fullName || contact.username}
                      size="medium"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-1">
                      <div
                        dangerouslySetInnerHTML={{
                          __html: getSourceIconSvg(contact.source || ""),
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <h3 className="text-sm font-medium truncate">
                          {contact.fullName || contact.username}
                        </h3>
                      </div>
                      {/* Horário HH:MM da última mensagem */}
                      {contact.lastMessageTime && (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {new Date(contact.lastMessageTime).toLocaleTimeString(
                            "pt-BR",
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col space-y-1 mt-1">
                      {/* Número do contato mascarado + contador de não lidas */}
                      <div className="flex items-center justify-between text-[14px] font-bold">
                        {(contact as any).maskedPhone && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {(contact as any).maskedPhone}
                          </p>
                        )}
                        <span
                          className="flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full border-2"
                          style={
                            contact.unreadCount === 0
                              ? { display: "none" }
                              : {
                                  backgroundColor: "#22c55e",
                                  borderColor: "#22c55e",
                                  color: "#ffffff",
                                }
                          }
                        >
                          {contact.unreadCount}
                        </span>
                      </div>

                      {/* Última mensagem */}
                      {contact.lastMessage && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {formatLastMessage(contact.lastMessage)}
                        </p>
                      )}

                      {/* Atendimento e Atendente */}
                      {(contact as any).idAtendimento && (
                        <p className="text-[10px] text-gray-400 dark:text-gray-500">
                          Atendimento: {(contact as any).idAtendimento}
                          {(contact as any).nomeAtendente &&
                            ` - Atendente: ${(contact as any).nomeAtendente}`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tags do contato - ocupam linha toda após avatar/informações */}
                {(contact as any).contactTag && (
                  <div className="flex flex-wrap gap-1 mt-2 w-full">
                    {(contact as any).contactTag
                      .split(";")
                      .map((tag: string, index: number) => {
                        const trimmedTag = tag.trim();
                        if (!trimmedTag) return null;
                        return (
                          <span
                            key={index}
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                          >
                            {trimmedTag}
                          </span>
                        );
                      })}
                  </div>
                )}
              </div>
            ))}
            {/* Loading indicator for infinite scroll */}
            {isFetchingMore && (
              <div className="flex items-center justify-center py-4">
                <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-4 text-center">
            <div className="w-16 h-16 mb-4 text-gray-400">
              <svg
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-1">
              {activeStatus === "inProgress" && t("noContactsInProgress")}
              {activeStatus === "closed" && t("noContactsClosed")}
              {activeStatus === "queue" && t("noContactsQueue")}
              {activeStatus === "bot" && t("noContactsBot")}
              {activeStatus === "group" && t("noContactsGroup")}
              {activeStatus === "all" && t("noContactsAll")}
            </h3>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactsList;
