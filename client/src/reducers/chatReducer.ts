import type { ChatState, ChatAction } from '@/types/chat';
import { CHAT_CONFIG } from '@/config/chat';

export const initialChatState: ChatState = {
  currentUser: {
    id: 0,
    username: '',
    password: '',
    fullName: '',
    avatar: '',
    status: '',
    phone: '',
    email: '',
    company: '',
    location: '',
    source: '',
    enableAudioTranscription: false,
    clientSettings: { language: 'pt-BR', maxAudioLength: 60 },
    metadata: null,
  },
  activeContact: null,
  replyToMessage: null,
  showDetailsPanel: false,
  activeContactStatus: CHAT_CONFIG.DEFAULT_STATUS
};

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SET_CURRENT_USER':
      return {
        ...state,
        currentUser: action.payload
      };
    
    case 'SET_ACTIVE_CONTACT':
      return {
        ...state,
        activeContact: action.payload,
        // Reset reply message when changing contact
        replyToMessage: null
      };
    
    case 'SET_REPLY_MESSAGE':
      return {
        ...state,
        replyToMessage: action.payload
      };
    
    case 'SET_SHOW_DETAILS':
      return {
        ...state,
        showDetailsPanel: action.payload
      };
    
    case 'SET_CONTACT_STATUS':
      return {
        ...state,
        activeContactStatus: action.payload,
        // Reset active contact when changing status
        activeContact: null
      };
    
    default:
      return state;
  }
} 