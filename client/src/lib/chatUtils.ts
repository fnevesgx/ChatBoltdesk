import { Message } from "@shared/schema";

export const formatTime = (date: Date | undefined): string => {
  if (!date) return '';
  
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
};

export const formatMessageDate = (date: Date | undefined): string => {
  if (!date) return 'Today';
  
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  } else {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric'
    }).format(date);
  }
};

export const groupMessagesByDate = (messages: Message[]): {
  date: string;
  messages: Message[];
}[] => {
  const groups: Record<string, Message[]> = {};
  
  messages.forEach(message => {
    const dateKey = message.timestamp 
      ? new Date(message.timestamp).toDateString() 
      : new Date().toDateString();
    
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    
    groups[dateKey].push(message);
  });
  
  return Object.entries(groups).map(([dateStr, messages]) => {
    const date = new Date(dateStr);
    return {
      date: formatMessageDate(date),
      messages
    };
  });
};

export const getLastMessage = (messages: Message[]): Message | null => {
  if (!messages.length) return null;
  
  return messages[messages.length - 1];
};

export const getUnreadCount = (messages: Message[], currentUserId: number): number => {
  return messages.filter(msg => !msg.isRead && msg.senderId !== currentUserId).length;
};
