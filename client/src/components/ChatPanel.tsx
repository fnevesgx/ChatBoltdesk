import { useState, useRef, useEffect } from 'react';
import { User, Message, Tag } from '@shared/schema';
import { RefreshCw, WifiOff, Loader2, MessageSquare, X, Send, Mic, 
         Image, File, Video, Smile, ImagePlus } from 'lucide-react';
import ApiErrorDisplay from './ApiErrorDisplay';

// Função para formatar números de telefone
const formatPhoneNumber = (phone: string) => {
  if (!phone) return '';
  
  // Remove caracteres não numéricos
  const cleaned = phone.replace(/\D/g, '');
  
  // Verifica se é um número internacional (começando com 55)
  if (cleaned.startsWith('55') && cleaned.length >= 12) {
    const country = cleaned.substring(0, 2);
    const area = cleaned.substring(2, 4);
    const prefix = cleaned.substring(4, 9);
    const suffix = cleaned.substring(9);
    return `+${country} (${area}) ${prefix}-${suffix}`;
  }
  
  // Formatação padrão para outros números
  if (cleaned.length === 11) {
    const area = cleaned.substring(0, 2);
    const prefix = cleaned.substring(2, 7);
    const suffix = cleaned.substring(7);
    return `(${area}) ${prefix}-${suffix}`;
  }
  
  // Se não seguir um padrão conhecido, retorna como está
  return phone;
};

// Estendendo o tipo User para incluir tags
interface UserWithTags extends User {
  tags?: Tag[];
  ticketNumber?: string;
}
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import MessageBubble from '@/components/MessageBubble';
import EmojiPicker from '@/components/EmojiPicker';
import TransferAttendantModal from '@/components/TransferAttendantModal';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatPanelProps {
  activeContact: UserWithTags | null;
  messages: Message[];
  onSendMessage: (content: string) => void;
  onSendImage: (file: File) => void;
  onSendAudio: (audioBlob: Blob) => void;
  onShowProfile: () => void;
  onBackToContacts: () => void;
  replyToMessage: Message | null;
  onReplyToMessage: (message: Message) => void;
  onCancelReply: () => void;
  currentUser: User;
  isLoading: boolean;
  isFetchingMore?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  showDetailsPanel?: boolean;
  apiError?: boolean;
}

