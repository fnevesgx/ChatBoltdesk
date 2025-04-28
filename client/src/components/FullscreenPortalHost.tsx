import React, { useState, useEffect, ReactNode, Fragment } from 'react';
import { createPortal } from 'react-dom';

// Contexto para comunicação entre o controlador e os diálogos
export const ModalContext = React.createContext<{
  openModal: (id: string, content: ReactNode) => void;
  closeModal: (id: string) => void;
  isModalOpen: (id: string) => boolean;
}>({
  openModal: () => {},
  closeModal: () => {},
  isModalOpen: () => false,
});

// Provedor que gerencia todos os diálogos
export function ModalProvider({ children }: { children: ReactNode }) {
  const [modals, setModals] = useState<Record<string, ReactNode>>({});
  
  // Criar porta de entrada no DOM para diálogos
  useEffect(() => {
    const portalRoot = document.getElementById('modal-root');
    if (!portalRoot) {
      const div = document.createElement('div');
      div.id = 'modal-root';
      div.style.position = 'fixed';
      div.style.zIndex = '9999';
      div.style.top = '0';
      div.style.left = '0';
      div.style.width = '100%';
      div.style.height = '100%';
      div.style.pointerEvents = 'none';
      document.body.appendChild(div);
    }
    
    return () => {
      const existingRoot = document.getElementById('modal-root');
      if (existingRoot) {
        document.body.removeChild(existingRoot);
      }
    };
  }, []);
  
  const openModal = (id: string, content: ReactNode) => {
    setModals(prev => ({
      ...prev,
      [id]: content
    }));
    
    // Desabilitar scroll do body quando há pelo menos um modal aberto
    if (Object.keys(modals).length === 0) {
      document.body.style.overflow = 'hidden';
    }
  };
  
  const closeModal = (id: string) => {
    setModals(prev => {
      const newModals = { ...prev };
      delete newModals[id];
      
      // Reabilitar scroll do body quando não há mais modais
      if (Object.keys(newModals).length === 0) {
        document.body.style.overflow = 'auto';
      }
      
      return newModals;
    });
  };
  
  const isModalOpen = (id: string) => {
    return !!modals[id];
  };
  
  // Renderizar todos os modais ativos dentro do portal
  const renderModals = () => {
    const portalRoot = document.getElementById('modal-root');
    if (!portalRoot) return null;
    
    // Renderizar cada modal no portal
    return createPortal(
      <>
        {Object.entries(modals).map(([id, content]) => (
          <div 
            key={id} 
            style={{ 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              width: '100%', 
              height: '100%',
              pointerEvents: 'auto'
            }}
          >
            {content}
          </div>
        ))}
      </>,
      portalRoot
    );
  };
  
  return (
    <ModalContext.Provider value={{ openModal, closeModal, isModalOpen }}>
      {children}
      {renderModals()}
    </ModalContext.Provider>
  );
}

// Hook para utilizar o contexto
export function useModal() {
  const context = React.useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
}

// Componente para criar diálogos de aplicação específicos
type ModalProps = {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  fullWidth?: boolean;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
};

// Componente de diálogo com gerenciamento de tecla Escape para fechamento
export function SimpleModal({ 
  id, 
  isOpen, 
  onClose, 
  children, 
  fullWidth = false, 
  maxWidth = 'sm' 
}: ModalProps) {
  const { openModal, closeModal } = useModal();
  
  // Configuração de largura máxima
  const maxWidthValues = {
    xs: 'max-w-xs',
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl'
  };
  
  // Lidar com tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);
  
  // Renderizar o conteúdo no portal apenas quando aberto
  useEffect(() => {
    if (isOpen) {
      const modalContent = (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div 
            className={`bg-white rounded-lg shadow-xl overflow-hidden ${fullWidth ? 'w-full' : ''} ${maxWidthValues[maxWidth]}`}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </div>
          
          {/* Camada de fundo para capturar cliques e fechar o modal */}
          <div 
            className="absolute inset-0 z-[-1]"
            onClick={onClose}
            aria-hidden="true"
          />
        </div>
      );
      
      openModal(id, modalContent);
    } else {
      closeModal(id);
    }
    
    // Limpeza ao desmontar
    return () => {
      closeModal(id);
    };
  }, [id, isOpen, onClose, openModal, closeModal, children, fullWidth, maxWidth]);
  
  // Este componente não renderiza nada diretamente - apenas gerencia o portal
  return null;
}

// Adicione elementos auxiliares para construir diálogos de forma mais declarativa
export const ModalHeader = ({ children, className = '' }: { children: ReactNode, className?: string }) => (
  <div className={`px-6 py-4 border-b ${className}`}>
    {children}
  </div>
);

export const ModalBody = ({ children, className = '' }: { children: ReactNode, className?: string }) => (
  <div className={`px-6 py-4 ${className}`}>
    {children}
  </div>
);

export const ModalFooter = ({ children, className = '' }: { children: ReactNode, className?: string }) => (
  <div className={`px-6 py-4 border-t flex justify-end space-x-2 ${className}`}>
    {children}
  </div>
);

export const ModalTitle = ({ children, className = '' }: { children: ReactNode, className?: string }) => (
  <h3 className={`text-lg font-semibold ${className}`}>
    {children}
  </h3>
);

export const ModalCloseButton = ({ onClick, className = '' }: { onClick: () => void, className?: string }) => (
  <button 
    type="button"
    onClick={onClick}
    className={`absolute top-4 right-4 text-gray-400 hover:text-gray-500 ${className}`}
    aria-label="Close"
  >
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      className="h-6 w-6" 
      fill="none" 
      viewBox="0 0 24 24" 
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  </button>
);