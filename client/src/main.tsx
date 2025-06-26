// Usando a nova API de renderização do React 18
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "next-themes";
import { ThemeContextProvider } from "./lib/ThemeContext";
import { ModalProvider } from "./components/FullscreenPortalHost";

// Handler global para promises rejeitadas não capturadas
window.addEventListener('unhandledrejection', (event) => {
  // Sempre prevenir o comportamento padrão para evitar DOMException
  event.preventDefault();
  
  // Log específico baseado no tipo de erro
  if (event.reason instanceof Error) {
    const message = event.reason.message?.toLowerCase() || '';
    const stack = event.reason.stack || '';
    
    // Silenciar completamente erros 401 de verificação de usuário
    if (message.includes('401') && (message.includes('unauthorized') || stack.includes('/api/user'))) {
      // Não logar nada para estes erros
      return;
    }
    
    // Silenciar erros de rede/fetch que são esperados
    if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
      return;
    }
    
    // Log controlado para outros erros
    console.warn('Promise rejeitada capturada:', event.reason.message);
  } else {
    // Para erros não-Error objects
    console.warn('Promise rejeitada (não-Error):', event.reason);
  }
});

// React 19 continua suportando o método createRoot para compatibilidade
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
