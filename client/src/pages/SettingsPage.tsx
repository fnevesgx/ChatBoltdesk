import React, { useState } from 'react';
import { ServerSidebar } from '@/components/ServerSidebar';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/Header';
import { useLanguageContext } from '@/lib/LanguageContext';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { 
  PanelLeftOpen, 
  AtSign, 
  ShieldCheck, 
  BookOpen, 
  Building2, 
  Bell, 
  PersonStanding,
  Users,
  LayoutDashboard
} from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuth();
  const { t } = useLanguageContext();
  const [selectedTab, setSelectedTab] = useState("general");
  
  if (!user) return null;

  return (
    <div className="flex h-screen bg-background">
      <ServerSidebar currentUser={user} />
      
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header hideCampaignSelector={true} />
        
        <div className="flex flex-1 overflow-hidden">
          <div className="flex flex-col w-full">
            <div className="flex-1 overflow-auto p-4 md:p-6">
              <div className="max-w-5xl mx-auto">
                <h1 className="text-3xl font-bold mb-6">{t('settings')}</h1>
                
                <Tabs defaultValue="general" value={selectedTab} onValueChange={setSelectedTab} className="w-full">
                  <TabsList className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                    <TabsTrigger value="general" className="flex items-center gap-2">
                      <LayoutDashboard className="h-4 w-4" />
                      <span>{t('general')}</span>
                    </TabsTrigger>
                    <TabsTrigger value="profile" className="flex items-center gap-2">
                      <PersonStanding className="h-4 w-4" />
                      <span>{t('profile')}</span>
                    </TabsTrigger>
                    <TabsTrigger value="departments" className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>{t('departments')}</span>
                    </TabsTrigger>
                    <TabsTrigger value="notifications" className="flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      <span>{t('notifications')}</span>
                    </TabsTrigger>
                    <TabsTrigger value="security" className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4" />
                      <span>{t('security')}</span>
                    </TabsTrigger>
                  </TabsList>
                  
                  <div className="mt-6">
                    <TabsContent value="general" className="space-y-4">
                      <div className="bg-card rounded-lg border p-4">
                        <h2 className="text-xl font-semibold mb-4">{t('generalSettings')}</h2>
                        <p className="text-muted-foreground">{t('generalSettingsDescription')}</p>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="profile" className="space-y-4">
                      <div className="bg-card rounded-lg border p-4">
                        <h2 className="text-xl font-semibold mb-4">{t('profileSettings')}</h2>
                        <p className="text-muted-foreground">{t('profileSettingsDescription')}</p>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="departments">
                      <div className="bg-card rounded-lg border overflow-hidden">
                        {/* Usamos o componente de departamentos existente que criamos anteriormente */}
                        <div className="p-4">
                          <h2 className="text-xl font-semibold mb-4">{t('departmentsConfiguration')}</h2>
                          <p className="text-muted-foreground mb-4">{t('departmentsConfigurationDescription')}</p>
                        </div>
                        <div className="-m-4">
                          {/* Renderizamos o componente de departamentos */}
                          <div className="mt-4">
                            {/* Uso simulado do DepartamentosContent */}
                            <div className="p-6">
                              <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold">{t('departments')}</h3>
                              </div>
                              <p className="text-muted-foreground">
                                {t('departmentManagementDesc')}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="notifications" className="space-y-4">
                      <div className="bg-card rounded-lg border p-4">
                        <h2 className="text-xl font-semibold mb-4">{t('notificationSettings')}</h2>
                        <p className="text-muted-foreground">{t('notificationSettingsDescription')}</p>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="security" className="space-y-4">
                      <div className="bg-card rounded-lg border p-4">
                        <h2 className="text-xl font-semibold mb-4">{t('securitySettings')}</h2>
                        <p className="text-muted-foreground">{t('securitySettingsDescription')}</p>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}