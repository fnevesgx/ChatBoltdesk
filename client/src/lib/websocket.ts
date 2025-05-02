// WebSocket service para comunicação em tempo real

import { log } from "./utils";
import { WebSocketService } from '@/types/chat';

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

class WebSocketServiceImpl implements WebSocketService {
  private ws: WebSocket | null = null;
  private userId: number | null = null;
  private connected = false;
  private reconnectInterval: NodeJS.Timeout | null = null;
  private eventListeners: Map<WebSocketEventType, WebSocketEventHandler[]> = new Map();
  
  // Inicializa a conexão WebSocket
  public init(userId: number | string, token: string): void {
    if (this.ws) {
      this.ws.close();
    }
    
    this.userId = userId as number;
    this.connect(token);
    
    // Configurar reconexão automática
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
    }
    
    this.reconnectInterval = setInterval(() => {
      if (!this.connected && this.userId) {
        log('[ChatApp] Tentando reconectar WebSocket...');
        this.connect(token);
      }
    }, 5000); // Tentar reconectar a cada 5 segundos
  }
  
  // Estabelece conexão WebSocket
  private connect(token: string): void {
    if (!this.userId) {
      return;
    }
    
    try {
      const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL}/ws?userId=${this.userId}&token=${token}`;
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        log('[ChatApp] Conexão WebSocket estabelecida');
        this.connected = true;
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          log(`[ChatApp] Mensagem WebSocket recebida: ${data.type}`, data);
          
          // Processar a mensagem
          this.handleMessage(data);
        } catch (error) {
          log('[ChatApp] Erro ao processar mensagem WebSocket:', error);
        }
      };
      
      this.ws.onclose = () => {
        log('[ChatApp] Conexão WebSocket fechada');
        this.connected = false;
        this.ws = null;
      };
      
      this.ws.onerror = (error) => {
        log('[ChatApp] Erro na conexão WebSocket:', error);
        this.connected = false;
        this.ws = null;
      };
    } catch (error) {
      log('[ChatApp] Erro ao inicializar WebSocket:', error);
      this.connected = false;
      this.ws = null;
    }
  }
  
  // Envia uma mensagem para o servidor
  public send(data: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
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
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      
      this.connected = false;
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
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    
    this.connected = false;
    this.userId = null;
    this.clearEventListeners();
  }

  isConnected(): boolean {
    return this.connected && this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// Singleton para ser usado em toda a aplicação
const webSocketService = new WebSocketServiceImpl();
export default webSocketService;

// Função utilitária para desconectar sem importar diretamente o serviço
// Útil para evitar dependências circulares entre módulos
export function forceDisconnectWebSocket(): void {
  webSocketService.disconnect();
}