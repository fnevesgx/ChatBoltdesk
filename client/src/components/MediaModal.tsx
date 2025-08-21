import { useState } from 'react';

// Função para fazer parse do vCard e extrair informações
const parseVCard = (vCardContent: string) => {
  const lines = vCardContent.split('\n');
  const contact: any = {};
  
  lines.forEach(line => {
    const [key, ...valueParts] = line.split(':');
    const value = valueParts.join(':');
    
    if (key === 'FN') {
      contact.name = value;
    } else if (key === 'TEL') {
      if (!contact.phones) contact.phones = [];
      contact.phones.push(value);
    } else if (key.startsWith('TEL;')) {
      if (!contact.phones) contact.phones = [];
      const typeMatch = key.match(/type=([^;]+)/i);
      const type = typeMatch ? typeMatch[1] : 'Phone';
      contact.phones.push(`${type}: ${value}`);
    } else if (key === 'EMAIL') {
      contact.email = value;
    } else if (key === 'ORG') {
      contact.organization = value;
    }
  });
  
  return contact;
};

// Componente para exibir informações do vCard
const VCardDisplay = ({ vCardContent }: { vCardContent: string }) => {
  const contact = parseVCard(vCardContent);
  
  return (
    <div className="text-left">
      {contact.name && (
        <div className="mb-2">
          <span className="font-semibold">Nome: </span>
          <span>{contact.name}</span>
        </div>
      )}
      {contact.phones && contact.phones.length > 0 && (
        <div className="mb-2">
          <span className="font-semibold">Telefones: </span>
          <div className="ml-2">
            {contact.phones.map((phone: string, index: number) => (
              <div key={index} className="text-sm">{phone}</div>
            ))}
          </div>
        </div>
      )}
      {contact.email && (
        <div className="mb-2">
          <span className="font-semibold">Email: </span>
          <span>{contact.email}</span>
        </div>
      )}
      {contact.organization && (
        <div className="mb-2">
          <span className="font-semibold">Empresa: </span>
          <span>{contact.organization}</span>
        </div>
      )}
    </div>
  );
};

// Função para fazer download do vCard
const downloadVCard = (vCardContent: string, filename: string) => {
  const blob = new Blob([vCardContent], { type: 'text/vcard' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};

interface MediaModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'file' | 'audio' | 'vcard';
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
      console.log('Iniciando download via MediaModal para:', mediaUrl);
      
      // Estratégia 1: Tentar via proxy
      const proxyUrl = `/api/download?url=${encodeURIComponent(mediaUrl)}&filename=${encodeURIComponent(fileName || 'arquivo')}`;
      
      try {
        const response = await fetch(proxyUrl);
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName || `arquivo-${Date.now()}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          console.log('Download via proxy bem-sucedido');
          return;
        }
      } catch (proxyError) {
        console.log('Erro no proxy, tentando fetch direto:', proxyError);
      }

      // Estratégia 2: Tentar fetch direto
      try {
        const response = await fetch(mediaUrl);
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName || `arquivo-${Date.now()}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
          console.log('Download direto bem-sucedido');
          return;
        }
      } catch (directError) {
        console.log('Erro no fetch direto, abrindo nova aba:', directError);
      }

      // Estratégia 3: Abrir em nova aba como fallback
      window.open(mediaUrl, '_blank');
      console.log('Abrindo arquivo em nova aba');
      
    } catch (error) {
      console.error('Erro geral ao baixar arquivo:', error);
      // Fallback final: abrir em nova aba
      window.open(mediaUrl, '_blank');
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
        {/* Header com botão de fechar */}
        <div className="absolute top-4 right-4 z-10">
          <button
            onClick={onClose}
            className="p-2 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Conteúdo da modal */}
        <div className="p-4 overflow-auto max-h-[90vh]">
          {mediaType === 'image' && (
            <div className="flex justify-center">
              <img 
                src={mediaUrl} 
                alt={fileName || 'Imagem'}
                className="max-w-full h-auto rounded-lg"
                style={{ maxHeight: 'calc(90vh - 100px)' }}
              />
            </div>
          )}

          {mediaType === 'video' && (
            <div className="flex justify-center">
              <video 
                src={mediaUrl} 
                controls 
                className="max-w-full h-auto rounded-lg"
                style={{ maxHeight: 'calc(90vh - 100px)' }}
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
                Clique em um dos botões abaixo para baixar ou visualizar o arquivo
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

          {mediaType === 'vcard' && (
            <div className="text-center py-8">
              <div className="mb-4">
                <svg className="w-16 h-16 mx-auto text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h4 className="text-lg font-medium mb-4">Cartão de Contato</h4>
              <div className="max-w-md mx-auto bg-gray-50 rounded-lg p-4">
                <VCardDisplay vCardContent={content || ''} />
              </div>
              <div className="mt-4">
                <button
                  onClick={() => downloadVCard(content || '', 'contato.vcf')}
                  className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark mr-2"
                >
                  Salvar Contato
                </button>
                <button
                  onClick={() => navigator.clipboard.writeText(content || '')}
                  className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Copiar vCard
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