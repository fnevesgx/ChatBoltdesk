import React from 'react';
import { useLanguageContext } from '@/lib/LanguageContext';
import { 
  MessageSquare, 
  Star, 
  Bot, 
  Users, 
  Search,
  MessagesSquare,
  Plus,
  AlertCircle
} from 'lucide-react';

type ContactStatus = 'all' | 'inProgress' | 'closed' | 'queue';

interface ConversationSidebarProps {
  onStatusChange: (status: ContactStatus) => void;
  activeStatus: ContactStatus;
  counts: {
    all: number;
    inProgress: number;
    closed: number;
    queue: number;
    unassigned: number;
    starred: number;
    bot: number;
  };
  apiError?: boolean;
}

export function ConversationSidebar({ 
  onStatusChange, 
  activeStatus,
  counts,
  apiError = false
}: ConversationSidebarProps) {
  const { t } = useLanguageContext();
  
  const conversationGroups = [
    {
      title: t('conversations'),
      items: [
        { 
          id: 'all', 
          label: t('allConversations'), 
          icon: <MessageSquare size={16} />, 
          count: counts.all,
          onClick: () => onStatusChange('all'),
          active: activeStatus === 'all'
        },
        { 
          id: 'inProgress', 
          label: t('inProgress'), 
          icon: <MessagesSquare size={16} />, 
          count: counts.inProgress,
          onClick: () => onStatusChange('inProgress'),
          active: activeStatus === 'inProgress'
        },
        { 
          id: 'queue', 
          label: t('queue'), 
          icon: <Users size={16} />, 
          count: counts.queue,
          onClick: () => onStatusChange('queue'),
          active: activeStatus === 'queue'
        },
        { 
          id: 'closed', 
          label: t('closed'), 
          icon: <MessageSquare size={16} />, 
          count: counts.closed,
          onClick: () => onStatusChange('closed'),
          active: activeStatus === 'closed'
        }
      ]
    },
    {
      title: t('special'),
      items: [
        { 
          id: 'unassigned', 
          label: t('unassigned'), 
          icon: <Users size={16} />, 
          count: counts.unassigned,
          onClick: () => onStatusChange('inProgress'),
          active: false
        },
        { 
          id: 'starred', 
          label: t('starred'), 
          icon: <Star size={16} />, 
          count: counts.starred, 
          onClick: () => {},
          active: false
        },
        { 
          id: 'bot', 
          label: t('conversations') + ' Bot', 
          icon: <Bot size={16} />, 
          count: counts.bot,
          onClick: () => {},
          active: false
        }
      ]
    }
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-900 h-full w-full flex flex-col">
      {/* Barra de pesquisa */}
      <div className="p-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-md px-3 py-2 w-full shadow-sm">
          <Search size={16} className="text-gray-400" />
          <input 
            type="text" 
            placeholder={t('search')} 
            className="bg-transparent border-none focus:outline-none text-sm w-full placeholder-gray-400 text-gray-700 dark:text-gray-300"
          />
        </div>
      </div>
      
      {/* API Offline Message */}
      {apiError && (
        <div className="m-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-red-800 dark:text-red-300">{t('apiOffline.title')}</h4>
              <p className="text-xs text-red-700 dark:text-red-400 mt-1">{t('apiOffline.description')}</p>
            </div>
          </div>
        </div>
      )}
      
      {/* Lista de conversas por categoria */}
      <div className="flex-1 overflow-y-auto">
        {conversationGroups.map((group, i) => (
          <div key={i} className="mb-4">
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                {group.title}
              </span>
              {group.title === t('conversations') && (
                <button className="text-gray-500 dark:text-gray-400 hover:text-primary">
                  <Plus size={16} />
                </button>
              )}
            </div>
            <div className="space-y-1">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  onClick={item.onClick}
                  className={`flex items-center justify-between w-full px-4 py-2 text-sm 
                    ${
                      item.active 
                        ? 'bg-primary/10 text-primary font-medium' 
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <span className={item.active ? 'text-primary' : 'text-gray-500 dark:text-gray-400'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </div>
                  <span 
                    className={`rounded-full text-xs px-2 py-0.5 ${
                      item.active 
                        ? 'bg-primary/20 text-primary' 
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}