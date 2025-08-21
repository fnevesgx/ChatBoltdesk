import { useState, useRef } from 'react';
import { Message } from '@shared/schema';
import { formatDistanceToNow } from 'date-fns';
import { convertMarkdownToHtml } from '../utils/markdownConverter';
import ContactAvatar from './ContactAvatar';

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
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
                  <div className="image-message">
                    <img 
                      src={message.mediaUrl || message.content || ''} 
                      alt="Imagem"
                      className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => window.open(message.mediaUrl || message.content || '', '_blank')}
                    />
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
                  <div className="video-message">
                    <video 
                      src={message.mediaUrl || message.content || ''} 
                      controls 
                      className="max-w-full h-auto rounded-lg"
                      style={{ maxHeight: '300px' }}
                    >
                      Seu navegador não suporta vídeo.
                    </video>
                  </div>
                )}
                
                {message.mediaType === 'file' && (
                  <div className="file-message flex items-center space-x-3 bg-gray-50 dark:bg-gray-800 rounded-lg p-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                       onClick={() => window.open(message.mediaUrl || message.content || '', '_blank')}>
                    <div className="flex-shrink-0">
                      <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {message.content || 'Arquivo'}
                      </p>
                      <p className="text-xs text-gray-500">
                        Clique para abrir
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </div>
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
            {formatDistanceToNow(new Date(message.timestamp || new Date()), { addSuffix: true })}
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
    </div>
  );
};

export default MessageBubble;
