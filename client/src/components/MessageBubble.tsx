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
        {/* Container da bolha */}
        <div className={`relative rounded-lg p-2 sm:p-3 ${
          isSent 
            ? 'bg-message-sent message-sent' 
            : 'bg-message-received message-received'
        }`}>
          {/* Conteúdo da mensagem */}
          <div className="break-words">
            {message.content}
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
