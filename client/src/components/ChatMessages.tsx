import { useState, useEffect, useRef } from 'react';
import type { Message } from '../types/message';
import type { Contact } from '../types/contact';
import ContactAvatar from './ContactAvatar';
import { getSourceIconSvg } from '../lib/utils';

interface ChatMessagesProps {
  contact: Contact | null;
  messages: Message[];
  onSendMessage: (message: string) => void;
  onClose: () => void;
}

export function ChatMessages({ contact, messages, onSendMessage, onClose }: ChatMessagesProps) {
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      onSendMessage(newMessage);
      setNewMessage('');
    }
  };

  if (!contact) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500 dark:text-gray-400">Selecione um contato para ver as mensagens</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <ContactAvatar
              avatar={contact.avatar}
              name={contact.fullName || contact.username}
              size="medium"
            />
            <div className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-1">
              <div dangerouslySetInnerHTML={{ __html: getSourceIconSvg(contact.source || '') }} />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold">
              {contact.fullName || contact.username}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {contact.metadata?.attendanceNumber || 'N/A'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
      // ... existing code ...
    </div>
  );
} 