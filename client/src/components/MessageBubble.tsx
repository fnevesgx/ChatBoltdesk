import { useState, useRef } from 'react';
import { Message } from '@shared/schema';
import { formatDistanceToNow, format, differenceInHours, isToday } from 'date-fns';
import { ptBR, es, enUS } from 'date-fns/locale';
import { convertMarkdownToHtml } from '../utils/markdownConverter';
import ContactAvatar from './ContactAvatar';
import MediaModal from './MediaModal';
import { useLanguageContext } from '../lib/LanguageContext';

// Interface para mensagens interativas com botões
interface InteractiveMessage {
  phone: string;
  isGroup: boolean;
  description: string;
  buttonText: string;
  sections: {
    title: string;
    rows: {
      rowId: string;
      title: string;
      description?: string;
    }[];
  }[];
}

// Função para fazer parse do vCard com parsing manual robusto
const parseVCard = (vCardContent: string) => {
  console.log('vCard original:', vCardContent);
  
  const contact: any = {};
  
  // Normalizar o conteúdo removendo espaços desnecessários
  const normalizedContent = vCardContent.replace(/\s+/g, ' ').trim();
  
  // Extrair FN (Full Name) - buscar especificamente por "FN:A&A Marmoraria"
  const fnMatch = normalizedContent.match(/FN:([^T]+?)(?=\s*TEL|$)/);
  if (fnMatch) {
    contact.name = fnMatch[1].trim();
  }
  
  // Extrair TEL (Telefone) - buscar por "TEL;type=Celular:+55 11 95672-2515"
  const telMatch = normalizedContent.match(/TEL[^:]*:([+0-9\s-]+)(?=\s*END|$)/);
  if (telMatch) {
    contact.phones = [];
    const phone = telMatch[1].trim();
    
    // Buscar o tipo do telefone
    const typeMatch = normalizedContent.match(/TEL;[^:]*type=([^;:]+)/i);
    if (typeMatch) {
      contact.phones.push(`${typeMatch[1]}: ${phone}`);
    } else {
      contact.phones.push(phone);
    }
  }
  
  // Extrair EMAIL
  const emailMatch = normalizedContent.match(/EMAIL[^:]*:([^\s]+)/);
  if (emailMatch) {
    contact.email = emailMatch[1].trim();
  }
  
  // Extrair ORG (Organização)
  const orgMatch = normalizedContent.match(/ORG:([^\s]+)/);
  if (orgMatch) {
    contact.organization = orgMatch[1].trim();
  }
  
  console.log('Contato parseado:', contact);
  return contact;
};

// Componente para exibir informações do vCard inline
const VCardDisplay = ({ vCardContent }: { vCardContent: string }) => {
  const contact = parseVCard(vCardContent);
  
  return (
    <div className="text-sm space-y-1">
      {contact.name && (
        <div className="flex">
          <span className="font-medium text-green-700 dark:text-green-300 min-w-[60px]">Nome:</span>
          <span className="text-green-800 dark:text-green-200">{contact.name}</span>
        </div>
      )}
      {contact.phones && contact.phones.length > 0 && (
        <div className="flex">
          <span className="font-medium text-green-700 dark:text-green-300 min-w-[60px]">Tel:</span>
          <div className="space-y-1">
            {contact.phones.map((phone: string, index: number) => (
              <div key={index} className="text-green-800 dark:text-green-200">{phone}</div>
            ))}
          </div>
        </div>
      )}
      {contact.email && (
        <div className="flex">
          <span className="font-medium text-green-700 dark:text-green-300 min-w-[60px]">Email:</span>
          <span className="text-green-800 dark:text-green-200">{contact.email}</span>
        </div>
      )}
      {contact.organization && (
        <div className="flex">
          <span className="font-medium text-green-700 dark:text-green-300 min-w-[60px]">Empresa:</span>
          <span className="text-green-800 dark:text-green-200">{contact.organization}</span>
        </div>
      )}
    </div>
  );
};

interface MessageBubbleProps {
  message: Message;
  isSent: boolean;
  senderAvatar?: string;
  onReplyToMessage: (message: Message) => void;
  onSendMessage?: (content: string) => void;
  replyToMessage?: Message;
  contactName?: string;  // Nome do contato (cliente)
  agentName?: string;    // Nome do atendente
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isSent,
  senderAvatar,
  onReplyToMessage,
  onSendMessage,
  replyToMessage,
  contactName = 'Cliente',
  agentName = 'Atendente'
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState('0:00');
  const [duration, setDuration] = useState('0:30');
  const [showMediaModal, setShowMediaModal] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { language } = useLanguageContext();

