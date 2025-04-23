import { useState, useRef } from 'react';
import { Message } from '@shared/schema';
import { formatDistanceToNow } from 'date-fns';

interface MessageBubbleProps {
  message: Message;
  isSent: boolean;
  senderAvatar?: string;
  onReplyToMessage: () => void;
  replyToMessage?: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isSent,
  senderAvatar,
  onReplyToMessage,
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
              ? 'bg-message-sent text-gray-800' 
              : 'bg-message-received text-gray-800'
          } rounded-lg p-3 shadow-sm`}
        >
          {/* Reply preview */}
          {replyToMessage && (
            <div className="mb-2 border-l-4 border-primary pl-2 py-1 text-sm text-gray-500 bg-white/50 rounded">
              <p className="truncate">{replyToMessage.content}</p>
            </div>
          )}
          
          {/* Message content */}
          {message.content && <p className="text-gray-800">{message.content}</p>}
          
          {/* Media content */}
          {message.mediaUrl && message.mediaType === 'image' && (
            <div className="mt-2 rounded-lg overflow-hidden">
              <img src={message.mediaUrl} alt="Shared image" className="w-full h-auto" />
            </div>
          )}
          
          {/* Audio message */}
          {message.mediaUrl && message.mediaType === 'audio' && (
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
              </div>
              
              {/* Transcription display */}
              {message.transcription && (
                <div className="mt-2 bg-white/30 p-2 rounded text-sm text-gray-600 border-l-2 border-primary">
                  <div className="flex items-start">
                    <svg className="w-4 h-4 mr-1 mt-0.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                    <p className="flex-1">{message.transcription}</p>
                  </div>
                </div>
              )}
            </div>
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
