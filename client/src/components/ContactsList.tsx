import { useState } from 'react';
import { User } from '@shared/schema';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';
import { 
  FaWhatsapp, 
  FaInstagram, 
  FaTelegram, 
  FaFacebook, 
  FaGlobe 
} from 'react-icons/fa';

interface ContactsListProps {
  contacts: User[];
  activeContact: User | null;
  onSelectContact: (contact: User) => void;
  currentUser: User;
  isLoading: boolean;
}

const ContactsList: React.FC<ContactsListProps> = ({
  contacts,
  activeContact,
  onSelectContact,
  currentUser,
  isLoading
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  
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

  const filteredContacts = contacts.filter(contact => 
    contact.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            placeholder="Search contacts..."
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
      
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-3">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Recent Chats</h2>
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
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-sm">
                    {contact.ticketNumber || 'AT-000000'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500 truncate w-48">
                    {/* In a real app, this would be the last message content */}
                    {contact.id === 2 ? 'Hey, do you have time to meet today?' : 'Last message would go here'}
                  </p>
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
            No contacts found
          </div>
        )}
        
        {/* Team group would be here with a different icon */}
        <div className="p-3 mt-2">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Groups</h2>
        </div>
        
        <div 
          className="px-3 py-2 flex items-center cursor-pointer hover:bg-gray-50 transition-all relative"
          onClick={() => {}} // In a real app, this would select the group
        >
          <div className="relative">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold text-lg">
              TP
            </div>
          </div>
          <div className="ml-3 flex-1 overflow-hidden">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <h3 className="font-medium text-gray-900 truncate">Team Project</h3>
                <span className="ml-1.5 text-sm">
                  {getSourceIcon('web')}
                </span>
              </div>
              <span className="text-xs text-gray-500">Sunday</span>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-sm text-gray-500 truncate w-48">David: We need to finish the UI design by Friday</p>
              <span className="flex-shrink-0 w-5 h-5 bg-primary rounded-full flex items-center justify-center text-xs text-white font-medium">5</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center">
          <img 
            src={currentUser.avatar} 
            alt={currentUser.fullName || currentUser.username} 
            className="w-10 h-10 rounded-full object-cover"
          />
          <div className="ml-3">
            <p className="font-medium text-gray-900">{currentUser.fullName || currentUser.username}</p>
            <p className="text-xs text-gray-500">{currentUser.status}</p>
          </div>
          <div className="ml-auto">
            <button className="text-gray-400 hover:text-gray-600 focus:outline-none">
              <svg 
                className="w-5 h-5" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" 
                />
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" 
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ContactsList;