  const getDateLocale = () => {
    switch (language) {
      case 'pt-BR':
        return ptBR;
      case 'es-ES':
        return es;
      case 'en-US':
      default:
        return enUS;
    }
  };

  const formatMessageTime = (timestamp: Date | string | null) => {
    if (!timestamp) return '';
    
    const messageDate = new Date(timestamp);
    const now = new Date();
    const hoursDiff = differenceInHours(now, messageDate);
    const locale = getDateLocale();
    
    if (isToday(messageDate)) {
      if (hoursDiff < 2) {
        return format(messageDate, 'HH:mm', { locale });
      } else {
        return formatDistanceToNow(messageDate, { addSuffix: true, locale });
      }
    } else {
      const dateTimeStr = format(messageDate, 'dd/MM/yyyy HH:mm', { locale });
      const relativeStr = formatDistanceToNow(messageDate, { addSuffix: true, locale });
      return `${dateTimeStr} (${relativeStr})`;
    }
  };

  const handlePlayAudio = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    
    const audio = audioRef.current;
    const progress = (audio.currentTime / audio.duration) * 100;
    setAudioProgress(progress);
    
    // Format current time
    const minutes = Math.floor(audio.currentTime / 60);
    const seconds = Math.floor(audio.currentTime % 60);
    setCurrentTime(`${minutes}:${seconds.toString().padStart(2, '0')}`);
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    
    const audio = audioRef.current;
    const minutes = Math.floor(audio.duration / 60);
    const seconds = Math.floor(audio.duration % 60);
    setDuration(`${minutes}:${seconds.toString().padStart(2, '0')}`);
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setAudioProgress(0);
  };

  const handleDownload = async (url: string, fileName?: string) => {
    try {
      console.log('Iniciando download:', { url, fileName });
      
      // Primeiro tenta via proxy do servidor para evitar problemas de CORS
      const proxyUrl = `/api/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(fileName || 'download')}`;
      
      const a = document.createElement('a');
      a.href = proxyUrl;
      a.download = fileName || `media-${Date.now()}`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      console.log('Download iniciado via proxy');
      
    } catch (error) {
      console.error('Erro ao baixar via proxy, tentando método direto:', error);
      
      try {
        // Fallback: download direto
        const response = await fetch(url, {
          mode: 'cors',
          headers: {
            'Accept': '*/*',
          }
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileName || `media-${Date.now()}`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);
        
        console.log('Download realizado com sucesso via fetch direto');
        
      } catch (fetchError) {
        console.log('Fetch direto falhou, abrindo em nova aba:', fetchError);
        
        // Último recurso: abrir em nova aba
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    }
  };

  const openMediaModal = () => {
    setShowMediaModal(true);
  };

  const getFileName = () => {
    if (message.metadata) {
      try {
        const metadata = JSON.parse(message.metadata);
        return metadata.file_name || message.content;
      } catch {
        return message.content;
      }
    }
    return message.content;
  };

  const getDownloadFileName = (url: string, mediaType: 'image' | 'audio' | 'video' | 'document'): string => {
    const extensionMap: Record<string, string> = {
      image: '.jpg',
      audio: '.mp3',
      video: '.mp4',
      document: ''
    };
    
    if (message.metadata) {
      try {
        const metadata = JSON.parse(message.metadata);
        if (metadata.file_name) {
          return metadata.file_name;
        }
      } catch {}
    }
    
    try {
      const urlPath = new URL(url).pathname;
      const urlFileName = urlPath.split('/').pop();
      if (urlFileName && urlFileName.includes('.')) {
        return urlFileName;
      }
    } catch {}
    
    const timestamp = Date.now();
    const prefix = mediaType === 'image' ? 'imagem' : 
                   mediaType === 'audio' ? 'audio' : 
                   mediaType === 'video' ? 'video' : 'arquivo';
    
    return `${prefix}_${timestamp}${extensionMap[mediaType]}`;
  };
  
  // Função para verificar se uma mensagem contém JSON com botões interativos
  const isInteractiveMessage = (content: string | null): boolean => {
    if (!content) return false;
    
    try {
      const parsedContent = JSON.parse(content);
      // Verificar se tem a estrutura esperada de uma mensagem interativa
      return (
        parsedContent && 
        typeof parsedContent === 'object' && 
        'sections' in parsedContent && 
        Array.isArray(parsedContent.sections) &&
        parsedContent.sections.some((section: any) => 
          section && 
          typeof section === 'object' && 
          'rows' in section && 
          Array.isArray(section.rows)
        )
      );
    } catch (error) {
      return false;
    }
  };
  
  // Função para renderizar mensagens interativas como listas não-clicáveis
  const renderInteractiveMessage = (content: string | null) => {
    if (!content) return null;
    try {
      const parsedContent = JSON.parse(content) as InteractiveMessage;
      
      return (
        <div className="interactive-message-container">
          {parsedContent.description && (
            <div className="description mb-2 font-medium">
              {parsedContent.description}
            </div>
          )}
          
          {parsedContent.sections.map((section, sectionIndex) => (
            <div key={sectionIndex} className="interactive-section mb-3">
              {section.title && (
                <div className="section-title text-sm font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  {section.title}
                </div>
              )}
              
              <div className="section-rows border-l-4 border-primary/30 pl-2">
                {section.rows.map((row, rowIndex) => (
                  <div 
                    key={`${row.rowId || rowIndex}`}
                    className="row py-1.5 px-2 my-1 bg-gray-50 dark:bg-gray-800 rounded"
                  >
                    <div className="row-title font-medium">
                      {row.title}
                    </div>
                    {row.description && (
                      <div className="row-description text-sm text-gray-600 dark:text-gray-400">
                        {row.description}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    } catch (error) {
      console.error('Erro ao renderizar mensagem interativa:', error);
      return <div className="error text-red-500">Erro ao renderizar mensagem interativa</div>;
    }
  };
  
  // Função para enviar a seleção do usuário
  const handleOptionSelected = (option: string) => {
    // Registrar no console a opção selecionada
    console.log(`Opção selecionada: ${option}`);
    
    // Enviar a mensagem usando a função fornecida pelas props
    if (onSendMessage) {
      onSendMessage(option);
    }
  };

  // Verificar tipo de mensagem (cliente ou atendente) usando o metadata
  const isClientMessage = (): boolean => {
    if (!message.metadata) return false;
    
    try {
      const metadata = JSON.parse(message.metadata);
      return metadata.tipo_mensagem === 'pergunta';
    } catch (error) {
      return false;
    }
  };
  
  // Determinar a classe de estilo da bolha de mensagem baseado no tipo da mensagem
  const getMessageBubbleClass = (): string => {
    // Se a mensagem for do cliente (pergunta), usar o estilo de cliente
    if (isClientMessage()) {
      return 'bg-client-message message-client';
    }
    
    // Se não, verificar se é uma mensagem enviada pelo atual usuário
    return isSent 
      ? 'bg-message-sent message-sent' 
      : 'bg-message-received message-received';
  };

  return (
    <div className={`flex ${isSent ? 'justify-end' : 'justify-start'} mb-4 group`}>
      {/* Avatar - apenas para mensagens recebidas */}
      {!isSent && (
        <div className="flex-shrink-0 mr-2">
          <ContactAvatar 
            avatar={senderAvatar}
            name="Contact"
            size="small"
          />
        </div>
      )}

      {/* Container da mensagem */}
      <div className={`flex flex-col ${isSent ? 'items-end' : 'items-start'} max-w-[85%] sm:max-w-[75%]`}>
        {/* Identificador do cliente - aparece ACIMA da mensagem quando for cliente */}
        {isClientMessage() && (
          <div className="text-xs font-medium mb-1 px-1">
            <span className="text-blue-600 dark:text-blue-400">{contactName}</span>
          </div>
        )}
        
        {/* Container da bolha */}
        <div className={`relative rounded-lg p-2 sm:p-3 ${getMessageBubbleClass()}`}>
          {/* Conteúdo da mensagem */}
          <div className="break-words">
            {message.content && isInteractiveMessage(message.content) ? (
              // Renderiza mensagem interativa como lista não clicável
              <div className="interactive-message">
                {renderInteractiveMessage(message.content)}
              </div>
            ) : message.mediaType ? (
              // Renderiza conteúdo de mídia baseado no tipo
              <div className="media-content">
                {message.mediaType === 'image' && (
                  <div className="image-message relative group">
                    <img 
                      src={message.mediaUrl || message.content || ''} 
                      alt="Imagem"
                      className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={openMediaModal}
                    />
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = message.mediaUrl || message.content || '';
                          handleDownload(url, getDownloadFileName(url, 'image'));
                        }}
                        className="p-1 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70"
                        title="Baixar imagem"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
                
                {message.mediaType === 'audio' && (
                  <div className="audio-message flex items-center space-x-3 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    <button
                      onClick={handlePlayAudio}
                      className="p-2 rounded-full bg-primary text-white hover:bg-primary-dark transition-colors"
                    >
                      {isPlaying ? (
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                      )}
                    </button>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span>🔊 Áudio</span>
                        <span>{currentTime} / {duration}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                        <div 
                          className="bg-primary h-1 rounded-full transition-all duration-300"
                          style={{ width: `${audioProgress}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={openMediaModal}
                        className="p-1 text-gray-500 hover:text-gray-700"
                        title="Expandir áudio"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                      </button>
                      <button
                        onClick={() => {
                          const url = message.mediaUrl || message.content || '';
                          handleDownload(url, getDownloadFileName(url, 'audio'));
                        }}
                        className="p-1 text-gray-500 hover:text-gray-700"
                        title="Baixar áudio"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                    </div>
                    <audio
                      ref={audioRef}
                      src={message.mediaUrl || message.content || ''}
                      onTimeUpdate={handleTimeUpdate}
                      onLoadedMetadata={handleLoadedMetadata}
                      onEnded={handleAudioEnded}
                      preload="metadata"
                    />
                  </div>
                )}
                
                {message.mediaType === 'video' && (
                  <div className="video-message relative group">
                    <video 
                      src={message.mediaUrl || message.content || ''} 
                      controls 
                      className="max-w-full h-auto rounded-lg cursor-pointer"
                      style={{ maxHeight: '300px' }}
                      onClick={openMediaModal}
                    >
                      Seu navegador não suporta vídeo.
                    </video>
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = message.mediaUrl || message.content || '';
                          handleDownload(url, getDownloadFileName(url, 'video'));
                        }}
                        className="p-1 bg-black bg-opacity-50 text-white rounded-full hover:bg-opacity-70"
                        title="Baixar vídeo"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
                
                {message.mediaType === 'file' && (
                  <div className="file-message flex items-center space-x-3 bg-gray-50 dark:bg-gray-800 rounded-lg p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                       onClick={openMediaModal}>
                    <div className="flex-shrink-0">
                      <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {getFileName() || 'Arquivo'}
                      </p>
                      <p className="text-xs text-gray-500">
                        Clique para visualizar
                      </p>
                    </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = message.mediaUrl || message.content || '';
                          handleDownload(url, getDownloadFileName(url, 'document'));
                        }}
                        className="p-1 text-gray-500 hover:text-gray-700"
                        title="Baixar arquivo"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(message.mediaUrl || message.content || '', '_blank');
                        }}
                        className="p-1 text-gray-500 hover:text-gray-700"
                        title="Abrir em nova aba"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
                
                {message.mediaType === 'vcard' && (
                  <div className="vcard-message bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-700">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="text-sm font-medium text-green-800 dark:text-green-200">
                        Cartão de Contato
                      </span>
                    </div>
                    <VCardDisplay vCardContent={message.content || ''} />
                  </div>
                )}
              </div>
            ) : (
              // Renderiza mensagem normal com suporte a markdown
              <div 
                className="markdown-content"
                dangerouslySetInnerHTML={{ __html: convertMarkdownToHtml(message.content || '') }} 
              />
            )}
          </div>

          {/* Timestamp */}
          <div className={`text-xs text-gray-500 mt-1 ${isSent ? 'text-right' : 'text-left'}`}>
            {formatMessageTime(message.timestamp)}
          </div>
          {/* Botão de resposta - aparece no hover */}
          <button
            onClick={() => onReplyToMessage(message)}
            className="absolute -right-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity
                     p-1 rounded-full hover:bg-gray-100 focus:outline-none"
            title="Reply"
          >
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
        </div>

        {/* Identificador do atendente - aparece ABAIXO da mensagem quando for atendente */}
        {!isClientMessage() && (
          <div className="text-xs font-medium mt-1 px-1">
            <span className="text-green-600 dark:text-green-400">{agentName}</span>
          </div>
        )}

        {/* Mensagem respondida */}
        {replyToMessage && replyToMessage.content && (
          <div className={`mt-1 text-xs text-gray-500 ${isSent ? 'text-right' : 'text-left'}`}>
            Replying to: {replyToMessage.content.substring(0, 30)}...
          </div>
        )}
      </div>

      {/* Media Modal */}
      {message.mediaType && (
        <MediaModal
          isOpen={showMediaModal}
          onClose={() => setShowMediaModal(false)}
          mediaUrl={message.mediaUrl || message.content || ''}
          mediaType={message.mediaType as 'image' | 'video' | 'file' | 'audio' | 'vcard'}
          fileName={getFileName() || undefined}
          content={message.content || undefined}
        />
      )}
    </div>
  );
};

export default MessageBubble;
