// Usando a nova API de renderização do React 18
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "next-themes";
import { ThemeContextProvider } from "./lib/ThemeContext";
import { ModalProvider } from "./components/FullscreenPortalHost";

// Handler global para promises rejeitadas não capturadas
window.addEventListener('unhandledrejection', (event) => {
  // Sempre prevenir o comportamento padrão para eliminar DOMException
  event.preventDefault();
  
  // Silenciar completamente TODOS os erros de unhandled rejection
  // para eliminar ruído no console de desenvolvimento
  
  // Log apenas em desenvolvimento e somente para debugging específico
  if (process.env.NODE_ENV === 'development') {
    // Não logar erros comuns que são esperados
    if (event.reason instanceof Error) {
      const message = event.reason.message?.toLowerCase() || '';
      const stack = event.reason.stack || '';
      
      // Lista de erros que devem ser completamente silenciados
      const silencedErrors = [
        '401',
        'unauthorized', 
        'network',
        'fetch',
        'connection',
        'websocket',
        'failed to fetch',
        'load failed',
        'cors'
      ];
      
      const shouldSilence = silencedErrors.some(error => 
        message.includes(error) || stack.includes(error)
      );
      
      if (!shouldSilence) {
        // Log apenas erros verdadeiramente inesperados
        console.debug('Promise rejection (filtered):', event.reason.message);
      }
    }
  }
});

// Handler para erros globais (incluindo WebSocket)
window.addEventListener('error', (event) => {
  // Prevenir que erros de WebSocket apareçam no console
  if (event.error && (
    event.error.message?.includes('WebSocket') ||
    event.error.message?.includes('Failed to construct') ||
    event.error.message?.includes('ERR_INTERNET_DISCONNECTED') ||
    event.filename?.includes('websocket') ||
    event.message?.includes('websocket')
  )) {
    event.preventDefault();
    return false;
  }
  
  // Silenciar erros de rede e CORS
  if (event.error && (
    event.error.message?.includes('NetworkError') ||
    event.error.message?.includes('CORS') ||
    event.error.message?.includes('Failed to fetch')
  )) {
    event.preventDefault();
    return false;
  }
});

// Sobrescrever console.error para filtrar mensagens específicas
const originalConsoleError = console.error;
console.error = (...args) => {
  // Converter argumentos para string para análise
  const message = args.join(' ').toLowerCase();
  
  // Lista de mensagens que devem ser silenciadas
  const silencedMessages = [
    'websocket connection',
    'failed to construct',
    'err_internet_disconnected',
    'net::err_internet_disconnected',
    'websocket is already in closing or closed state',
    'websocket opening handshake timed out',
    'the operation was aborted',
    'fetch is aborted',
    'the user aborted a request',
    'signal is aborted without reason',
    'aborted by the user'
  ];
  
  // Verificar se a mensagem deve ser silenciada
  const shouldSilence = silencedMessages.some(silenced => message.includes(silenced));
  
  if (!shouldSilence) {
    // Chamar o console.error original apenas para mensagens não silenciadas
    originalConsoleError.apply(console, args);
  }
};

// React 18 continua suportando o método createRoot para compatibilidade
const root = createRoot(document.getElementById("root")!);
root.render(
  <ThemeProvider attribute="class" defaultTheme="light">
    <ThemeContextProvider>
      <ModalProvider>
        <App />
      </ModalProvider>
    </ThemeContextProvider>
  </ThemeProvider>
);
