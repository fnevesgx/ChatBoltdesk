// WebSocket service para comunicação em tempo real

import { log } from "./utils";

// Constantes
const AUTH_TOKEN = 'boltdesk-secret-key';
const HEARTBEAT_INTERVAL = 30000; // 30 segundos
const MAX_QUEUE_SIZE = 100; // Máximo de mensagens na fila
const MAX_RECONNECT_ATTEMPTS = 10; // Máximo de tentativas de reconexão
const INITIAL_RECONNECT_DELAY = 1000; // 1 segundo
const MAX_RECONNECT_DELAY = 30000; // 30 segundos
const MAX_MESSAGE_HISTORY = 1000; // Máximo de mensagens no histórico
const MESSAGE_CLEANUP_INTERVAL = 3600000; // 1 hora
const BATCH_PROCESSING_INTERVAL = 100; // 100ms para processamento em lote

// Níveis de log
export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR'
}

// Tipos de erros
export class WebSocketError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'WebSocketError';
  }
}

export class ConnectionError extends WebSocketError {
  constructor(message: string) {
    super(message, 'CONNECTION_ERROR');
  }
}

export class AuthenticationError extends WebSocketError {
  constructor(message: string) {
    super(message, 'AUTH_ERROR');
  }
}

export class MessageError extends WebSocketError {
  constructor(message: string) {
    super(message, 'MESSAGE_ERROR');
  }
}

// Tipos de eventos WebSocket
export type WebSocketEventType = 
  | 'message' 
  | 'auth' 
  | 'error' 
  | 'new_message' 
  | 'message_sent' 
  | 'transcription_complete'
  | 'webhook_notification'
  | 'ping'
  | 'pong'
  | 'auth_error'
  | 'auth_success';

// Interface para mensagens recebidas pelo WebSocket
export interface WebSocketMessage {
  type: WebSocketEventType;
  [key: string]: any;
}

// Interface para mensagem de autenticação
export interface AuthMessage {
  type: 'auth';
  userId: string | number; // Can be rubotUserId (UUID) or legacy numeric ID
  sessionId: string;
  authToken: string;
}

// Interface para handlers de eventos
export type WebSocketEventHandler = (data: any) => void;

// Estado da conexão
enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  RECONNECTING = 'RECONNECTING',
  ERROR = 'ERROR'
}

// Validação de mensagens
const validateMessage = (message: any): message is WebSocketMessage => {
  if (!message || typeof message !== 'object') {
    return false;
  }
  
  if (!message.type || typeof message.type !== 'string') {
    return false;
  }
  
  return true;
};

// Classe principal do serviço WebSocket
export class WebSocketService {
  private socket: WebSocket | null = null;
  private userIdentifier: string | null = null;
  private eventHandlers: Map<WebSocketEventType, WebSocketEventHandler[]> = new Map();
  private messageQueue: WebSocketMessage[] = [];
  private messageHistory: WebSocketMessage[] = [];
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private batchProcessingTimeout: NodeJS.Timeout | null = null;
  private pendingMessages: WebSocketMessage[] = [];
  
  // Estado da conexão
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private reconnectAttempts: number = 0;
  private currentReconnectDelay: number = INITIAL_RECONNECT_DELAY;
  private lastPingTime: number = 0;
  private isAuthenticated: boolean = false;

  constructor() {
    this.startCleanupInterval();
  }

