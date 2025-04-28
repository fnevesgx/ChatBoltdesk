import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, formatDistanceToNow, isToday, isYesterday, parseISO } from 'date-fns'
import { ptBR, enUS, es } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Função de log para depuração
export function log(message: string, ...args: any[]) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[ChatApp] ${message}`, ...args);
  }
}

// Função para formatar datas de mensagens com suporte a internacionalização
export function formatMessageDate(dateString: string, language: string = 'pt-BR'): string {
  try {
    if (!dateString) return '';
    
    const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
    
    // Selecionar o locale correto baseado no idioma
    const locale = language === 'pt-BR' ? ptBR : language === 'es-ES' ? es : enUS;
    
    if (isToday(date)) {
      // Se for hoje, mostrar somente a hora (ex: 10:30)
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      // Se for ontem, mostrar "Ontem"
      return language === 'pt-BR' ? 'Ontem' : language === 'es-ES' ? 'Ayer' : 'Yesterday';
    } else if (date.getFullYear() === new Date().getFullYear()) {
      // Se for este ano, mostrar dia e mês (ex: 15/04)
      return format(date, 'dd/MM');
    } else {
      // Se for outro ano, mostrar dia, mês e ano (ex: 15/04/24)
      return format(date, 'dd/MM/yy');
    }
  } catch (error) {
    console.error('Erro ao formatar data:', error);
    return '';
  }
}
