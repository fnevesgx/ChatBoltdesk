import { User, Message } from '@shared/schema';
import { CHAT_CONFIG } from '@/config/chat';
import { FetchNextPageOptions } from '@tanstack/react-query';
import { Language } from '@/lib/LanguageContext';
import { Dispatch, SetStateAction } from 'react';

export type ChatError = {
  code: string;
  message: string;
  details?: unknown;
};

export type ContactStatus = keyof typeof CHAT_CONFIG.STATUS_MAP;

export type ChatState = {
  currentUser: User;
  activeContact: User | null;
  replyToMessage: Message | null;
  showDetailsPanel: boolean;
  activeContactStatus: ContactStatus;
};

export type ChatAction = 
  | { type: 'SET_CURRENT_USER'; payload: User }
  | { type: 'SET_ACTIVE_CONTACT'; payload: User | null }
  | { type: 'SET_REPLY_MESSAGE'; payload: Message | null }
  | { type: 'SET_SHOW_DETAILS'; payload: boolean }
  | { type: 'SET_CONTACT_STATUS'; payload: ContactStatus };

export type RateLimiter = {
  count: number;
  lastReset: number;
};

export interface ServerSidebarProps {
  currentUser: User;
}

export interface ChatPanelProps {
  activeContact: User | null;
  messages: Message[];
  isLoading: boolean;
  isFetchingMore: boolean;
  hasNextPage: boolean;
  onFetchNextPage: (options?: FetchNextPageOptions) => Promise<unknown>;
  onSendMessage: (content: string) => Promise<void>;
  onSendImage: (file: File) => Promise<void>;
  onSendAudio: (blob: Blob) => Promise<void>;
  onShowProfile: () => void;
  onBackToContacts: () => void;
  replyToMessage: Message | null;
  onReplyToMessage: (message: Message) => void;
  onCancelReply: () => void;
}

export interface ContactDetailsProps {
  contact: User | null;
  onBack: () => void;
  isMobile: boolean;
}

export interface AppSettingsProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
  theme: string | undefined;
  onThemeChange: Dispatch<SetStateAction<string>>;
  onLogout: () => Promise<void>;
}

export interface ContactsListProps {
  contacts: User[];
  activeContact: User | null;
  onSelectContact: (contact: User) => void;
  isLoading: boolean;
  activeStatus: ContactStatus;
  onStatusChange: (status: ContactStatus) => void;
}

export interface WebSocketService {
  init: (userId: number | string, token: string) => void;
  disconnect: () => void;
  isConnected: () => boolean;
}

export interface ToastProps {
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
} 