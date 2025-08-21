import { useState } from 'react';

interface MediaModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'file' | 'audio';
  fileName?: string;
  content?: string;
}

const MediaModal: React.FC<MediaModalProps> = ({ 
  isOpen, 
  onClose, 
  mediaUrl, 
  mediaType, 
  fileName,
  content 
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen) return null;

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(mediaUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || `media-${Date.now()}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erro ao baixar arquivo:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="relative bg-white rounded-lg max-w-4xl max-h-[90vh] w-full overflow-hidden">
        {/* Header com botões */}
        <div className="flex justify-between items-center p-4 border-b bg-gray-50">
          <h3 className="text-lg font-medium truncate">
            {fileName || content || 'Mídia'}
          </h3>
          <div className="flex space-x-2">
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="px-3 py-1 bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50 flex items-center space-x-2"
            >
              {isDownloading ? (
                <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )}
              <span>{isDownloading ? 'Baixando...' : 'Baixar'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-200 rounded"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Conteúdo da modal */}
        <div className="p-4 overflow-auto max-h-[calc(90vh-80px)]">
          {mediaType === 'image' && (
            <div className="flex justify-center">
              <img 
                src={mediaUrl} 
                alt={fileName || 'Imagem'}
                className="max-w-full h-auto rounded-lg"
                style={{ maxHeight: 'calc(90vh - 160px)' }}
              />
            </div>
          )}

          {mediaType === 'video' && (
            <div className="flex justify-center">
              <video 
                src={mediaUrl} 
                controls 
                className="max-w-full h-auto rounded-lg"
                style={{ maxHeight: 'calc(90vh - 160px)' }}
              >
                Seu navegador não suporta vídeo.
              </video>
            </div>
          )}

          {mediaType === 'file' && (
            <div className="text-center py-8">
              <div className="mb-4">
                <svg className="w-16 h-16 mx-auto text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h4 className="text-lg font-medium mb-2">{fileName || 'Arquivo'}</h4>
              <p className="text-gray-600 mb-4">
                Use o botão "Baixar" acima para fazer download do arquivo
              </p>
              <div className="flex justify-center space-x-4">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50"
                >
                  {isDownloading ? 'Baixando...' : 'Baixar Arquivo'}
                </button>
                <button
                  onClick={() => window.open(mediaUrl, '_blank')}
                  className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Abrir em Nova Aba
                </button>
              </div>
            </div>
          )}

          {mediaType === 'audio' && (
            <div className="text-center py-8">
              <div className="mb-4">
                <svg className="w-16 h-16 mx-auto text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
              </div>
              <h4 className="text-lg font-medium mb-4">Arquivo de Áudio</h4>
              <div className="max-w-md mx-auto">
                <audio 
                  src={mediaUrl} 
                  controls 
                  className="w-full"
                  preload="metadata"
                >
                  Seu navegador não suporta áudio.
                </audio>
              </div>
              <div className="mt-4">
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50"
                >
                  {isDownloading ? 'Baixando...' : 'Baixar Áudio'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediaModal;