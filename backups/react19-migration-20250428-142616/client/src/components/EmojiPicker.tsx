import { useRef, useEffect } from 'react';

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  onClose: () => void;
}

const EMOJI_LIST = [
  '😀', '😁', '😂', '🤣', '😊', '😍', '🙂', '😉',
  '👍', '👎', '❤️', '👋', '🙌', '🎉', '🔥', '🤔',
  '😎', '🥳', '😇', '🤗', '😋', '😘', '🥰', '😗',
  '👌', '👏', '🤝', '✌️', '🤞', '🙏', '💪', '🤟',
  '💯', '💖', '💕', '💓', '💘', '💝', '💞', '💙',
  '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳'
];

const EmojiPicker: React.FC<EmojiPickerProps> = ({ onEmojiSelect, onClose }) => {
  const pickerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  return (
    <div 
      ref={pickerRef}
      className="absolute bottom-full left-0 mb-2 bg-white shadow-lg rounded-lg p-2 z-10 w-64 h-40 overflow-y-auto border border-gray-200 grid grid-cols-8 gap-1"
    >
      {EMOJI_LIST.map((emoji, index) => (
        <button 
          key={index} 
          className="w-6 h-6 hover:bg-gray-100 rounded focus:outline-none text-lg"
          onClick={() => onEmojiSelect(emoji)}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

export default EmojiPicker;
