import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Função de log para depuração
export function log(message: string, ...args: any[]) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[ChatApp] ${message}`, ...args);
  }
}
