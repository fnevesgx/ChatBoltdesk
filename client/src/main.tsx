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

// Removendo sobrescrita do console.error para restaurar funcionamento da página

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
