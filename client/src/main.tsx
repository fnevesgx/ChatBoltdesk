// Usando a nova API de renderização do React 19
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "next-themes";
import { ThemeContextProvider } from "./lib/ThemeContext";

// React 19 continua suportando o método createRoot para compatibilidade
const root = createRoot(document.getElementById("root")!);
root.render(
  <ThemeProvider attribute="class" defaultTheme="light">
    <ThemeContextProvider>
      <App />
    </ThemeContextProvider>
  </ThemeProvider>
);
