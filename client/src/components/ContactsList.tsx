import { useState, useEffect, useRef } from 'react';
import { User, Tag } from '@shared/schema';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { webSocketService } from '@/lib/websocket';
import { useLanguageContext } from '../lib/LanguageContext';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User as UserIcon, Edit, KeyRound, LogOut, MessageSquare } from 'lucide-react';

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

type ContactStatus = 'inProgress' | 'closed' | 'queue';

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
      webSocketService.disconnect();
      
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
      
      {/* Tabs para filtrar contatos por status */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <Tabs defaultValue="inProgress" className="w-full flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid grid-cols-3 mb-2 mx-2">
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
                    {contact.avatar ? (
                      <img 
                        src={contact.avatar} 
                        alt={contact.fullName || contact.username} 
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold text-lg">
                        {(contact.fullName || contact.username).charAt(0).toUpperCase()}
                      </div>
                    )}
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
                    {contact.avatar ? (
                      <img 
                        src={contact.avatar} 
                        alt={contact.fullName || contact.username} 
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold text-lg">
                        {(contact.fullName || contact.username).charAt(0).toUpperCase()}
                      </div>
                    )}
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
                    </div>
                    <p className="text-sm text-gray-500 truncate">
                      {/* In a real app, you'd show the last message content */}
                      {(contact as any).lastMessage || 'No messages yet'}
                    </p>
                  </div>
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
          
          <TabsContent value="queue" className="flex-1 overflow-auto custom-scrollbar m-0 p-0">
            <div className="p-3">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('recentChats')}</h2>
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
                    {contact.avatar ? (
                      <img 
                        src={contact.avatar} 
                        alt={contact.fullName || contact.username} 
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold text-lg">
                        {(contact.fullName || contact.username).charAt(0).toUpperCase()}
                      </div>
                    )}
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
                    </div>
                    <p className="text-sm text-gray-500 truncate">
                      {/* In a real app, you'd show the last message content */}
                      {(contact as any).lastMessage || 'No messages yet'}
                    </p>
                  </div>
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
        </Tabs>
      </div>
      
      {/* Footer with user info */}
      <div className="p-3 border-t border-gray-200 flex items-center bg-gray-50">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="relative cursor-pointer">
              <div className="transition-transform hover:scale-105">
                {currentUser.avatar ? (
                  <Avatar className="h-10 w-10 border-2 border-transparent hover:border-primary">
                    <AvatarImage src={currentUser.avatar} alt={currentUser.fullName || currentUser.username} />
                    <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                      {(currentUser.fullName || currentUser.username).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <Avatar className="h-10 w-10 border-2 border-transparent hover:border-primary">
                    <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold">
                      {(currentUser.fullName || currentUser.username).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
            </div>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent className="w-64" align="start">
            <div className="p-2 space-y-2">
              {/* User info header */}
              <div className="flex items-center gap-3 p-2">
                <Avatar className="h-14 w-14">
                  <AvatarImage src={currentUser.avatar || ''} alt={currentUser.fullName || 'User'} />
                  <AvatarFallback className="bg-primary-foreground text-primary">
                    {(currentUser.fullName || 'User').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-base font-semibold">{currentUser.fullName}</span>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span>{t('online')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Status options */}
            <DropdownMenuItem className="h-10 px-4 py-2 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span>{t('online')}</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="h-10 px-4 py-2 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span>{t('away')}</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="h-10 px-4 py-2 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-500" />
              <span>{t('offline')}</span>
            </DropdownMenuItem>
            
            <DropdownMenuSeparator />

            {/* Additional menu options */}
            <DropdownMenuItem className="h-10 px-4 py-2">
              <MessageSquare className="mr-2 h-4 w-4" />
              <span>Feedback</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem className="h-10 px-4 py-2">
              <Edit className="mr-2 h-4 w-4" />
              <span>{t('edit') || 'Editar Perfil'}</span>
            </DropdownMenuItem>

            <DropdownMenuItem className="h-10 px-4 py-2">
              <KeyRound className="mr-2 h-4 w-4" />
              <span>{t('changePassword') || 'Alterar senha'}</span>
            </DropdownMenuItem>
            
            <DropdownMenuItem className="h-10 px-4 py-2 text-destructive" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>{t('logout') || 'Desconectar'}</span>
            </DropdownMenuItem>

            {currentUser?.id && (
              <>
                <DropdownMenuSeparator />
                <div className="p-2 text-xs text-muted-foreground">
                  <div>Subdomínio: <span className="font-medium">o{currentUser.id}-266</span></div>
                  <div>Id: <span className="font-medium">{currentUser.id}</span></div>
                </div>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
          
        <div className="ml-3 flex-1 overflow-hidden">
          <h3 className="font-medium text-gray-900 truncate">
            {currentUser.fullName || currentUser.username}
          </h3>
          <p className="text-xs text-gray-500 truncate">{t('online')}</p>
        </div>
        
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="px-2"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M16 17L21 12L16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {language === 'pt-BR' ? 'Tem certeza que deseja sair?' : 
                 language === 'en-US' ? 'Are you sure you want to log out?' : 
                 '¿Estás seguro de que quieres cerrar sesión?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {language === 'pt-BR' ? 'Isso encerrará sua sessão atual.' : 
                 language === 'en-US' ? 'This will end your current session.' : 
                 'Esto terminará tu sesión actual.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={handleLogout}>
                {language === 'pt-BR' ? 'Sair' : 
                 language === 'en-US' ? 'Log out' : 
                 'Cerrar sesión'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default ContactsList;