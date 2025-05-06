import { useState, useEffect, useRef } from 'react';
import { User as BaseUser, Tag } from '@shared/schema';

// Estendendo a interface User para incluir propriedades adicionais usadas na UI
interface User extends BaseUser {
  lastMessageTime?: string;
  ticketNumber?: string;
  lastMessage?: string;
  unreadCount?: number;
}
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDistanceToNow } from 'date-fns';
import { formatMessageDate, cn } from '@/lib/utils';
import { 
  FaWhatsapp, 
  FaInstagram, 
  FaTelegram, 
  FaFacebook, 
  FaGlobe, 
  FaTag
} from 'react-icons/fa';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { 
  webSocketService,
  WebSocketError,
  ConnectionError,
  AuthenticationError,
  MessageError
} from '@/lib/websocket';
import { useLanguageContext } from '../lib/LanguageContext';
import ContactAvatar from './ContactAvatar';

interface ContactsListProps {
  contacts: User[];
  activeContact: User | null;
  onSelectContact: (contact: User) => void;
  currentUser: User;
  isLoading: boolean;
  onStatusChange?: (status: ContactStatus) => void; // Nova propriedade para mudança de status
  activeTab?: ContactStatus; // Status ativo selecionado externamente
  allContacts?: User[]; // Todos os contatos para contagem
}

type ContactStatus = 'inProgress' | 'closed' | 'queue' | 'all';

