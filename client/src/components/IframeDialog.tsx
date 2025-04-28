import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useThemeContext } from '@/lib/ThemeContext';

interface IframeDialogProps {
  title: string;
  url: string;
  isOpen: boolean;
  onClose: () => void;
  width?: string;
  height?: string;
}

export function IframeDialog({ 
  title, 
  url, 
  isOpen, 
  onClose, 
  width = "600px", 
  height = "80vh" 
}: IframeDialogProps) {
  const [isMounted, setIsMounted] = useState(false);
  const { theme } = useThemeContext();
  const { t } = useLanguageContext();

  // Montar e desmontar com segurança
  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
    }
    
    // Função de limpeza para garantir a desmontagem
    return () => {
      setIsMounted(false);
    };
  }, [isOpen]);

  // Se não estiver aberto ou montado, não renderizar nada
  if (!isOpen || !isMounted) {
    return null;
  }

  // Estilo para o fundo escurecido
  const backdropStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  };

  // Estilo para o conteúdo do diálogo
  const dialogStyle: React.CSSProperties = {
    width,
    maxWidth: '95vw',
    height,
    maxHeight: '90vh',
    backgroundColor: theme === 'dark' ? '#1e1e2e' : 'white',
    borderRadius: '0.5rem',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  };

  // Estilo para o cabeçalho do diálogo
  const headerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem',
    borderBottom: `1px solid ${theme === 'dark' ? '#2d2d3a' : '#e5e7eb'}`,
  };

  // Estilo para o título
  const titleStyle: React.CSSProperties = {
    margin: 0,
    fontSize: '1.125rem',
    fontWeight: 600,
    color: theme === 'dark' ? 'white' : '#111827',
  };

  // Estilo para o botão de fechar
  const closeButtonStyle: React.CSSProperties = {
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '0.375rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.5rem',
    color: theme === 'dark' ? '#a1a1aa' : '#6b7280',
  };

  // Estilo para o corpo do diálogo
  const bodyStyle: React.CSSProperties = {
    flexGrow: 1,
    position: 'relative',
  };

  // Estilo para o iframe
  const iframeStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    border: 'none',
  };

  return (
    <div style={backdropStyle} onClick={onClose}>
      <div 
        style={dialogStyle} 
        onClick={(e) => e.stopPropagation()} // Evitar que cliques no diálogo fechem ele
      >
        <div style={headerStyle}>
          <h2 style={titleStyle}>{title}</h2>
          <button
            style={closeButtonStyle}
            onClick={onClose}
            aria-label={t('close') || "Fechar"}
          >
            <X size={20} />
          </button>
        </div>
        <div style={bodyStyle}>
          <iframe 
            key={`iframe-${Date.now()}`} // Forçar recriação do iframe 
            src={url} 
            style={iframeStyle}
            title={title}
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}

export default IframeDialog;