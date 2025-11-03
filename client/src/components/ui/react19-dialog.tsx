import React, { useState, useEffect, useRef, ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

export interface React19DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | React.ReactNode;
  children: ReactNode;
  className?: string;
  closeOnClickOutside?: boolean;
  closeOnEsc?: boolean;
  showCloseButton?: boolean;
  maxWidth?: string;
}

/**
 * Um componente de diálogo otimizado para React 19 que evita os problemas de travamento
 * relacionados a modais. Este componente isola o conteúdo do diálogo em um elemento
 * separado na árvore DOM.
 */
export function React19Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  closeOnClickOutside = true,
  closeOnEsc = true,
  showCloseButton = true,
  maxWidth = '500px',
}: React19DialogProps) {
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  
  // Gerenciar o estado de montagem
  useEffect(() => {
    setMounted(true);
    
    return () => setMounted(false);
  }, []);
  
  // Gerenciar eventos de teclado (Escape)
  useEffect(() => {
    if (!open || !closeOnEsc) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, closeOnEsc, onOpenChange]);
  
  // Gerenciar cliques fora do diálogo
  useEffect(() => {
    if (!open || !closeOnClickOutside) return;
    
    const handleClickOutside = (e: MouseEvent) => {
      // Ignorar cliques oriundos de portais marcados como interativos (Popover, etc)
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-dialog-portal-interactive="true"]')) {
        return;
      }
      
      if (contentRef.current && !contentRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    
    // Adicionar um pequeno atraso para evitar fechamento imediato ao abrir
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);
    
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, closeOnClickOutside, onOpenChange]);
  
  // Bloquear rolagem de fundo quando o diálogo estiver aberto
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);
  
  // Acessibilidade - foco automático na abertura
  useEffect(() => {
    if (open && dialogRef.current) {
      const focusableElements = dialogRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      
      if (focusableElements.length > 0) {
        (focusableElements[0] as HTMLElement).focus();
      }
    }
  }, [open]);
  
  // Não renderizar nada se não estiver montado ou aberto
  if (!mounted || !open) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      ref={dialogRef}
      onClick={closeOnClickOutside ? (e) => {
        if (e.target === e.currentTarget) {
          onOpenChange(false);
        }
      } : undefined}
    >
      <div 
        className={cn(
          "bg-white dark:bg-gray-900 rounded-lg shadow-lg w-full p-6 relative transform transition-all duration-200", 
          className
        )}
        ref={contentRef}
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 rounded-full h-8 w-8 p-0"
            onClick={() => onOpenChange(false)}
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
        
        <div className="space-y-2 pb-3 border-b border-gray-200 dark:border-gray-800">
          <h2 id="dialog-title" className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </h2>
          {description && (
            typeof description === 'string' ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {description}
              </p>
            ) : (
              description
            )
          )}
        </div>
        
        <div className="pt-4">
          {children}
        </div>
      </div>
    </div>
  );
}