const ContactsList: React.FC<ContactsListProps> = ({
  contacts,
  activeContact,
  onSelectContact,
  currentUser,
  isLoading,
  onStatusChange,
  activeTab: externalActiveTab,
  allContacts = []
}) => {
  const { language, t } = useLanguageContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [contactTags, setContactTags] = useState<Record<number, Tag[]>>({});
  const [activeTab, setActiveTab] = useState<ContactStatus>(externalActiveTab || 'inProgress');
  const { logoutMutation } = useAuth();
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  
  // Sincronizar o tab interno quando o externo mudar
  useEffect(() => {
    if (externalActiveTab && externalActiveTab !== activeTab) {
      setActiveTab(externalActiveTab);
    }
  }, [externalActiveTab]);
  
  const handleLogout = async () => {
    try {
      // Limpar dados locais e WebSocket
      try {
        webSocketService.disconnect();
      } catch (error: unknown) {
        if (error instanceof WebSocketError) {
          console.error("Erro ao desconectar WebSocket:", error.message);
        } else {
          console.error("Erro desconhecido ao desconectar WebSocket:", error);
        }
      }
      
      // Chamar a API de logout
      await logoutMutation.mutateAsync();
      
      // Limpar qualquer cache ou dados locais
      localStorage.removeItem('theme');
      localStorage.removeItem('language');
      sessionStorage.clear();
      
      // Redirecionar para a página de login
      toast({
        title: "Logout efetuado com sucesso",
        description: "Você foi desconectado do sistema"
      });
      
      navigate('/auth');
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      toast({
        title: "Erro ao fazer logout",
        description: "Tente novamente em alguns instantes",
        variant: "destructive"
      });
    }
  };
  
  // Buscar as tags para cada contato
  useEffect(() => {
    const fetchContactTags = async () => {
      const tagsData: Record<number, Tag[]> = {};
      
      // Para cada contato, vamos buscar suas tags
      await Promise.all(
          contacts.map(async (contact) => {
            try {
              // Criar uma relação entre o contato atual e o usuário logado
              const relation = currentUser.id !== contact.id ? {
                contact,
                contactId: contact.id
              } : null;
              
              try {
                if (!relation) return;
                
                const { contact, contactId } = relation;
                const response = await fetch(`/api/contacts/${contactId}/tags`);
                
                if (response.ok) {
                  const tags = await response.json();
                  if (tags.length > 0) {
                    tagsData[contact.id] = tags;
                  }
                }
              } catch (error) {
                // Just ignore failures silently
              }
            } catch (error) {
              // Just ignore failures silently
            }
          })
      );
      
      setContactTags(tagsData);
    };
    
    if (contacts.length > 0 && currentUser) {
      fetchContactTags();
    }
  }, [contacts, currentUser]);
  
  // Function to render source icon based on user's source property
  const getSourceIcon = (source?: string | null) => {
    switch (source?.toLowerCase()) {
      case 'whatsapp':
        return <FaWhatsapp className="text-green-500" title="WhatsApp" />;
      case 'instagram':
        return <FaInstagram className="text-pink-500" title="Instagram" />;
      case 'telegram':
        return <FaTelegram className="text-blue-500" title="Telegram" />;
      case 'facebook':
        return <FaFacebook className="text-blue-600" title="Facebook" />;
      case 'web':
      default:
        return <FaGlobe className="text-gray-500" title="Web Chat" />;
    }
  };

  // Definir contagem de contatos por status
  const getStatusCount = (status: ContactStatus) => {
    if (allContacts && allContacts.length > 0) {
      // Em uma aplicação real, contaríamos pelos status nos metadados dos contatos
      switch (status) {
        case 'inProgress':
          return allContacts.filter(c => c.status === 'Available' || c.status === 'Online').length;
        case 'closed':
          return allContacts.filter(c => c.status === 'Offline').length;
        case 'queue':
          return allContacts.filter(c => c.status === 'Pending' || c.status === 'Waiting').length;
        default:
          return 0;
      }
    }
    return contacts.length; // Fallback para cenário de demo
  };
  
  // Contagem de contatos em cada status
  const counters = {
    inProgress: getStatusCount('inProgress'),
    closed: getStatusCount('closed'),
    queue: getStatusCount('queue')
  };
  
  // Manipulador para mudança de tab
  const handleTabChange = (status: ContactStatus) => {
    setActiveTab(status);
    // Notificar o componente pai da mudança (se o callback estiver definido)
    if (onStatusChange) {
      onStatusChange(status);
    }
  };
  
  // Filter contacts based on search query
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = contact.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.username.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesSearch;
  });

  if (isLoading) {
    return (
      <>
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="px-3 py-2 flex items-center">
              <Skeleton className="w-12 h-12 rounded-full" />
              <div className="ml-3 flex-1">
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Input
            type="text"
            placeholder={t('searchContacts')}
            className="pl-10 pr-4 py-2 rounded-lg"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg 
            className="absolute left-3 top-3 text-gray-400" 
            width="16" 
            height="16" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth="2" 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            ></path>
          </svg>
        </div>
      </div>
      
      {/* Tabs para filtrar contatos por status - apenas visíveis em telas pequenas (responsivo) */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <Tabs defaultValue={activeTab} className="w-full flex-1 flex flex-col overflow-hidden">
          <TabsList className="md:hidden grid grid-cols-4 mb-2 mx-2">
            <TabsTrigger 
              value="all" 
              onClick={() => handleTabChange('all')}
              className="text-xs p-1 pb-6 relative"
            >
              <div className="flex flex-col items-center gap-1">
                <span>{t('allConversations')}</span>
                <span className="absolute bottom-1 bg-primary/20 text-primary text-[10px] rounded-full h-4 min-w-[20px] px-1 flex items-center justify-center">
                  {allContacts?.length || 0}
                </span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="inProgress" 
              onClick={() => handleTabChange('inProgress')}
              className="text-xs p-1 pb-6 relative"
            >
              <div className="flex flex-col items-center gap-1">
                <span>{t('inProgress')}</span>
                <span className="absolute bottom-1 bg-primary/20 text-primary text-[10px] rounded-full h-4 min-w-[20px] px-1 flex items-center justify-center">
                  {counters.inProgress}
                </span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="closed" 
              onClick={() => handleTabChange('closed')}
              className="text-xs p-1 pb-6 relative"
            >
              <div className="flex flex-col items-center gap-1">
                <span>{t('closed')}</span>
                <span className="absolute bottom-1 bg-primary/20 text-primary text-[10px] rounded-full h-4 min-w-[20px] px-1 flex items-center justify-center">
                  {counters.closed}
                </span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="queue" 
              onClick={() => handleTabChange('queue')}
              className="text-xs p-1 pb-6 relative"
            >
              <div className="flex flex-col items-center gap-1">
                <span>{t('queue')}</span>
                <span className="absolute bottom-1 bg-primary/20 text-primary text-[10px] rounded-full h-4 min-w-[20px] px-1 flex items-center justify-center">
                  {counters.queue}
                </span>
              </div>
            </TabsTrigger>
          </TabsList>
          
          {/* Título que mostra o status atual (visível apenas em desktop) */}
          <div className="hidden md:block px-3 py-2">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {activeTab === 'all' ? t('allConversations') : 
               activeTab === 'inProgress' ? t('inProgress') : 
               activeTab === 'closed' ? t('closed') : 
               activeTab === 'queue' ? t('queue') : t('conversations')}
               <span className="text-primary ml-2">
                {activeTab === 'all' ? allContacts?.length || 0 : 
                 activeTab === 'inProgress' ? counters.inProgress : 
                 activeTab === 'closed' ? counters.closed : 
                 activeTab === 'queue' ? counters.queue : 0}
               </span>
            </h2>
          </div>
          
          <TabsContent value="all" className="flex-1 overflow-auto custom-scrollbar m-0 p-0">
            <div className="p-3">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('allConversations')}</h2>
            </div>
            
            {/* Contacts list */}
            {filteredContacts.length > 0 ? (
              filteredContacts.map(contact => (
                <div 
                  key={contact.id}
                  className={`px-3 py-2 flex items-center cursor-pointer hover:bg-gray-50 transition-all relative ${
                    activeContact?.id === contact.id ? 'bg-gray-50' : ''
                  }`}
                  onClick={() => onSelectContact(contact)}
                >
                  <div className="relative">
                    <ContactAvatar 
                      avatar={contact.avatar}
                      name={contact.fullName || contact.username}
                      size="medium"
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white"
                      style={{
                        backgroundColor: 
                          contact.status === 'Online' || contact.status === 'Available' 
                            ? '#10b981' // verde
                            : contact.status === 'Pending' || contact.status === 'Waiting' 
                              ? '#f59e0b' // amarelo
                              : '#9ca3af' // cinza
                      }}
                    ></div>
                    {contact.source && (
                      <div className="absolute -bottom-1 -left-1 text-lg">
                        {getSourceIcon(contact.source)}
                      </div>
                    )}
                  </div>
                  <div className="ml-3 flex-1 overflow-hidden">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium text-gray-900 truncate">
                        {contact.fullName || contact.username}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {(contact as any).lastMessageTime 
                          ? formatMessageDate((contact as any).lastMessageTime, language) 
                          : ''}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-xs font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                        {(contact as any).ticketNumber || 'AT-' + String(100000 + contact.id).padStart(6, '0')}
                      </span>
                      
                      {/* Display tags if available */}
                      {contactTags[contact.id]?.length > 0 && (
                        <div className="flex flex-wrap gap-1 ml-2">
                          {contactTags[contact.id].map((tag, index) => (
                            <Badge 
                              key={tag.id}
                              className="text-[10px] py-0 h-4 px-1.5"
                              style={{ backgroundColor: tag.color, color: '#fff' }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-gray-500 truncate flex-1">
                        {(contact as any).lastMessage || 'No messages yet'}
                      </p>
                      
                      {/* Notification badge for unread messages */}
                      {(contact as any).unreadCount > 0 && (
                        <span className="bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center ml-2">
                          {(contact as any).unreadCount > 9 ? '9+' : (contact as any).unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                  {activeContact?.id === contact.id && (
                    <div className="absolute top-0 right-0 bottom-0 w-1 bg-primary rounded-l"></div>
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-6 text-center text-gray-500">
                {language === 'pt-BR' ? 'Nenhum contato encontrado' : 
                language === 'en-US' ? 'No contacts found' : 
                'No se encontraron contactos'}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="inProgress" className="flex-1 overflow-auto custom-scrollbar m-0 p-0">
            <div className="p-3">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('recentChats')}</h2>
            </div>
            
            {/* Contacts list */}
            {filteredContacts.length > 0 ? (
              filteredContacts.map(contact => (
                <div 
                  key={contact.id}
                  className={`px-3 py-2 flex items-center cursor-pointer hover:bg-gray-50 transition-all relative ${
                    activeContact?.id === contact.id ? 'bg-gray-50' : ''
                  }`}
                  onClick={() => onSelectContact(contact)}
                >
                  <div className="relative">
                    <ContactAvatar 
                      avatar={contact.avatar}
                      name={contact.fullName || contact.username}
                      size="medium"
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white"
                      style={{
                        backgroundColor: 
                          contact.status === 'Online' || contact.status === 'Available' 
                            ? '#10b981' // verde
                            : contact.status === 'Pending' || contact.status === 'Waiting' 
                              ? '#f59e0b' // amarelo
                              : '#9ca3af' // cinza
                      }}
                    ></div>
                    {contact.source && (
                      <div className="absolute -bottom-1 -left-1 text-lg">
                        {getSourceIcon(contact.source)}
                      </div>
                    )}
                  </div>
                  <div className="ml-3 flex-1 overflow-hidden">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium text-gray-900 truncate">
                        {contact.fullName || contact.username}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {contact.lastMessageTime 
                          ? formatMessageDate(contact.lastMessageTime, language) 
                          : ''}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-xs font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                        {contact.ticketNumber || 'AT-' + String(100000 + contact.id).padStart(6, '0')}
                      </span>
                      
                      {/* Display tags if available */}
                      {contactTags[contact.id]?.length > 0 && (
                        <div className="flex flex-wrap gap-1 ml-2">
                          {contactTags[contact.id].map((tag, index) => (
                            <Badge 
                              key={tag.id}
                              className="text-[10px] py-0 h-4 px-1.5"
                              style={{ backgroundColor: tag.color, color: '#fff' }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-gray-500 truncate flex-1">
                        {/* In a real app, you'd show the last message content */}
                        {(contact as any).lastMessage || 'No messages yet'}
                      </p>
                      
                      {/* Notification badge for unread messages */}
                      {(contact as any).unreadCount > 0 && (
                        <span className="bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center ml-2">
                          {(contact as any).unreadCount > 9 ? '9+' : (contact as any).unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                  {activeContact?.id === contact.id && (
                    <div className="absolute top-0 right-0 bottom-0 w-1 bg-primary rounded-l"></div>
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-6 text-center text-gray-500">
                {language === 'pt-BR' ? 'Nenhum contato encontrado' : 
                language === 'en-US' ? 'No contacts found' : 
                'No se encontraron contactos'}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="closed" className="flex-1 overflow-auto custom-scrollbar m-0 p-0">
            <div className="p-3">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('recentChats')}</h2>
            </div>
            
            {/* Same contacts list structure for closed */}
            {filteredContacts.length > 0 ? (
              filteredContacts.map(contact => (
                <div 
                  key={contact.id}
                  className={`px-3 py-2 flex items-center cursor-pointer hover:bg-gray-50 transition-all relative ${
                    activeContact?.id === contact.id ? 'bg-gray-50' : ''
                  }`}
                  onClick={() => onSelectContact(contact)}
                >
                  <div className="relative">
                    <ContactAvatar 
                      avatar={contact.avatar}
                      name={contact.fullName || contact.username}
                      size="medium"
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white"
                      style={{
                        backgroundColor: '#9ca3af' // always gray for closed
                      }}
                    ></div>
                    {contact.source && (
                      <div className="absolute -bottom-1 -left-1 text-lg">
                        {getSourceIcon(contact.source)}
                      </div>
                    )}
                  </div>
                  <div className="ml-3 flex-1 overflow-hidden">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium text-gray-900 truncate">
                        {contact.fullName || contact.username}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {/* Closed date would be shown here */}
                        {contact.lastMessageTime 
                          ? formatMessageDate(contact.lastMessageTime, language) 
                          : ''}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-xs font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                        {contact.ticketNumber || 'AT-' + String(100000 + contact.id).padStart(6, '0')}
                      </span>
                      
                      {/* Display tags if available */}
                      {contactTags[contact.id]?.length > 0 && (
                        <div className="flex flex-wrap gap-1 ml-2">
                          {contactTags[contact.id].map((tag, index) => (
                            <Badge 
                              key={tag.id}
                              className="text-[10px] py-0 h-4 px-1.5"
                              style={{ backgroundColor: tag.color, color: '#fff' }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-gray-500 truncate flex-1">
                        {/* Closed reason would be shown here */}
                        {(contact as any).lastMessage || 'No messages'}
                      </p>
                    </div>
                  </div>
                  {activeContact?.id === contact.id && (
                    <div className="absolute top-0 right-0 bottom-0 w-1 bg-primary rounded-l"></div>
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-6 text-center text-gray-500">
                {language === 'pt-BR' ? 'Nenhum contato fechado' : 
                language === 'en-US' ? 'No closed contacts' : 
                'No hay contactos cerrados'}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="queue" className="flex-1 overflow-auto custom-scrollbar m-0 p-0">
            <div className="p-3">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('queue')}</h2>
            </div>
            
            {/* Same contacts list structure for queue */}
            {filteredContacts.length > 0 ? (
              filteredContacts.map(contact => (
                <div 
                  key={contact.id}
                  className={`px-3 py-2 flex items-center cursor-pointer hover:bg-gray-50 transition-all relative ${
                    activeContact?.id === contact.id ? 'bg-gray-50' : ''
                  }`}
                  onClick={() => onSelectContact(contact)}
                >
                  <div className="relative">
                    <ContactAvatar 
                      avatar={contact.avatar}
                      name={contact.fullName || contact.username}
                      size="medium"
                    />
                    <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white bg-yellow-500"></div>
                    {contact.source && (
                      <div className="absolute -bottom-1 -left-1 text-lg">
                        {getSourceIcon(contact.source)}
                      </div>
                    )}
                  </div>
                  <div className="ml-3 flex-1 overflow-hidden">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium text-gray-900 truncate">
                        {contact.fullName || contact.username}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {/* Queue entry time would be shown here */}
                        {contact.lastMessageTime 
                          ? formatMessageDate(contact.lastMessageTime, language) 
                          : ''}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-xs font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                        {contact.ticketNumber || 'AT-' + String(100000 + contact.id).padStart(6, '0')}
                      </span>
                      
                      {/* Queue status/position would be shown here */}
                      <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded-sm">
                        #{Math.floor(Math.random() * 10) + 1}
                      </span>
                      
                      {/* Display tags if available */}
                      {contactTags[contact.id]?.length > 0 && (
                        <div className="flex flex-wrap gap-1 ml-2">
                          {contactTags[contact.id].map((tag, index) => (
                            <Badge 
                              key={tag.id}
                              className="text-[10px] py-0 h-4 px-1.5"
                              style={{ backgroundColor: tag.color, color: '#fff' }}
                            >
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-yellow-600 truncate flex-1">
                        {/* Wait time or message would be shown here */}
                        Waiting for agent...
                      </p>
                    </div>
                  </div>
                  {activeContact?.id === contact.id && (
                    <div className="absolute top-0 right-0 bottom-0 w-1 bg-primary rounded-l"></div>
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-6 text-center text-gray-500">
                {language === 'pt-BR' ? 'Nenhum contato na fila' : 
                language === 'en-US' ? 'No contacts in queue' : 
                'No hay contactos en cola'}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ContactsList;