  // Método para adicionar handler de eventos
  public on(eventType: WebSocketEventType, handler: WebSocketEventHandler): void {
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, []);
    }
    this.eventHandlers.get(eventType)!.push(handler);
  }

  // Método para remover handler de eventos
  public off(eventType: WebSocketEventType, handler: WebSocketEventHandler): void {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  // Emitir evento para handlers registrados
  private emit(eventType: WebSocketEventType, data: any): void {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          this.log(LogLevel.ERROR, `Erro no handler do evento ${eventType}:`, error);
        }
      });
    }
  }

  // Inicializar conexão WebSocket (supports both numeric ID and rubotUserId)
  public init(userIdentifier: string | number, sessionId?: string): void {
    if (!userIdentifier) {
      throw new ConnectionError('Tentativa de conexão sem identificador de usuário');
    }
    
    // Convert to string for consistent handling and store it
    this.userIdentifier = String(userIdentifier);
    
    // Determinar o protocolo (ws ou wss) baseado no protocolo atual (http ou https)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      this.socket = new WebSocket(wsUrl);
      
      this.socket.onopen = () => {
        this.log(LogLevel.INFO, 'Conexão WebSocket estabelecida');
        this.connectionState = ConnectionState.CONNECTED;
        
        // Resetar contadores de reconexão após conexão bem-sucedida
        this.reconnectAttempts = 0;
        this.currentReconnectDelay = INITIAL_RECONNECT_DELAY;
        
        // Enviar autenticação usando o userIdentifier armazenado
        const authMessage: AuthMessage = {
          type: 'auth',
          userId: this.userIdentifier!, // Safe to assert non-null as we just set it above
          sessionId: sessionId || Date.now().toString(),
          authToken: AUTH_TOKEN
        };
        
        this.send(authMessage);
        this.startHeartbeat();
        this.processMessageQueue(); // Processar mensagens na fila após reconexão
      };
      
      this.socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (!validateMessage(message)) {
            this.log(LogLevel.WARN, 'Mensagem WebSocket inválida recebida:', message);
            return;
          }
          
          this.log(LogLevel.DEBUG, `Mensagem recebida: ${message.type}`, message);
          
          // Processar a mensagem
          this.handleMessage(message);
        } catch (error) {
          if (error instanceof WebSocketError) {
            this.log(LogLevel.ERROR, error.message);
          } else {
            this.log(LogLevel.ERROR, 'Erro ao processar mensagem WebSocket:', error);
          }
        }
      };
      
      this.socket.onclose = () => {
        this.log(LogLevel.INFO, 'Conexão WebSocket fechada');
        this.connectionState = ConnectionState.DISCONNECTED;
        this.stopHeartbeat();
        
        // Tentar reconectar se não foi uma desconexão intencional
        if (this.userIdentifier && this.reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          this.scheduleReconnect();
        }
      };
      
      this.socket.onerror = (error) => {
        this.log(LogLevel.ERROR, 'Erro na conexão WebSocket:', error);
        this.connectionState = ConnectionState.ERROR;
      };
      
      this.connectionState = ConnectionState.CONNECTING;
    } catch (error) {
      this.log(LogLevel.ERROR, 'Erro ao inicializar WebSocket:', error);
      this.connectionState = ConnectionState.ERROR;
      throw new ConnectionError('Falha ao inicializar WebSocket');
    }
  }

  // Processar mensagem recebida
  private handleMessage(message: WebSocketMessage): void {
    // Adicionar ao histórico
    this.addToHistory(message);
    
    // Processar tipos específicos de mensagem
    switch (message.type) {
      case 'auth_success':
        this.isAuthenticated = true;
        this.log(LogLevel.INFO, 'Autenticação WebSocket bem-sucedida');
        this.emit('auth_success', message);
        break;
        
      case 'auth_error':
        this.isAuthenticated = false;
        this.log(LogLevel.ERROR, 'Erro de autenticação WebSocket:', message);
        this.emit('auth_error', message);
        throw new AuthenticationError(message.message || 'Erro de autenticação');
        
      case 'pong':
        // Resposta ao ping - atualizar último tempo de resposta
        this.lastPingTime = Date.now();
        break;
        
      case 'new_message':
      case 'message_sent':
      case 'transcription_complete':
      case 'webhook_notification':
        // Adicionar mensagem à fila para processamento em lote
        this.addToPendingMessages(message);
        break;
        
      default:
        // Emitir evento para handlers externos
        this.emit(message.type, message);
        break;
    }
  }

  // Enviar mensagem via WebSocket
  public send(message: WebSocketMessage): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      // Adicionar à fila se não estiver conectado
      if (this.messageQueue.length < MAX_QUEUE_SIZE) {
        this.messageQueue.push(message);
        this.log(LogLevel.DEBUG, 'Mensagem adicionada à fila:', message);
      } else {
        this.log(LogLevel.WARN, 'Fila de mensagens cheia, descartando mensagem:', message);
      }
      return;
    }

    try {
      this.socket.send(JSON.stringify(message));
      this.log(LogLevel.DEBUG, 'Mensagem enviada:', message);
    } catch (error) {
      this.log(LogLevel.ERROR, 'Erro ao enviar mensagem:', error);
      throw new MessageError('Falha ao enviar mensagem');
    }
  }

  // Processar fila de mensagens
  private processMessageQueue(): void {
    while (this.messageQueue.length > 0 && this.socket && this.socket.readyState === WebSocket.OPEN) {
      const message = this.messageQueue.shift();
      if (message) {
        this.send(message);
      }
    }
  }

  // Desconectar WebSocket
  public disconnect(): void {
    this.userIdentifier = null;
    this.isAuthenticated = false;
    this.connectionState = ConnectionState.DISCONNECTED;
    
    // Limpar timeouts
    this.stopHeartbeat();
    this.clearReconnectTimeout();
    
    // Fechar conexão
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    
    // Limpar filas
    this.messageQueue = [];
    this.pendingMessages = [];
    
    this.log(LogLevel.INFO, 'WebSocket desconectado');
  }

  // Agendar tentativa de reconexão
  private scheduleReconnect(): void {
    this.clearReconnectTimeout();
    
    this.reconnectAttempts++;
    this.connectionState = ConnectionState.RECONNECTING;
    
    this.log(LogLevel.INFO, `Tentativa de reconexão ${this.reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} em ${this.currentReconnectDelay}ms`);
    
    this.reconnectTimeout = setTimeout(() => {
      if (this.userIdentifier) {
        this.init(this.userIdentifier);
      }
      
      // Aumentar delay para próxima tentativa (exponential backoff)
      this.currentReconnectDelay = Math.min(this.currentReconnectDelay * 2, MAX_RECONNECT_DELAY);
    }, this.currentReconnectDelay);
  }

  // Limpar timeout de reconexão
  private clearReconnectTimeout(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  // Iniciar heartbeat
  private startHeartbeat(): void {
    this.stopHeartbeat();
    
    this.heartbeatInterval = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping' });
      }
    }, HEARTBEAT_INTERVAL);
  }

  // Parar heartbeat
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // Adicionar mensagem ao histórico
  private addToHistory(message: WebSocketMessage): void {
    this.messageHistory.push(message);
    
    // Limitar tamanho do histórico
    if (this.messageHistory.length > MAX_MESSAGE_HISTORY) {
      this.messageHistory = this.messageHistory.slice(-MAX_MESSAGE_HISTORY);
    }
  }

  // Iniciar intervalo de limpeza
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldMessages();
    }, MESSAGE_CLEANUP_INTERVAL);
  }

  // Limpeza de mensagens antigas
  private cleanupOldMessages(): void {
    const now = Date.now();
    const oneHourAgo = now - MESSAGE_CLEANUP_INTERVAL;
    
    this.messageHistory = this.messageHistory.filter(message => {
      const messageTime = message.timestamp || 0;
      return messageTime > oneHourAgo;
    });
    
    this.log(LogLevel.DEBUG, `Limpeza concluída. Mensagens no histórico: ${this.messageHistory.length}`);
  }

  // Adicionar mensagem para processamento em lote
  private addToPendingMessages(message: WebSocketMessage): void {
    this.pendingMessages.push(message);
    
    // Processar em lote após um pequeno delay
    if (this.batchProcessingTimeout) {
      clearTimeout(this.batchProcessingTimeout);
    }
    
    this.batchProcessingTimeout = setTimeout(() => {
      this.processPendingMessages();
    }, BATCH_PROCESSING_INTERVAL);
  }

  // Processar mensagens pendentes em lote
  private processPendingMessages(): void {
    if (this.pendingMessages.length === 0) {
      return;
    }
    
    const messages = [...this.pendingMessages];
    this.pendingMessages = [];
    
    try {
      // Emitir eventos para todas as mensagens em lote
      messages.forEach(message => {
        this.emit(message.type, message);
      });
      
      this.log(LogLevel.DEBUG, `Processadas ${messages.length} mensagens em lote`);
    } catch (error) {
      this.log(LogLevel.ERROR, 'Erro ao processar mensagens em lote:', error);
    }
  }

  // Método utilitário para logging
  private log(level: LogLevel, message: string, data?: any): void {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [WebSocket] [${level}] ${message}`;
    
    // Map log levels to appropriate console methods
    const consoleMethods = {
      [LogLevel.DEBUG]: console.debug,
      [LogLevel.INFO]: console.info,
      [LogLevel.WARN]: console.warn,
      [LogLevel.ERROR]: console.error,
    };
    
    const logFn = consoleMethods[level];
    if (data) {
      logFn(logMessage, data);
    } else {
      logFn(logMessage);
    }
  }

  // Getters para estado público
  public get isConnected(): boolean {
    return this.connectionState === ConnectionState.CONNECTED && this.isAuthenticated;
  }

  public get connectionStatus(): ConnectionState {
    return this.connectionState;
  }

  public get currentUserId(): string | null {
    return this.userIdentifier;
  }

  // Limpar listeners ao destruir
  public destroy(): void {
    this.disconnect();
    this.eventHandlers.clear();
    
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    if (this.batchProcessingTimeout) {
      clearTimeout(this.batchProcessingTimeout);
      this.batchProcessingTimeout = null;
    }
  }
}

// Singleton para ser usado em toda a aplicação
export const webSocketService = new WebSocketService();

// Função utilitária para desconectar sem importar diretamente o serviço
export function forceDisconnectWebSocket(): void {
  webSocketService.disconnect();
}