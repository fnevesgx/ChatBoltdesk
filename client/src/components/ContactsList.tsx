import { useState, useEffect } from 'react';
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
import { 
  FaWhatsapp, 
  FaInstagram, 
  FaTelegram, 
  FaFacebook, 
  FaGlobe, 
  FaTag
} from 'react-icons/fa';
import { useQuery } from '@tanstack/react-query';
import { useLanguageContext } from '../lib/LanguageContext';

interface ContactsListProps {
  contacts: User[];
  activeContact: User | null;
  onSelectContact: (contact: User) => void;
  currentUser: User;
  isLoading: boolean;
}

type ContactStatus = 'inProgress' | 'closed' | 'queue';

const ContactsList: React.FC<ContactsListProps> = ({
  contacts,
  activeContact,
  onSelectContact,
  currentUser,
  isLoading
}) => {
  const { language, t } = useLanguageContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [contactTags, setContactTags] = useState<Record<number, Tag[]>>({});
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ContactStatus>('inProgress');
  
  const handleLogout = () => {
    // Em uma aplicação real, aqui você removeria os tokens de autenticação,
    // limparia o estado da aplicação e redirecionaria para a página de login
    console.log('Logout realizado com sucesso');
    // Por enquanto apenas fechamos o diálogo
    setIsLogoutDialogOpen(false);
  };
  
  // Fetch tags for each contact
  useEffect(() => {
    const fetchContactTags = async () => {
      const tagsData: Record<number, Tag[]> = {};
      
      // Get the IDs of contacts that match those in our contact list
      const contactRelations = await Promise.all(
        contacts.map(async (contact) => {
          try {
            // Find the contact relation between current user and this contact
            const userContacts = await fetch(`/api/users/${currentUser.id}/contacts`);
            if (userContacts.ok) {
              const contactsData = await userContacts.json();
              const relation = contactsData.find((c: any) => c.id === contact.id);
              if (relation) {
                return { 
                  contact, 
                  contactId: relation.id 
                };
              }
            }
            return null;
          } catch (error) {
            console.error(`Error finding relation for contact ${contact.id}:`, error);
            return null;
          }
        })
      );
      
      // Now fetch tags for each contact
      await Promise.all(
        contactRelations
          .filter(relation => relation !== null)
          .map(async (relation) => {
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

  // Filter contacts based on search query and active tab
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = contact.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.username.toLowerCase().includes(searchQuery.toLowerCase());
    
    // In a real app, you would filter by the status of the contact
    // For demo purposes, we'll distribute contacts across tabs
    let matchesTab = false;
    
    switch (activeTab) {
      case 'inProgress':
        // Contacts with odd IDs go to "Em Atendimento"
        matchesTab = contact.id % 3 === 0;
        break;
      case 'closed':
        // Contacts with even IDs go to "Encerrados"
        matchesTab = contact.id % 3 === 1;
        break;
      case 'queue':
        // Remaining contacts go to "Fila"
        matchesTab = contact.id % 3 === 2;
        break;
    }
    
    return matchesSearch && matchesTab;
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
    <>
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
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            />
          </svg>
        </div>
      </div>
      
      {/* Tabs para filtrar contatos por status */}
      <Tabs defaultValue="inProgress" className="w-full">
        <TabsList className="grid grid-cols-3 mb-2 mx-2">
          <TabsTrigger 
            value="inProgress" 
            onClick={() => setActiveTab('inProgress')}
            className="text-xs px-1"
          >
            {t('inProgress')}
          </TabsTrigger>
          <TabsTrigger 
            value="closed" 
            onClick={() => setActiveTab('closed')}
            className="text-xs px-1"
          >
            {t('closed')}
          </TabsTrigger>
          <TabsTrigger 
            value="queue" 
            onClick={() => setActiveTab('queue')}
            className="text-xs px-1"
          >
            {t('queue')}
          </TabsTrigger>
        </TabsList>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar">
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
                  <div className={`absolute bottom-0 right-0 w-3 h-3 ${
                    contact.status === 'Online' || contact.status === 'Available' 
                      ? 'bg-green-500' 
                      : 'bg-gray-300'
                  } rounded-full border-2 border-white`}></div>
                </div>
                <div className="ml-3 flex-1 overflow-hidden">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center">
                      <h3 className="font-medium text-gray-900 truncate">
                        {contact.fullName || contact.username}
                      </h3>
                      <span className="ml-1.5 text-sm">
                        {getSourceIcon(contact.source)}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {/* In a real app, you'd use the timestamp from the last message */}
                      {Math.random() > 0.5 ? '10:35 AM' : 'Yesterday'}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-xs font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                      {'AT-' + String(100000 + contact.id).padStart(6, '0')}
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
                    {(() => {
                      // Simulate different message types based on contact ID
                      const messageType = (() => {
                        switch(contact.id) {
                          case 2: return "text";
                          case 3: return "image";
                          case 4: return "audio";
                          case 5: return "video";
                          case 6: return "vcard";
                          default: return "location";
                        }
                      })();
                      
                      if (messageType === "text") {
                        return (
                          <p className="text-sm text-gray-500 truncate w-48">
                            Hey, do you have time to meet today?
                          </p>
                        );
                      } else if (messageType === "image") {
                        return (
                          <div className="flex items-center text-sm text-gray-500 truncate w-48">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            Imagem recebida
                          </div>
                        );
                      } else if (messageType === "audio") {
                        return (
                          <div className="flex items-center text-sm text-gray-500 truncate w-48">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            </svg>
                            Áudio recebido
                          </div>
                        );
                      } else if (messageType === "video") {
                        return (
                          <div className="flex items-center text-sm text-gray-500 truncate w-48">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Vídeo recebido
                          </div>
                        );
                      } else if (messageType === "vcard") {
                        return (
                          <div className="flex items-center text-sm text-gray-500 truncate w-48">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                            </svg>
                            Cartão de contato recebido
                          </div>
                        );
                      } else { // location
                        return (
                          <div className="flex items-center text-sm text-gray-500 truncate w-48">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Localização recebida
                          </div>
                        );
                      }
                    })()}
                    
                    {/* Unread count would also come from the data */}
                    {contact.id === 2 && (
                      <span className="flex-shrink-0 w-5 h-5 bg-primary rounded-full flex items-center justify-center text-xs text-white font-medium">
                        1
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
        </div>
      </Tabs>
      
      {/* Footer with user info */}
      <div className="p-3 border-t border-gray-200 flex items-center bg-gray-50">
        <div className="relative">
          {currentUser.avatar ? (
            <img 
              src={currentUser.avatar} 
              alt={currentUser.fullName || currentUser.username} 
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold">
              {(currentUser.fullName || currentUser.username).charAt(0).toUpperCase()}
            </div>
          )}
          <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></div>
        </div>
        <div className="ml-3 flex-1 overflow-hidden">
          <h3 className="font-medium text-gray-900 truncate">
            {currentUser.fullName || currentUser.username}
          </h3>
          <p className="text-xs text-gray-500 truncate">{t('online')}</p>
        </div>
        
        <AlertDialog open={isLogoutDialogOpen} onOpenChange={setIsLogoutDialogOpen}>
          <AlertDialogTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="px-2"
              onClick={() => setIsLogoutDialogOpen(true)}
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
    </>
  );
};

export default ContactsList;