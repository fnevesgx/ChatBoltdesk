import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Message } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

interface SendMessageOptions {
  content?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'audio' | 'file';
  replyToId?: number;
}

const useChat = (currentUserId: number, contactId?: number | null) => {
  const queryClient = useQueryClient();
  // Use polling for real-time updates instead of WebSockets
  useEffect(() => {
    if (!currentUserId || !contactId) return;
    
    // Set up polling interval to check for new messages every 3 seconds
    const intervalId = setInterval(() => {
      queryClient.invalidateQueries({ 
        queryKey: ['messages', currentUserId, contactId] 
      });
    }, 3000);
    
    return () => {
      clearInterval(intervalId);
    };
  }, [queryClient, currentUserId, contactId]);

  // Fetch messages between current user and contact
  const { data: messages = [], isLoading, isError } = useQuery({
    queryKey: ['messages', currentUserId, contactId],
    enabled: !!currentUserId && !!contactId,
    queryFn: async () => {
      const res = await fetch(`/api/messages?senderId=${currentUserId}&receiverId=${contactId}`);
      if (!res.ok) throw new Error('Failed to fetch messages');
      return res.json();
    }
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const response = await apiRequest('POST', '/api/messages', messageData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', currentUserId, contactId] });
    }
  });

  // Mark message as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: number) => {
      const response = await apiRequest('PATCH', `/api/messages/${messageId}/read`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', currentUserId, contactId] });
    }
  });
  
  // Transcribe audio message mutation
  const transcribeAudioMutation = useMutation({
    mutationFn: async ({ messageId, audioBlob }: { messageId: number, audioBlob: Blob }) => {
      const formData = new FormData();
      formData.append('audio', audioBlob);
      
      const response = await fetch(`/api/messages/${messageId}/transcribe`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Failed to transcribe audio');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', currentUserId, contactId] });
    }
  });

  // Send message functions
  const sendMessage = async (options: SendMessageOptions) => {
    if (!contactId) return null;
    
    try {
      return await sendMessageMutation.mutateAsync({
        senderId: currentUserId,
        receiverId: contactId,
        content: options.content || '',
        mediaUrl: options.mediaUrl,
        mediaType: options.mediaType,
        replyToId: options.replyToId,
        timestamp: new Date(),
        isRead: false
      });
    } catch (error) {
      console.error('Error sending message:', error);
      return null;
    }
  };

  const sendTextMessage = async (options: { content: string; replyToId?: number }) => {
    return sendMessage({
      content: options.content,
      replyToId: options.replyToId
    });
  };

  const sendImageMessage = async (options: { mediaUrl: string; replyToId?: number }) => {
    return sendMessage({
      mediaUrl: options.mediaUrl,
      mediaType: 'image',
      replyToId: options.replyToId
    });
  };

  const sendAudioMessage = async (options: { mediaUrl: string; replyToId?: number }) => {
    return sendMessage({
      mediaUrl: options.mediaUrl,
      mediaType: 'audio',
      replyToId: options.replyToId
    });
  };

  const markMessageAsRead = (messageId: number) => {
    markAsReadMutation.mutate(messageId);
  };

  const transcribeAudioMessage = (messageId: number, audioBlob: Blob) => {
    transcribeAudioMutation.mutate({ messageId, audioBlob });
  };

  return {
    messages,
    isLoading,
    isError,
    sendMessage: sendTextMessage,
    sendImageMessage,
    sendAudioMessage,
    markMessageAsRead,
    transcribeAudioMessage,
    isTranscribing: transcribeAudioMutation.isPending
  };
};

export default useChat;
