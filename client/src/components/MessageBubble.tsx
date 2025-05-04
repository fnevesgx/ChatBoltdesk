import { useState, useRef } from 'react';
import { Message } from '@shared/schema';
import { formatDistanceToNow } from 'date-fns';
import { convertMarkdownToHtml } from '../utils/markdownConverter';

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
  onReplyToMessage: () => void;
  onSendMessage?: (content: string) => void;
  replyToMessage?: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isSent,
  senderAvatar,
  onReplyToMessage,
  onSendMessage,
  replyToMessage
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
  const isInteractiveMessage = (content: string): boolean => {
    if (!content) return false;
    
    try {
      const parsedContent = JSON.parse(content);
      // Verificar se tem a estrutura esperada de uma mensagem interativa
      return (
        parsedContent && 
        typeof parsedContent === 'object' && 
        'sections' in parsedContent && 
        Array.isArray(parsedContent.sections) &&
        parsedContent.sections.some(section => 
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
  
  // Função para enviar a seleção do usuário
  const handleOptionSelected = (option: string) => {
    // Registrar no console a opção selecionada
    console.log(`Opção selecionada: ${option}`);
    
    // Enviar a mensagem usando a função fornecida pelas props
    if (onSendMessage) {
      onSendMessage(option);
    }
  };

  return (
    <div className={`flex mb-4 ${isSent ? 'justify-end' : ''}`}>
      {!isSent && senderAvatar && (
        <img 
          src={senderAvatar} 
          alt="Contact avatar" 
          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
        />
      )}
      <div className={`${isSent ? 'mr-2' : 'ml-2'} max-w-[75%]`}>
        {/* Message bubble */}
        <div 
          className={`${
            isSent 
              ? 'bg-message-sent text-gray-800 message-sent' 
              : 'bg-message-received text-gray-800 message-received'
          } rounded-lg p-3 transition-colors`}
        >
          {/* Reply preview */}
          {replyToMessage && (
            <div className="mb-2 border-l-4 border-primary pl-2 py-1 text-sm text-gray-500 bg-white/50 rounded">
              <p 
                className="truncate" 
                dangerouslySetInnerHTML={{ __html: convertMarkdownToHtml(replyToMessage.content || '') }}
              />
            </div>
          )}
          
          {/* Message content */}
          {message.content && (
            <>
              <div className="flex items-center mb-1">
                <div className={`text-xs font-medium ${isSent ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>
                  {isSent ? 'Atendente' : 'Cliente'}
                </div>
              </div>
              
              {/* Tratamento especial para mensagens interativas com JSON */}
              {isInteractiveMessage(message.content) ? (
                <div className="interactive-message-container">
                  {(() => {
                    try {
                      const interactiveContent = JSON.parse(message.content) as InteractiveMessage;
                      return (
                        <>
                          {interactiveContent.description && (
                            <p className="text-gray-700 mb-2">{interactiveContent.description}</p>
                          )}
                          
                          <div className="interactive-options-container">
                            {interactiveContent.sections.map((section: {title: string, rows: Array<{rowId: string, title: string, description?: string}>}, sectionIndex) => (
                              <div key={sectionIndex} className="mb-2">
                                {section.title && (
                                  <div className="text-sm font-medium text-gray-600 mb-1">{section.title}</div>
                                )}
                                
                                <div className="flex flex-col space-y-2">
                                  {section.rows.map((row, rowIndex) => (
                                    <button
                                      key={row.rowId || `option-${rowIndex}`}
                                      className="bg-white dark:bg-gray-700 rounded-lg p-3 border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 text-left transition-colors shadow-sm"
                                      onClick={() => handleOptionSelected(row.title)}
                                    >
                                      <div className="font-medium text-gray-800 dark:text-gray-200">{row.title}</div>
                                      {row.description && (
                                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{row.description}</div>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      );
                    } catch (error) {
                      // Fallback para o conteúdo normal se o parsing falhar
                      return (
                        <p 
                          className="text-gray-800 markdown-content" 
                          dangerouslySetInnerHTML={{ __html: convertMarkdownToHtml(message.content || '') }}
                        />
                      );
                    }
                  })()}
                </div>
              ) : (
                <p 
                  className="text-gray-800 markdown-content" 
                  dangerouslySetInnerHTML={{ __html: convertMarkdownToHtml(message.content || '') }}
                />
              )}
            </>
          )}
          
          {/* Image content with preview and download options */}
          {message.mediaUrl && message.mediaType === 'image' && (
            <>
              <div className="flex items-center mb-1">
                <div className={`text-xs font-medium ${isSent ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>
                  {isSent ? 'Atendente' : 'Cliente'}
                </div>
              </div>
              <div className="mt-2 rounded-lg overflow-hidden relative group">
                <img src={message.mediaUrl} alt="Shared image" className="w-full h-auto" />
                
                {/* Action buttons overlay */}
                <div className="absolute bottom-2 right-2 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {/* View full image button */}
                  <a 
                    href={message.mediaUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="bg-gray-800/70 hover:bg-gray-800 text-white p-2 rounded-full transition-colors"
                    title="Ver em tamanho completo"
                    aria-label="Ver imagem em tamanho completo"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </a>
                  
                  {/* Download button */}
                  <a 
                    href={message.mediaUrl} 
                    download
                    className="bg-gray-800/70 hover:bg-gray-800 text-white p-2 rounded-full transition-colors"
                    title="Baixar imagem"
                    aria-label="Baixar imagem"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                </div>
              </div>
            </>
          )}
          
          {/* File content */}
          {message.mediaUrl && message.mediaType === 'file' && (
            <>
              <div className="flex items-center mb-1">
                <div className={`text-xs font-medium ${isSent ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>
                  {isSent ? 'Atendente' : 'Cliente'}
                </div>
              </div>
              <div className="mt-2 bg-gray-100 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center">
                  {/* File icon */}
                  <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  
                  {/* File info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {message.mediaUrl.split('/').pop() || 'Arquivo'}
                    </p>
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex space-x-1">
                  {/* Preview button */}
                  <a 
                    href={message.mediaUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 p-2 rounded-full transition-colors"
                    title="Visualizar arquivo"
                    aria-label="Visualizar arquivo"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </a>
                  
                  {/* Download button */}
                  <a 
                    href={message.mediaUrl} 
                    download
                    className="bg-primary text-white p-2 rounded-full transition-colors hover:bg-primary/90"
                    title="Baixar arquivo"
                    aria-label="Baixar arquivo"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                </div>
              </div>
            </>
          )}
          
          {/* Audio message */}
          {message.mediaUrl && message.mediaType === 'audio' && (
            <>
              <div className="flex items-center mb-1">
                <div className={`text-xs font-medium ${isSent ? 'text-emerald-700 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>
                  {isSent ? 'Atendente' : 'Cliente'}
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center">
                  <button 
                    onClick={handlePlayAudio}
                    className={`w-8 h-8 ${isPlaying ? 'bg-gray-500' : 'bg-primary'} rounded-full flex items-center justify-center text-white focus:outline-none`}
                  >
                    {isPlaying ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    )}
                  </button>
                  <div className="mx-3 flex-1">
                    <div className="h-1 bg-gray-300 rounded-full overflow-hidden">
                      <div className="bg-primary h-full" style={{ width: `${audioProgress}%` }}></div>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-xs text-gray-500">{currentTime}</span>
                      <span className="text-xs text-gray-500">{duration}</span>
                    </div>
                  </div>
                  <audio 
                    ref={audioRef}
                    src={message.mediaUrl}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={handleAudioEnded}
                    className="hidden"
                  />
                  
                  {/* Audio action buttons */}
                  <div className="flex space-x-1">
                    {/* Download button */}
                    <a 
                      href={message.mediaUrl} 
                      download
                      className="text-gray-500 hover:text-primary p-1.5 rounded-full transition-colors"
                      title="Baixar áudio"
                      aria-label="Baixar áudio"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </a>
                  </div>
                </div>
                
                {/* Transcription display */}
                {message.transcription && (
                  <div className="mt-2 bg-white/30 p-2 rounded text-sm text-gray-600 border-l-2 border-primary">
                    <div className="flex items-start">
                      <svg className="w-4 h-4 mr-1 mt-0.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                      </svg>
                      <p 
                        className="flex-1" 
                        dangerouslySetInnerHTML={{ __html: convertMarkdownToHtml(message.transcription || '') }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        
        {/* Message actions and info */}
        <div className={`flex ${isSent ? 'justify-end' : ''} items-center mt-1 group`}>
          {/* Reply button - visible on hover/always visible in mobile */}
          <button 
            onClick={onReplyToMessage}
            className="text-gray-400 hover:text-primary mr-2 p-1 -m-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity focus:outline-none focus:text-primary rounded-full active:bg-gray-100"
            title="Responder"
            aria-label="Responder a mensagem"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
          
          {/* Timestamp */}
          <span className="text-xs text-gray-500">
            {message.timestamp 
              ? formatDistanceToNow(new Date(message.timestamp), { addSuffix: true }) 
              : '10:00 AM'
            }
          </span>
          
          {/* Read status */}
          {isSent && (
            <svg 
              className={`w-4 h-4 ml-1 ${message.isRead ? 'text-primary' : 'text-gray-400'}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M5 13l4 4L19 7" 
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
