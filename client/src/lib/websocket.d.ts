export interface WebSocketService {
  init: (userId: number | string, token: string) => void;
  disconnect: () => void;
  isConnected(): boolean;
  sendTypingStatus: (contactId: number | string, isTyping: boolean) => void;
}

declare const webSocketService: WebSocketService;
export default webSocketService; 