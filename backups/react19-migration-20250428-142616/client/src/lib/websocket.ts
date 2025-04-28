// WebSocket service para comunicação em tempo real

import { log } from "./utils";

// Tipos de eventos que podem ser recebidos pelo WebSocket
export type WebSocketEventType = 
  | 'auth_success'
  | 'auth_error'
  | 'new_message' 
  | 'message_sent' 
  | 'typing'
  | 'online_status'
  | 'transcription_complete';

// Interface para mensagens recebidas pelo WebSocket
export interface WebSocketMessage {
  type: WebSocketEventType;
  [key: string]: any;
}

// Interface para handlers de eventos
export type WebSocketEventHandler = (data: any) => void;

class WebSocketService {
  private socket: WebSocket | null = null;
  private userId: number | null = null;
  private isConnected = false;
  private reconnectInterval: NodeJS.Timeout | null = null;
  private eventListeners: Map<WebSocketEventType, WebSocketEventHandler[]> = new Map();
  
  // Inicializa a conexão WebSocket
  public init(userId: number, sessionId?: string): void {
    if (this.socket) {
      this.socket.close();
    }
    
    this.userId = userId;
    this.connect(sessionId);
    
    // Configurar reconexão automática
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
    }
    
    this.reconnectInterval = setInterval(() => {
      if (!this.isConnected && this.userId) {
        log('[ChatApp] Tentando reconectar WebSocket...');
        this.connect(sessionId);
      }
    }, 5000); // Tentar reconectar a cada 5 segundos
  }
  
  // Estabelece conexão WebSocket
  private connect(sessionId?: string): void {
    if (!this.userId) {
      return;
    }
    
    // Determinar o protocolo (ws ou wss) baseado no protocolo atual (http ou https)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      this.socket = new WebSocket(wsUrl);
      
      this.socket.onopen = () => {
        log('[ChatApp] Conexão WebSocket estabelecida');
        this.isConnected = true;
        
        // Enviar autenticação com sessionId e authToken para segurança
        // Usamos uma chave fixa para autenticação segura que corresponde com servidor
        this.send({
          type: 'auth',
          userId: this.userId,
          sessionId: sessionId || Date.now().toString(),
          authToken: 'boltdesk-secret-key' // Deve corresponder ao token no servidor
        });
      };
      
      this.socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as WebSocketMessage;
          log(`[ChatApp] Mensagem WebSocket recebida: ${message.type}`, message);
          
          // Processar a mensagem
          this.handleMessage(message);
        } catch (error) {
          log('[ChatApp] Erro ao processar mensagem WebSocket:', error);
        }
      };
      
      this.socket.onclose = () => {
        log('[ChatApp] Conexão WebSocket fechada');
        this.isConnected = false;
      };
      
      this.socket.onerror = (error) => {
        log('[ChatApp] Erro na conexão WebSocket:', error);
        this.isConnected = false;
      };
    } catch (error) {
      log('[ChatApp] Erro ao inicializar WebSocket:', error);
    }
  }
  
  // Envia uma mensagem para o servidor
  public send(data: any): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    } else {
      log('[ChatApp] Não foi possível enviar mensagem: WebSocket não está conectado');
    }
  }
  
  // Processa mensagens recebidas e dispara eventos
  private handleMessage(message: WebSocketMessage): void {
    const { type, ...data } = message;
    
    // Tratamento especial para erros de autenticação
    if (type === 'auth_error') {
      log('[ChatApp] Erro de autenticação WebSocket:', data.message);
      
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
      
      this.isConnected = false;
      this.userId = null;
    }
    
    // Obter os handlers registrados para este tipo de evento
    const handlers = this.eventListeners.get(type as WebSocketEventType) || [];
    
    // Executar todos os handlers
    handlers.forEach(handler => {
      try {
        handler(data);
      } catch (error) {
        log(`[ChatApp] Erro ao executar handler para evento ${type}:`, error);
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
  
  // Encerra a conexão WebSocket
  public disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    
    this.isConnected = false;
    this.userId = null;
    this.clearEventListeners();
  }
}

// Singleton para ser usado em toda a aplicação
export const webSocketService = new WebSocketService();

// Função utilitária para desconectar sem importar diretamente o serviço
// Útil para evitar dependências circulares entre módulos
export function forceDisconnectWebSocket(): void {
  webSocketService.disconnect();
}