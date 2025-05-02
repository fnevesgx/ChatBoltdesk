import { useEffect, useCallback, useReducer, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import ContactsList from "@/components/ContactsList";
import ChatPanel from "@/components/ChatPanel";
import ContactDetails from "@/components/ContactDetails";
import AppSettings from "@/components/AppSettings";
import { User, Message, Tag, Campanha } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import useMobileView from "@/hooks/useMobileView";
import useChat from "@/hooks/useChat";
import { useAuth } from "@/hooks/use-auth";
import { useLanguageContext } from "@/lib/LanguageContext";
import { useTheme } from "next-themes";
import { Sun, Moon, LogOut } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import webSocketService from "@/lib/websocket";
import { VERSION } from "@/lib/version";
import { Button } from "@/components/ui/button";
import { CampanhaSelector } from "@/components/CampanhaSelector";
import { ServerSidebar } from "@/components/ServerSidebar";
import { CHAT_CONFIG } from "@/config/chat";
import { chatReducer, initialChatState } from "@/reducers/chatReducer";
import { MessageRateLimiter } from "@/utils/rateLimiter";
import type { ChatError, ContactStatus } from "@/types/chat";

const messageRateLimiter = new MessageRateLimiter();

const ChatApp: React.FC = () => {
  const { toast } = useToast();
  const { isMobile, activeMobilePanel, setActiveMobilePanel } = useMobileView();
  const { t, language, setLanguage } = useLanguageContext();
  const { theme, setTheme } = useTheme();
  const { logoutMutation, user } = useAuth();
  const [_, navigate] = useLocation();
  const queryClient = useQueryClient();

  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const {
    currentUser,
    activeContact,
    replyToMessage,
    showDetailsPanel,
    activeContactStatus,
  } = state;

  const {
    messages,
    sendMessage,
    sendImageMessage,
    sendAudioMessage,
    markMessageAsRead,
    isLoading: messagesLoading,
    isFetchingMore,
    hasNextPage,
    fetchNextPage,
  } = useChat(currentUser.id, activeContact?.id);

  // Fetch contacts for current user based on status
  const { data: contacts = [], isLoading: contactsLoading } = useQuery<User[]>({
    queryKey: [
      `/api/users/${currentUser.id}/contacts`,
      { status: CHAT_CONFIG.STATUS_MAP[activeContactStatus] },
    ],
    enabled: !!currentUser.id,
  });

  // Fetch all contacts for counting
  const { data: allContacts = [] } = useQuery<User[]>({
    queryKey: [`/api/users/${currentUser.id}/contacts`],
    enabled: !!currentUser.id,
  });

  // Fetch tags for active contact
  const { data: contactTags = [] } = useQuery<Tag[]>({
    queryKey: [`/api/contacts/${activeContact?.id}/tags`],
    enabled: !!activeContact?.id,
  });

  // Add tags to active contact object
  const activeContactWithTags = useMemo(() => {
    if (!activeContact) return null;
    return { ...activeContact, tags: contactTags };
  }, [activeContact, contactTags]);

  // WebSocket connection management
  useEffect(() => {
    if (user?.id) {
      let reconnectAttempts = 0;

      const connectWebSocket = () => {
        try {
          webSocketService.init(user.id, user.id.toString());
          reconnectAttempts = 0;
        } catch (error) {
          console.error("WebSocket connection failed:", error);
        }
      };

      const reconnectInterval = setInterval(() => {
        if (
          !webSocketService.isConnected() &&
          reconnectAttempts < CHAT_CONFIG.WEBSOCKET.MAX_RECONNECT_ATTEMPTS
        ) {
          reconnectAttempts++;
          connectWebSocket();
        }
      }, CHAT_CONFIG.WEBSOCKET.RECONNECT_INTERVAL);

      connectWebSocket();

      return () => {
        clearInterval(reconnectInterval);
        webSocketService.disconnect();
      };
    }
  }, [user]);

  // Update current user when auth user changes
  useEffect(() => {
    if (user) {
      dispatch({ type: "SET_CURRENT_USER", payload: user });
    }
  }, [user]);

  const handleSendMessage = useCallback(
    async (content: string) => {
      if (!activeContact) return;

      if (!messageRateLimiter.canMakeRequest()) {
        const timeUntilReset = messageRateLimiter.getTimeUntilReset();
        toast({
          title: t("rate_limit_exceeded"),
          description: t("please_wait_seconds", {
            seconds: Math.ceil(timeUntilReset / 1000),
          }),
          variant: "destructive",
        });
        return;
      }

      try {
        // Verificar se estamos respondendo a uma mensagem do bot RuBOT
        let isRuBOTResponse = false;
        let campaignGuid = "";

        if (replyToMessage?.metadata) {
          try {
            const metadata = JSON.parse(replyToMessage.metadata);
            if (
              metadata.source === "webhook" &&
              metadata.externalSystem === "RuBOT"
            ) {
              isRuBOTResponse = true;
              campaignGuid = metadata.campanhaGuid || "";
            }
          } catch (e) {
            console.warn("Erro ao analisar metadados da mensagem:", e);
          }
        }

        const sentMessage = await sendMessage({
          content,
          replyToId: replyToMessage?.id,
        });

        if (isRuBOTResponse && replyToMessage && sentMessage) {
          try {
            const response = await fetch("/api/webhook/response", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                messageId: replyToMessage.id,
                content,
                campaignGuid,
              }),
            });

            if (!response.ok) {
              throw new Error("Failed to send response to RuBOT");
            }
          } catch (error) {
            const chatError = error as ChatError;
            console.error("Error sending response to webhook:", chatError);
            toast({
              title: t("webhook_error"),
              description: chatError.message || t("please_try_again"),
              variant: "destructive",
            });
          }
        }

        dispatch({ type: "SET_REPLY_MESSAGE", payload: null });
      } catch (error) {
        const chatError = error as ChatError;
        console.error("Error sending message:", chatError);
        toast({
          title: t("message_send_error"),
          description: chatError.message || t("please_try_again"),
          variant: "destructive",
        });
      }
    },
    [activeContact, replyToMessage, t, sendMessage],
  );

  const handleSendImage = useCallback(
    async (file: File) => {
      if (!activeContact) return;

      try {
        // Validate file size and type
        if (file.size > 5 * 1024 * 1024) {
          // 5MB limit
          throw new Error(t("image_too_large"));
        }

        if (!file.type.startsWith("image/")) {
          throw new Error(t("invalid_file_type"));
        }

        const imageUrl = URL.createObjectURL(file);
        await sendImageMessage({
          mediaUrl: imageUrl,
          replyToId: replyToMessage?.id,
        });

        dispatch({ type: "SET_REPLY_MESSAGE", payload: null });
      } catch (error) {
        const chatError = error as ChatError;
        console.error("Error sending image:", chatError);
        toast({
          title: t("image_send_error"),
          description: chatError.message || t("please_try_again"),
          variant: "destructive",
        });
      }
    },
    [activeContact, replyToMessage, t, sendImageMessage],
  );

  const handleSendAudio = useCallback(
    async (audioBlob: Blob) => {
      if (!activeContact) return;

      try {
        // Validate audio size
        if (audioBlob.size > 10 * 1024 * 1024) {
          // 10MB limit
          throw new Error(t("audio_too_large"));
        }

        await sendAudioMessage({
          mediaUrl: URL.createObjectURL(audioBlob),
          replyToId: replyToMessage?.id,
        });

        dispatch({ type: "SET_REPLY_MESSAGE", payload: null });
      } catch (error) {
        const chatError = error as ChatError;
        console.error("Error sending audio:", chatError);
        toast({
          title: t("audio_send_error"),
          description: chatError.message || t("please_try_again"),
          variant: "destructive",
        });
      }
    },
    [activeContact, replyToMessage, t, sendAudioMessage],
  );

  const handleSelectContact = useCallback(
    (contact: User) => {
      dispatch({ type: "SET_ACTIVE_CONTACT", payload: contact });
      if (isMobile) {
        setActiveMobilePanel("chat");
      }
    },
    [isMobile, setActiveMobilePanel],
  );

  const handleShowProfile = useCallback(() => {
    dispatch({ type: "SET_SHOW_DETAILS", payload: true });
    if (isMobile) {
      setActiveMobilePanel("profile");
    }
  }, [isMobile, setActiveMobilePanel]);

  const handleBackToContacts = useCallback(() => {
    if (isMobile) {
      setActiveMobilePanel("contacts");
    }
  }, [isMobile, setActiveMobilePanel]);

  const handleBackFromProfile = useCallback(() => {
    dispatch({ type: "SET_SHOW_DETAILS", payload: false });
    if (isMobile) {
      setActiveMobilePanel("chat");
    }
  }, [isMobile, setActiveMobilePanel]);

  const handleReplyToMessage = useCallback((message: Message) => {
    dispatch({ type: "SET_REPLY_MESSAGE", payload: message });
  }, []);

  const handleCancelReply = useCallback(() => {
    dispatch({ type: "SET_REPLY_MESSAGE", payload: null });
  }, []);

  const handleStatusChange = useCallback((status: ContactStatus) => {
    dispatch({ type: "SET_CONTACT_STATUS", payload: status });
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
      navigate("/login");
    } catch (error) {
      const chatError = error as ChatError;
      console.error("Logout error:", chatError);
      toast({
        title: t("logout_error"),
        description: chatError.message || t("please_try_again"),
        variant: "destructive",
      });
    }
  }, [logoutMutation, navigate, t]);

  return (
    <div className="flex h-screen bg-background">
      <ServerSidebar currentUser={currentUser} />

      <div className="flex flex-1 overflow-hidden">
        {/* Contacts List */}
        <div
          className={`w-80 border-r ${
            isMobile && activeMobilePanel !== "contacts" ? "hidden" : ""
          }`}
        >
          <ContactsList
            contacts={contacts}
            activeContact={activeContact}
            onSelectContact={handleSelectContact}
            isLoading={contactsLoading}
            activeStatus={activeContactStatus}
            onStatusChange={handleStatusChange}
          />
        </div>

        {/* Chat Panel */}
        <div
          className={`flex-1 ${
            isMobile && activeMobilePanel !== "chat" ? "hidden" : ""
          }`}
        >
          <ChatPanel
            activeContact={activeContact}
            messages={messages}
            isLoading={messagesLoading}
            isFetchingMore={isFetchingMore}
            hasNextPage={hasNextPage}
            onFetchNextPage={fetchNextPage}
            onSendMessage={handleSendMessage}
            onSendImage={handleSendImage}
            onSendAudio={handleSendAudio}
            onShowProfile={handleShowProfile}
            onBackToContacts={handleBackToContacts}
            replyToMessage={replyToMessage}
            onReplyToMessage={handleReplyToMessage}
            onCancelReply={handleCancelReply}
          />
        </div>

        {/* Contact Details */}
        {(showDetailsPanel ||
          (isMobile && activeMobilePanel === "profile")) && (
          <div className="w-80 border-l">
            <ContactDetails
              contact={activeContactWithTags}
              onBack={handleBackFromProfile}
              isMobile={isMobile}
            />
          </div>
        )}
      </div>

      {/* Settings Modal */}
      <AppSettings
        language={language}
        onLanguageChange={setLanguage}
        theme={theme}
        onThemeChange={setTheme}
        onLogout={handleLogout}
      />
    </div>
  );
};

export default ChatApp;