const ChatPanel: React.FC<ChatPanelProps> = ({
  activeContact,
  messages,
  onSendMessage,
  onSendImage,
  onSendAudio,
  onShowProfile,
  onBackToContacts,
  replyToMessage,
  onReplyToMessage,
  onCancelReply,
  currentUser,
  isLoading,
  isFetchingMore,
  hasNextPage,
  onLoadMore,
  showDetailsPanel = false,
  apiError = false
}) => {
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  const audioChunksRef = useRef<BlobPart[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  // Referência ao contêiner de mensagens para monitorar o scroll
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  
  // Efeito para rolar até a última mensagem quando a conversa é carregada ou alterada
  useEffect(() => {
    // Se houver mensagens, role até a última
    if (messages && messages.length > 0) {
      scrollToBottom();
    }
  }, [messages, activeContact]); // Adicionamos activeContact para que o scroll ocorra quando mudamos de contato

  // Efeito para rolar até a última mensagem quando o componente é montado
  useEffect(() => {
    scrollToBottom();
  }, []);
  
  // Efeito para detectar quando o usuário rola para o topo e carregar mais mensagens
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    
    const handleScroll = () => {
      // Se o usuário estiver perto do topo e houver mais mensagens para carregar
      if (container.scrollTop < 100 && hasNextPage && !isFetchingMore && onLoadMore) {
        onLoadMore();
      }
    };
    
    container.addEventListener('scroll', handleScroll);
    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [hasNextPage, isFetchingMore, onLoadMore]);

  useEffect(() => {
    if (isRecording) {
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingTime(prevTime => prevTime + 1);
      }, 1000);
    } else {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      setRecordingTime(0);
    }

    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, [isRecording]);

  const scrollToBottom = () => {
    // Usando 'auto' em vez de 'smooth' para um scroll mais rápido e imediato
    // 'smooth' pode causar atrasos perceptíveis em conversas longas
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };

  const handleSendMessage = () => {
    if (messageText.trim()) {
      onSendMessage(messageText.trim());
      setMessageText('');
      
      // Reset emoji picker
      setShowEmojiPicker(false);
      
      // Forçar scroll para baixo imediatamente após enviar uma mensagem
      setTimeout(scrollToBottom, 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessageText(prev => prev + emoji);
    
    // Focus back on textarea
    textareaRef.current?.focus();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if it's an image
    if (file.type.startsWith('image/')) {
      onSendImage(file);
      
      // Forçar scroll para baixo após enviar uma imagem
      setTimeout(scrollToBottom, 100);
    } else {
      toast({
        title: "Unsupported file type",
        description: "Only images are currently supported",
        variant: "destructive",
      });
    }
    
    // Reset the input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      
      audioChunksRef.current = [];
      
      recorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };
      
      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
        onSendAudio(audioBlob);
        
        // Forçar scroll para baixo após enviar um áudio
        setTimeout(scrollToBottom, 100);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      setMediaRecorder(recorder);
      recorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access to record audio messages",
        variant: "destructive",
      });
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handleTransferAttendant = (attendantId: number) => {
    // Aqui você implementaria a lógica real de transferência
    toast({
      title: "Atendimento transferido",
      description: `O atendimento foi transferido com sucesso para o atendente ID: ${attendantId}`,
    });
    setShowTransferModal(false);
  };

  if (!activeContact) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center p-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No conversation selected</h3>
          <p className="mt-1 text-sm text-gray-500">Select a contact to start chatting</p>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="flex flex-col h-full">
        {/* Mantenha o cabeçalho mesmo quando houver erro de API */}
        <header className="py-3 px-4 border-b border-gray-200 flex items-center justify-between bg-white shadow-sm">
          <div className="flex items-center">
            <button 
              onClick={onBackToContacts}
              className="p-2 rounded-full hover:bg-gray-100 focus:outline-none text-gray-500 mr-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center">
              <div className="relative">
                <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-200">
                  <img 
                    src={activeContact.avatar || 'https://via.placeholder.com/40'} 
                    alt={activeContact.fullName || activeContact.username || 'Contact'} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/40';
                    }}
                  />
                </div>
                <span 
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white bg-gray-400`}
                ></span>
              </div>
              <div className="ml-3">
                <h3 className="font-medium text-gray-900">{activeContact.fullName || activeContact.username}</h3>
                <p className="text-xs text-gray-500">
                  {activeContact.phone ? formatPhoneNumber(activeContact.phone) : ''}
                </p>
              </div>
            </div>
          </div>
        </header>
        
        {/* Conteúdo do ApiErrorDisplay para a área principal */}
        <div className="flex-1 flex">
          <ApiErrorDisplay 
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <>
        <div className="py-3 px-4 border-b border-gray-200 flex items-center justify-between bg-white shadow-sm">
          <div className="flex items-center">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div className="ml-3">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3 w-16 mt-1" />
            </div>
          </div>
        </div>
        
        <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
          {[1, 2, 3].map(i => (
            <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : ''} mb-4`}>
              {i % 2 !== 0 && <Skeleton className="w-8 h-8 rounded-full" />}
              <div className={`${i % 2 === 0 ? 'mr-2' : 'ml-2'} max-w-[75%]`}>
                <Skeleton className={`h-20 ${i % 2 === 0 ? 'w-64' : 'w-56'} rounded-lg`} />
                <Skeleton className="h-3 w-16 mt-1" />
              </div>
            </div>
          ))}
        </div>
        
        <div className="bg-white border-t border-gray-200 p-3">
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </>
    );
  }

  return (
    <>
      {/* Chat header */}
      <div className="py-3 px-4 border-b border-gray-200 flex items-center justify-between bg-white shadow-sm">
        <div className="flex items-center">
          <button 
            onClick={onBackToContacts}
            className="md:hidden mr-2 text-gray-500 focus:outline-none"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="relative">
            {activeContact.avatar ? (
              <img 
                src={activeContact.avatar} 
                alt={activeContact.fullName || activeContact.username} 
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold">
                {(activeContact.fullName || activeContact.username).charAt(0).toUpperCase()}
              </div>
            )}
            <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 ${
              activeContact.status === 'Online' || activeContact.status === 'Available' 
                ? 'bg-green-500' 
                : 'bg-gray-300'
            } rounded-full border-2 border-white`}></div>
          </div>
          <div className="ml-3">
            <div className="flex items-center">
              <h2 className="font-semibold text-gray-900">
                {activeContact.fullName || activeContact.username}
              </h2>
              
              {/* Tags display */}
              {(activeContact as UserWithTags).tags && (activeContact as UserWithTags).tags!.length > 0 && (
                <div className="flex ml-2 space-x-1">
                  {(activeContact as UserWithTags).tags!.map((tag: Tag) => (
                    <span 
                      key={tag.id} 
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                      style={{ 
                        backgroundColor: `${tag.color}20`, // 20% opacity
                        color: tag.color,
                        border: `1px solid ${tag.color}40` // 40% opacity
                      }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-green-500">
              {activeContact.status === 'Online' || activeContact.status === 'Available' 
                ? 'Online' 
                : 'Offline'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button 
                className="p-1.5 rounded-full hover:bg-gray-100 focus:outline-none text-gray-500" 
                title="Opções"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowTransferModal(true)}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Transferir atendimento
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast({ title: "Atendimento encerrado", description: "Funcionalidade a ser implementada" })}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Encerrar atendimento
              </DropdownMenuItem>
              {/* Opção de detalhes adicionada no dropdown em vez do botão separado */}
              <DropdownMenuItem onClick={onShowProfile}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Detalhes do contato
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Chat messages */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 p-4 overflow-y-auto custom-scrollbar bg-gray-50"
      >
        {/* Loading indicator for loading more messages */}
        {isFetchingMore && (
          <div className="flex justify-center mb-4">
            <div className="flex items-center space-x-2 p-2 bg-white/80 rounded-full shadow-sm">
              <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></div>
              <span className="text-xs text-gray-600">Carregando mensagens...</span>
            </div>
          </div>
        )}
        
        {/* "Load More" button when there are more messages */}
        {hasNextPage && !isFetchingMore && (
          <div className="flex justify-center mb-4">
            <button 
              onClick={onLoadMore}
              className="px-4 py-1 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors 
                        text-xs font-medium text-gray-600 flex items-center space-x-1 shadow-sm"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span>Carregar mensagens anteriores</span>
            </button>
          </div>
        )}
        
        {/* Ticket number separator */}
        <div className="flex justify-center mb-2">
          <div className="px-4 py-1 rounded-full bg-primary/10 text-xs font-medium text-primary">
            {activeContact.ticketNumber || 'AT-000000'}
          </div>
        </div>
        
        {/* Date separator */}
        <div className="flex justify-center mb-4">
          <div className="px-4 py-1 rounded-full bg-gray-200 text-xs font-medium text-gray-600">
            Today
          </div>
        </div>
        
        {/* Messages */}
        {messages.length > 0 ? (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isSent={message.senderId === currentUser.id}
              senderAvatar={message.senderId === currentUser.id 
                ? currentUser.avatar || undefined
                : activeContact.avatar || undefined}
              onReplyToMessage={() => onReplyToMessage(message)}
              onSendMessage={onSendMessage}
              replyToMessage={messages.find(m => m.id === message.replyToId)}
            />
          ))
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">No messages yet. Say hello!</p>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Reply to message (shown when replying) */}
      {replyToMessage && (
        <div className="border-t border-gray-200 bg-gray-100 p-3 flex items-start space-x-3">
          <div className="flex-1">
            <div className="flex justify-between">
              <p className="text-sm font-medium text-primary">
                Replying to {replyToMessage.senderId === currentUser.id ? 'yourself' : activeContact.fullName || activeContact.username}
              </p>
              <button 
                className="text-gray-400 hover:text-gray-600 focus:outline-none" 
                onClick={onCancelReply}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-sm text-gray-500 truncate">{replyToMessage.content}</p>
          </div>
        </div>
      )}
      
      {/* Chat input area */}
      <div className="bg-white border-t border-gray-200 p-3">
        <div className="flex items-end space-x-2">
          {/* Media & emoji buttons */}
          <div className="flex space-x-1">
            <button 
              className="p-2 rounded-full hover:bg-gray-100 focus:outline-none text-gray-500" 
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              title="Emoji"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            <button 
              className="p-2 rounded-full hover:bg-gray-100 focus:outline-none text-gray-500" 
              onClick={() => fileInputRef.current?.click()}
              title="Attach file"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*"
              />
            </button>
            <button 
              className="p-2 rounded-full hover:bg-gray-100 focus:outline-none text-gray-500" 
              onClick={() => fileInputRef.current?.click()}
              title="Image"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
          
          {/* Text input */}
          <div className="flex-1 relative">
            <Textarea
              ref={textareaRef}
              placeholder="Type a message..."
              className="w-full border border-gray-300 rounded-lg py-2 pl-3 pr-10 focus:outline-none focus:border-primary resize-none"
              rows={1}
              style={{
                maxHeight: '120px',
                minHeight: '40px'
              }}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isRecording}
            />
            
            {/* Emoji picker */}
            {showEmojiPicker && (
              <EmojiPicker onEmojiSelect={handleEmojiSelect} onClose={() => setShowEmojiPicker(false)} />
            )}
          </div>
          
          {/* Send or voice message button */}
          {messageText.trim() ? (
            <Button
              onClick={handleSendMessage}
              className="p-2 rounded-full bg-primary text-white focus:outline-none hover:bg-primary/90"
              title="Send message"
              size="icon"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </Button>
          ) : (
            isRecording ? (
              <div className="flex items-center space-x-2">
                <div className="text-sm font-medium text-red-500 animate-pulse">
                  {formatRecordingTime(recordingTime)}
                </div>
                <Button
                  onClick={handleStopRecording}
                  className="p-2 rounded-full bg-red-500 text-white focus:outline-none hover:bg-red-600"
                  title="Stop recording"
                  size="icon"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                  </svg>
                </Button>
              </div>
            ) : (
              <Button
                onClick={handleStartRecording}
                className="p-2 rounded-full border border-gray-300 text-gray-500 focus:outline-none hover:bg-gray-100"
                title="Record voice message"
                variant="outline"
                size="icon"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </Button>
            )
          )}
        </div>
      </div>
      
      {/* Transfer Attendant Modal */}
      <TransferAttendantModal 
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onTransfer={handleTransferAttendant}
      />
    </>
  );
};

export default ChatPanel;