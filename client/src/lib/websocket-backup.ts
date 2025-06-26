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
  userId: number;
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

class WebSocketService {
  private socket: WebSocket | null = null;
  private userId: number | null = null;
  private connectionState: ConnectionState = ConnectionState.DISCONNECTED;
  private reconnectInterval: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private eventListeners: Map<WebSocketEventType, WebSocketEventHandler[]> = new Map();
  private messageQueue: WebSocketMessage[] = [];
  private reconnectAttempts: number = 0;
  private currentReconnectDelay: number = INITIAL_RECONNECT_DELAY;
  private messageHistory: Map<string, WebSocketMessage> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private batchProcessingInterval: NodeJS.Timeout | null = null;
  private pendingMessages: WebSocketMessage[] = [];
  
  // Sistema de logging estruturado
  private log(level: LogLevel, message: string, data?: any): void {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [${level}] [WebSocket] ${message}`;
    
    if (data) {
      log(logMessage, data);
    } else {
      log(logMessage);
    }
  }
  
  // Inicializa a conexão WebSocket
  public init(userId: number, sessionId?: string): void {
    if (this.socket) {
      this.socket.close();
    }
    
    this.userId = userId;
    this.connectionState = ConnectionState.CONNECTING;
    this.connect(sessionId);
    
    // Resetar contadores de reconexão
    this.reconnectAttempts = 0;
    this.currentReconnectDelay = INITIAL_RECONNECT_DELAY;
    
    // Configurar reconexão automática com backoff exponencial
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
    }
    
    this.reconnectInterval = setInterval(() => {
      if (this.connectionState !== ConnectionState.CONNECTED && this.userId) {
        if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          this.log(LogLevel.ERROR, 'Número máximo de tentativas de reconexão atingido');
          this.stopReconnect();
          return;
        }
        
        this.log(LogLevel.INFO, `Tentativa de reconexão ${this.reconnectAttempts + 1}/${MAX_RECONNECT_ATTEMPTS}`);
        this.connectionState = ConnectionState.RECONNECTING;
        this.connect(sessionId);
        
        // Incrementar tentativas e calcular próximo delay
        this.reconnectAttempts++;
        this.currentReconnectDelay = Math.min(
          this.currentReconnectDelay * 2,
          MAX_RECONNECT_DELAY
        );
      }
    }, this.currentReconnectDelay);
    
    // Iniciar limpeza periódica de mensagens antigas
    this.startMessageCleanup();
    
    // Iniciar processamento em lote
    this.startBatchProcessing();
  }
  
  // Para o processo de reconexão
  private stopReconnect(): void {
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    this.reconnectAttempts = 0;
    this.currentReconnectDelay = INITIAL_RECONNECT_DELAY;
  }
  
  // Estabelece conexão WebSocket
  private connect(sessionId?: string): void {
    if (!this.userId) {
      this.log(LogLevel.ERROR, 'Tentativa de conexão sem userId');
      throw new ConnectionError('Tentativa de conexão sem userId');
    }
    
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
        
        // Enviar autenticação
        const authMessage: AuthMessage = {
          type: 'auth',
          userId: this.userId!,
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
            throw new MessageError('Mensagem inválida recebida');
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
      };
      
      this.socket.onerror = (error) => {
        this.log(LogLevel.ERROR, 'Erro na conexão WebSocket:', error);
        this.connectionState = ConnectionState.ERROR;
      };
    } catch (error) {
      this.log(LogLevel.ERROR, 'Erro ao inicializar WebSocket:', error);
      this.connectionState = ConnectionState.ERROR;
      throw new ConnectionError('Falha ao inicializar WebSocket');
    }
  }

  // Inicia o heartbeat
  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      if (this.connectionState === ConnectionState.CONNECTED) {
        this.send({ type: 'ping' });
      }
    }, HEARTBEAT_INTERVAL);
  }

  // Para o heartbeat
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // Processa a fila de mensagens
  private processMessageQueue(): void {
    while (this.messageQueue.length > 0 && this.connectionState === ConnectionState.CONNECTED) {
      const message = this.messageQueue.shift();
      if (message) {
        this.send(message);
      }
    }
  }
  
  // Envia uma mensagem para o servidor
  public send(data: AuthMessage | WebSocketMessage): void {
    if (!this.socket || this.connectionState !== ConnectionState.CONNECTED) {
      this.queueMessage(data as WebSocketMessage);
      return;
    }

    try {
      // Comprimir mensagem se for grande
      const compressedMessage = this.compressMessage(data as WebSocketMessage);
      this.socket.send(JSON.stringify(compressedMessage));
      
      // Adicionar ao histórico se for uma mensagem WebSocket
      if ('type' in data && data.type !== 'auth') {
        this.addToMessageHistory(data as WebSocketMessage);
      }
    } catch (error) {
      this.log(LogLevel.ERROR, 'Erro ao enviar mensagem:', error);
      this.queueMessage(data as WebSocketMessage);
    }
  }
  
  // Processa mensagens recebidas e dispara eventos
  private handleMessage(message: WebSocketMessage): void {
    const { type, ...data } = message;
    
    // Tratamento especial para autenticação bem-sucedida
    if (type === 'auth_success') {
      this.log(LogLevel.INFO, 'Autenticação WebSocket bem-sucedida:', data);
      this.connectionState = ConnectionState.CONNECTED;
      
      // Não propagar este evento para evitar problemas com outros handlers
      return;
    }
    
    // Tratamento especial para erros de autenticação
    if (type === 'auth_error') {
      this.log(LogLevel.ERROR, 'Erro de autenticação WebSocket:', data.message);
      
      // Parar tentativas de reconexão automática em caso de erro de autenticação
      if (this.reconnectInterval) {
        clearInterval(this.reconnectInterval);
        this.reconnectInterval = null;
      }
      
      // Desconectar completamente o WebSocket
      if (this.socket) {
        this.socket.close();
        this.socket = null;
      }
      
      this.connectionState = ConnectionState.ERROR;
      this.userId = null;
      
      throw new AuthenticationError(data.message || 'Erro de autenticação');
    }
    
    // Obter os handlers registrados para este tipo de evento
    const handlers = this.eventListeners.get(type) || [];
    
    // Executar todos os handlers
    handlers.forEach(handler => {
      try {
        handler(data);
      } catch (error) {
        this.log(LogLevel.ERROR, `Erro ao executar handler para evento ${type}:`, error);
      }
    });
  }
  
  // Registrar um handler para um tipo específico de evento
  public on(eventType: WebSocketEventType, handler: WebSocketEventHandler): void {
    const handlers = this.eventListeners.get(eventType) || [];
    handlers.push(handler);
    this.eventListeners.set(eventType, handlers);
  }
  
  // Remover um handler específico
  public off(eventType: WebSocketEventType, handler: WebSocketEventHandler): void {
    const handlers = this.eventListeners.get(eventType) || [];
    const index = handlers.indexOf(handler);
    
    if (index !== -1) {
      handlers.splice(index, 1);
      this.eventListeners.set(eventType, handlers);
    }
  }
  
  // Limpa todos os handlers para um tipo de evento
  public clearEventListeners(eventType?: WebSocketEventType): void {
    if (eventType) {
      this.eventListeners.delete(eventType);
    } else {
      this.eventListeners.clear();
    }
  }
  
  // Adiciona mensagem à fila
  private queueMessage(message: WebSocketMessage): void {
    if (this.messageQueue.length >= MAX_QUEUE_SIZE) {
      this.log(LogLevel.WARN, 'Fila de mensagens cheia, removendo mensagem mais antiga');
      this.messageQueue.shift();
    }
    this.messageQueue.push(message);
  }

  // Processa uma mensagem recebida
  private processMessage(message: WebSocketMessage): void {
    try {
      const handlers = this.eventListeners.get(message.type) || [];
      handlers.forEach(handler => handler(message));
    } catch (error) {
      this.log(LogLevel.ERROR, 'Erro ao processar mensagem:', error);
    }
  }

  // Comprime uma mensagem se necessário
  private compressMessage(message: WebSocketMessage): WebSocketMessage {
    // Se a mensagem for pequena, não comprimir
    const messageStr = JSON.stringify(message);
    if (messageStr.length < 1024) return message; // Menos de 1KB
    
    // Comprimir conteúdo se for uma mensagem de texto
    if (message.type === 'message' && typeof message.content === 'string') {
      return {
        ...message,
        content: this.compressText(message.content)
      };
    }
    
    return message;
  }

  // Comprime texto usando um algoritmo simples
  private compressText(text: string): string {
    // Implementação básica de compressão
    // Em produção, usar uma biblioteca de compressão real
    return text.replace(/\s+/g, ' ').trim();
  }

  // Adiciona mensagem ao histórico
  private addToMessageHistory(message: WebSocketMessage): void {
    const key = `${message.type}-${message.id || Date.now()}`;
    this.messageHistory.set(key, message);
    
    // Verificar limite de histórico
    if (this.messageHistory.size > MAX_MESSAGE_HISTORY) {
      this.cleanupOldMessages();
    }
  }

  // Limpa mensagens antigas do histórico
  private cleanupOldMessages(): void {
    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000); // 24 horas atrás
    
    // Converter para array para evitar problemas de iteração
    const entries = Array.from(this.messageHistory.entries());
    
    for (const [key, message] of entries) {
      if (message.timestamp && new Date(message.timestamp).getTime() < oneDayAgo) {
        this.messageHistory.delete(key);
      }
    }
    
    // Se ainda estiver acima do limite, remover as mais antigas
    if (this.messageHistory.size > MAX_MESSAGE_HISTORY) {
      const messages = entries
        .sort((a, b) => {
          const timeA = new Date(a[1].timestamp || 0).getTime();
          const timeB = new Date(b[1].timestamp || 0).getTime();
          return timeA - timeB;
        });
      
      const toRemove = messages.slice(0, messages.length - MAX_MESSAGE_HISTORY);
      toRemove.forEach(([key]) => this.messageHistory.delete(key));
    }
  }

  // Encerra a conexão WebSocket
  public disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    
    this.stopReconnect();
    this.stopHeartbeat();
    
    // Limpar intervalos
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    if (this.batchProcessingInterval) {
      clearInterval(this.batchProcessingInterval);
      this.batchProcessingInterval = null;
    }
    
    this.connectionState = ConnectionState.DISCONNECTED;
    this.userId = null;
    this.clearEventListeners();
    this.messageQueue = [];
    this.messageHistory.clear();
    this.pendingMessages = [];
  }

  // Inicia o processo de limpeza periódica de mensagens antigas
  private startMessageCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldMessages();
    }, MESSAGE_CLEANUP_INTERVAL);
  }

  // Inicia o processamento em lote de mensagens
  private startBatchProcessing(): void {
    if (this.batchProcessingInterval) {
      clearInterval(this.batchProcessingInterval);
    }
    
    this.batchProcessingInterval = setInterval(() => {
      this.processMessageBatch();
    }, BATCH_PROCESSING_INTERVAL);
  }

  // Processa mensagens em lote
  private processMessageBatch(): void {
    if (this.pendingMessages.length === 0) return;
    
    const batch = this.pendingMessages.splice(0, 10); // Processar até 10 mensagens por vez
    
    batch.forEach(message => {
      try {
        this.processMessage(message);
      } catch (error) {
        this.log(LogLevel.ERROR, 'Erro ao processar mensagem em lote:', error);
      }
    });
  }
}

// Singleton para ser usado em toda a aplicação
export const webSocketService = new WebSocketService();

// Função utilitária para desconectar sem importar diretamente o serviço
export function forceDisconnectWebSocket(): void {
  webSocketService.disconnect();
}