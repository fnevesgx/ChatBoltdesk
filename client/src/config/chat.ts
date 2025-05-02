export const CHAT_CONFIG = {
  DEFAULT_STATUS: 'inProgress' as const,
  STATUS_MAP: {
    inProgress: 'A', // Ativos (em atendimento)
    closed: 'F',     // Encerrados
    queue: 'I'       // Fila
  },
  RATE_LIMIT: {
    MAX_MESSAGES: 5,
    TIME_WINDOW: 10 // seconds
  },
  WEBSOCKET: {
    RECONNECT_INTERVAL: 5000,
    MAX_RECONNECT_ATTEMPTS: 5
  },
  UI: {
    CONTACTS_LIST_PAGE_SIZE: 50,
    MESSAGE_MAX_LENGTH: 1000,
    TYPING_DEBOUNCE: 500
  }
} as const;

export type ContactStatus = keyof typeof CHAT_CONFIG.STATUS_MAP; 