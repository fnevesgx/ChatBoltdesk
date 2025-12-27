import React from 'react';
import { useLanguageContext } from '@/lib/LanguageContext';
import { 
  MessageSquare, 
  Star, 
  Bot, 
  Users, 
  MessagesSquare,
  UsersRound
} from 'lucide-react';
import ApiOfflineAlert from './ApiOfflineAlert';

type ContactStatus = 'all' | 'inProgress' | 'closed' | 'queue' | 'bot' | 'group';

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
    group: number;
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
      title: 'Atendimentos',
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
      title: "Bot's",
      items: [
        { 
          id: 'bot', 
          label: t('conversations') + ' Bot', 
          icon: <Bot size={16} />, 
          count: counts.bot,
          onClick: () => onStatusChange('bot'),
          active: activeStatus === 'bot'
        }
      ]
    },
    {
      title: 'Grupo',
      items: [
        { 
          id: 'group', 
          label: t('groupConversations'), 
          icon: <UsersRound size={16} />, 
          count: counts.group,
          onClick: () => onStatusChange('group'),
          active: activeStatus === 'group'
        }
      ]
    }
  ];

  return (
    <div className="bg-gray-50 dark:bg-gray-900 h-full w-full flex flex-col">

      
      {/* API Offline Message */}
      {apiError && <ApiOfflineAlert mini={true} />}
      
      {/* Lista de conversas por categoria */}
      <div className="flex-1 overflow-y-auto">
        {conversationGroups.map((group, i) => (
          <div key={i} className="mb-4">
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                {group.title}
              </span>
            </div>
            <div className="space-y-1">
              {group.items.map((item) => (
                <div key={item.id}>
                  <button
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
                  {item.id === 'closed' && (
                    <p className="px-4 pl-11 text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                      {t('closedLast90Days')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}