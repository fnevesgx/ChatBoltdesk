import React, { useState, useEffect } from 'react';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { 
  User as UserIcon, 
  Settings as SettingsIcon, 
  MessageSquare, 
  Bell, 
  Volume2, 
  Shield, 
  Smartphone, 
  Users, 
  Headphones,
  X,
  ChevronLeft
} from 'lucide-react';
import { User } from '@shared/schema';

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export function SettingsDialog({ open, onOpenChange, user }: SettingsDialogProps) {
  const { t } = useLanguageContext();
  const [activeTab, setActiveTab] = useState('general');
  
  // Prevenir rolagem no body quando o modal está aberto
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background w-full h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => onOpenChange(false)}
            aria-label={t('back') || "Voltar"}
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            {t('settings') || "Configurações"}
          </h1>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => onOpenChange(false)}
          aria-label={t('close') || "Fechar"}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
      
      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <Tabs 
          orientation="vertical" 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="flex flex-1 overflow-hidden"
        >
          {/* Sidebar de navegação */}
          <div className="w-[240px] border-r border-gray-200 p-4 overflow-y-auto">
            <TabsList className="flex flex-col h-auto gap-1 bg-transparent">
              <TabsTrigger 
                value="general" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <SettingsIcon className="h-4 w-4" />
                {t('general') || "Geral"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="profile" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <UserIcon className="h-4 w-4" />
                {t('profile') || "Perfil"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="notifications" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <Bell className="h-4 w-4" />
                {t('notifications') || "Notificações"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="sound" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <Volume2 className="h-4 w-4" />
                {t('sound') || "Som"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="privacy" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <Shield className="h-4 w-4" />
                {t('privacy') || "Privacidade"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="devices" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <Smartphone className="h-4 w-4" />
                {t('devices') || "Dispositivos"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="contacts" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <Users className="h-4 w-4" />
                {t('contacts') || "Contatos"}
              </TabsTrigger>
              
              <TabsTrigger 
                value="support" 
                className="w-full justify-start gap-2 px-3 py-2 data-[state=active]:bg-gray-100 mb-1 rounded-md"
              >
                <Headphones className="h-4 w-4" />
                {t('support') || "Suporte"}
              </TabsTrigger>
            </TabsList>
          </div>
          
          {/* Conteúdo principal */}
          <div className="flex-1 p-6 overflow-y-auto">
            <TabsContent value="general" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('generalSettings') || "Configurações Gerais"}</h3>
              <p className="text-muted-foreground">
                Essa seção vai conter configurações gerais do aplicativo quando implementada.
              </p>
            </TabsContent>
            
            <TabsContent value="profile" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('profileSettings') || "Configurações de Perfil"}</h3>
              <p className="text-muted-foreground">
                Aqui você poderá editar informações do seu perfil.
              </p>
            </TabsContent>
            
            <TabsContent value="notifications" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('notificationSettings') || "Configurações de Notificações"}</h3>
              <p className="text-muted-foreground">
                Configure como e quando deseja receber notificações.
              </p>
            </TabsContent>
            
            <TabsContent value="sound" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('soundSettings') || "Configurações de Som"}</h3>
              <p className="text-muted-foreground">
                Ajuste os sons e alertas do aplicativo.
              </p>
            </TabsContent>
            
            <TabsContent value="privacy" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('privacySettings') || "Configurações de Privacidade"}</h3>
              <p className="text-muted-foreground">
                Gerencie suas configurações de privacidade e segurança.
              </p>
            </TabsContent>
            
            <TabsContent value="devices" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('deviceSettings') || "Dispositivos Conectados"}</h3>
              <p className="text-muted-foreground">
                Veja e gerencie os dispositivos que têm acesso à sua conta.
              </p>
            </TabsContent>
            
            <TabsContent value="contacts" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('contactSettings') || "Gerenciamento de Contatos"}</h3>
              <p className="text-muted-foreground">
                Gerencie sua lista de contatos e grupos.
              </p>
            </TabsContent>
            
            <TabsContent value="support" className="mt-0 h-full">
              <h3 className="text-lg font-medium mb-4">{t('supportHelp') || "Suporte e Ajuda"}</h3>
              <p className="text-muted-foreground">
                Obtenha ajuda e entre em contato com o suporte.
              </p>
            </TabsContent>
          </div>
        </Tabs>
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t flex justify-end gap-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          {t('cancel') || "Cancelar"}
        </Button>
        <Button type="submit">
          {t('saveChanges') || "Salvar alterações"}
        </Button>
      </div>
    </div>
  );
}

export default SettingsDialog;