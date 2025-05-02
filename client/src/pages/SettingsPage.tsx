import React, { useState } from 'react';
import { ServerSidebar } from '@/components/ServerSidebar';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/Header';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { DepartamentosContent } from '@/components/DepartamentosContent';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { 
  ChevronLeft,
  ChevronRight,
  AtSign, 
  ShieldCheck, 
  BookOpen, 
  Building2, 
  Bell, 
  PersonStanding,
  Users,
  LayoutDashboard,
  Plus,
  Sun,
  Moon,
  Globe,
  Pencil,
  Trash2
} from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuth();
  const { t } = useLanguageContext();
  const [selectedTab, setSelectedTab] = useState("general");
  const [showSidebar, setShowSidebar] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(true);
  
  if (!user) return null;

  return (
    <div className="flex h-screen bg-background">
      {/* Barra lateral do servidor - visível apenas quando showSidebar for true */}
      {showSidebar && <ServerSidebar currentUser={user} />}
      
      {/* Conteúdo principal */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header com seletor de campanha, tema e idioma */}
        <Header isMobile={false} onMobileMenuToggle={() => setShowSidebar(!showSidebar)} />
        
        {/* Conteúdo principal com a barra lateral de configurações */}
        <div className="flex flex-1 overflow-hidden">
          {/* Barra lateral de opções de configuração (similar à lista de contatos) */}
          <div className={`${showOptionsMenu ? 'w-72' : 'w-16'} border-r border-border bg-card flex flex-col overflow-hidden transition-all duration-300`}>
            {/* Cabeçalho com título e botão de toggle */}
            <div className="p-4 border-b flex items-center justify-between">
              {showOptionsMenu && <h2 className="text-lg font-semibold">{t('settings')}</h2>}
              <button 
                onClick={() => setShowOptionsMenu(!showOptionsMenu)} 
                className={`p-1.5 rounded-md bg-card hover:bg-primary/10 hover:text-primary transition-colors ${!showOptionsMenu ? 'mx-auto' : ''}`}
                title={showOptionsMenu ? "Colapsar menu" : "Expandir menu"}
              >
                {showOptionsMenu ? 
                  <ChevronLeft className="h-5 w-5" /> : 
                  <ChevronRight className="h-5 w-5" />
                }
              </button>
            </div>

            {/* Navegação de configurações */}
            <div className="flex-1 overflow-auto">
              {showOptionsMenu ? (
                <>
                  <div className="p-2">
                    <h3 className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('account')}
                    </h3>
                    <div className="space-y-1 mt-1">
                      <button
                        onClick={() => setSelectedTab("profile")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "profile" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <PersonStanding className="mr-2 h-4 w-4" />
                        {t('profile')}
                      </button>
                      <button
                        onClick={() => setSelectedTab("security")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "security" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        {t('security')}
                      </button>
                    </div>
                  </div>

                  <div className="p-2">
                    <h3 className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('preferences')}
                    </h3>
                    <div className="space-y-1 mt-1">
                      <button
                        onClick={() => setSelectedTab("general")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "general" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        {t('general')}
                      </button>
                      <button
                        onClick={() => setSelectedTab("notifications")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "notifications" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <Bell className="mr-2 h-4 w-4" />
                        {t('notifications')}
                      </button>
                    </div>
                  </div>

                  <div className="p-2">
                    <h3 className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('management')}
                    </h3>
                    <div className="space-y-1 mt-1">
                      <button
                        onClick={() => setSelectedTab("departments")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "departments" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <Building2 className="mr-2 h-4 w-4" />
                        {t('departments')}
                      </button>
                      <button
                        onClick={() => setSelectedTab("users")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "users" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <Users className="mr-2 h-4 w-4" />
                        {t('users')}
                      </button>
                    </div>
                  </div>

                  <div className="p-2">
                    <h3 className="px-3 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {t('integration')}
                    </h3>
                    <div className="space-y-1 mt-1">
                      <button
                        onClick={() => setSelectedTab("apis")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "apis" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <AtSign className="mr-2 h-4 w-4" />
                        API
                      </button>
                      <button
                        onClick={() => setSelectedTab("webhooks")}
                        className={`w-full flex items-center px-3 py-2 text-sm rounded-md ${
                          selectedTab === "webhooks" ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Webhooks
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center pt-4 space-y-4">
                  <button
                    onClick={() => setSelectedTab("profile")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "profile" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('profile')}
                  >
                    <PersonStanding className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedTab("security")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "security" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('security')}
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedTab("general")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "general" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('general')}
                  >
                    <LayoutDashboard className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedTab("notifications")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "notifications" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('notifications')}
                  >
                    <Bell className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedTab("departments")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "departments" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('departments')}
                  >
                    <Building2 className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedTab("users")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "users" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title={t('users')}
                  >
                    <Users className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedTab("apis")}
                    className={`p-2 rounded-md transition-colors ${selectedTab === "apis" ? "bg-primary/10 text-primary" : "hover:bg-primary/5 hover:text-primary"}`}
                    title="API"
                  >
                    <AtSign className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          
          {/* Área de conteúdo principal (similar à área de chat) */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Conteúdo da configuração selecionada */}
            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-3xl">
                {selectedTab === "general" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('generalSettings')}</h1>
                      <p className="text-muted-foreground">{t('generalSettingsDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4 space-y-4">
                      <h2 className="text-lg font-medium">{t('appearance')}</h2>
                      <div className="grid gap-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium">{t('theme')}</label>
                            <p className="text-sm text-muted-foreground">{t('themeDescription')}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm">
                              <Sun className="h-4 w-4 mr-2" />
                              {t('light')}
                            </Button>
                            <Button variant="outline" size="sm">
                              <Moon className="h-4 w-4 mr-2" />
                              {t('dark')}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4 space-y-4">
                      <h2 className="text-lg font-medium">{t('language')}</h2>
                      <div className="grid gap-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium">{t('appLanguage')}</label>
                            <p className="text-sm text-muted-foreground">{t('appLanguageDescription')}</p>
                          </div>
                          <div>
                            <Button variant="outline" size="sm">
                              <Globe className="h-4 w-4 mr-2" />
                              {t('selectLanguage')}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "profile" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('profileSettings')}</h1>
                      <p className="text-muted-foreground">{t('profileSettingsDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4 space-y-4">
                      <h2 className="text-lg font-medium">{t('personalInfo')}</h2>
                      <div className="grid gap-4">
                        <div className="grid grid-cols-1 gap-4">
                          <div>
                            <label className="text-sm font-medium">{t('fullName')}</label>
                            <input 
                              type="text" 
                              className="w-full mt-1 px-3 py-2 border rounded-md" 
                              defaultValue={user.fullName || ''}
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">{t('email')}</label>
                            <input 
                              type="email" 
                              className="w-full mt-1 px-3 py-2 border rounded-md" 
                              defaultValue={user.email || ''}
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">{t('phone')}</label>
                            <input 
                              type="tel" 
                              className="w-full mt-1 px-3 py-2 border rounded-md" 
                              defaultValue={user.phone || ''}
                            />
                          </div>
                        </div>
                        <Button className="w-full sm:w-auto">{t('saveChanges')}</Button>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "departments" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('departmentsConfiguration')}</h1>
                      <p className="text-muted-foreground mb-6">{t('departmentsConfigurationDescription')}</p>
                    </div>
                    
                    {/* Aqui colocaríamos o componente DepartamentosContent */}
                    <div className="bg-card border rounded-lg p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-medium">{t('departments')}</h2>
                        <Button size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          {t('addDepartment')}
                        </Button>
                      </div>
                      
                      <div className="border rounded-md overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-muted">
                            <tr>
                              <th className="py-2 px-4 text-left">{t('code')}</th>
                              <th className="py-2 px-4 text-left">{t('name')}</th>
                              <th className="py-2 px-4 text-right">{t('actions')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-t">
                              <td className="py-2 px-4">1</td>
                              <td className="py-2 px-4">Suporte Técnico</td>
                              <td className="py-2 px-4 text-right">
                                <button className="text-primary hover:text-primary/80 mr-2">
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button className="text-destructive hover:text-destructive/80">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                            <tr className="border-t">
                              <td className="py-2 px-4">2</td>
                              <td className="py-2 px-4">Vendas</td>
                              <td className="py-2 px-4 text-right">
                                <button className="text-primary hover:text-primary/80 mr-2">
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button className="text-destructive hover:text-destructive/80">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "notifications" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('notificationSettings')}</h1>
                      <p className="text-muted-foreground">{t('notificationSettingsDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4 space-y-4">
                      <h2 className="text-lg font-medium">{t('notificationPreferences')}</h2>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium">{t('newMessages')}</label>
                            <p className="text-sm text-muted-foreground">{t('newMessagesDescription')}</p>
                          </div>
                          <div className="flex items-center h-5">
                            <input
                              type="checkbox"
                              className="h-4 w-4"
                              defaultChecked
                            />
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium">{t('newTickets')}</label>
                            <p className="text-sm text-muted-foreground">{t('newTicketsDescription')}</p>
                          </div>
                          <div className="flex items-center h-5">
                            <input
                              type="checkbox"
                              className="h-4 w-4"
                              defaultChecked
                            />
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium">{t('sound')}</label>
                            <p className="text-sm text-muted-foreground">{t('soundDescription')}</p>
                          </div>
                          <div className="flex items-center h-5">
                            <input
                              type="checkbox"
                              className="h-4 w-4"
                              defaultChecked
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "security" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('securitySettings')}</h1>
                      <p className="text-muted-foreground">{t('securitySettingsDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4 space-y-4">
                      <h2 className="text-lg font-medium">{t('changePassword')}</h2>
                      <div className="grid gap-4">
                        <div>
                          <label className="text-sm font-medium">{t('currentPassword')}</label>
                          <input 
                            type="password" 
                            className="w-full mt-1 px-3 py-2 border rounded-md" 
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">{t('newPassword')}</label>
                          <input 
                            type="password" 
                            className="w-full mt-1 px-3 py-2 border rounded-md" 
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">{t('confirmPassword')}</label>
                          <input 
                            type="password" 
                            className="w-full mt-1 px-3 py-2 border rounded-md" 
                          />
                        </div>
                        <Button className="w-full sm:w-auto">{t('updatePassword')}</Button>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "users" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('userManagement')}</h1>
                      <p className="text-muted-foreground">{t('userManagementDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-medium">{t('users')}</h2>
                        <Button size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          {t('addUser')}
                        </Button>
                      </div>
                      
                      <div className="border rounded-md overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-muted">
                            <tr>
                              <th className="py-2 px-4 text-left">{t('username')}</th>
                              <th className="py-2 px-4 text-left">{t('name')}</th>
                              <th className="py-2 px-4 text-left">{t('role')}</th>
                              <th className="py-2 px-4 text-right">{t('actions')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-t">
                              <td className="py-2 px-4">admin</td>
                              <td className="py-2 px-4">Administrador</td>
                              <td className="py-2 px-4">Admin</td>
                              <td className="py-2 px-4 text-right">
                                <button className="text-primary hover:text-primary/80 mr-2">
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button className="text-destructive hover:text-destructive/80">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "apis" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('apiSettings')}</h1>
                      <p className="text-muted-foreground">{t('apiSettingsDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4 space-y-4">
                      <h2 className="text-lg font-medium">{t('apiKeys')}</h2>
                      <div className="grid gap-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <label className="font-medium">{t('apiKey')}</label>
                            <p className="text-sm text-muted-foreground">{t('apiKeyDescription')}</p>
                          </div>
                          <div>
                            <Button variant="outline" size="sm">
                              {t('generateKey')}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {selectedTab === "webhooks" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold mb-2">{t('webhookSettings')}</h1>
                      <p className="text-muted-foreground">{t('webhookSettingsDescription')}</p>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-medium">{t('webhooks')}</h2>
                        <Button size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          {t('addWebhook')}
                        </Button>
                      </div>
                      
                      <div className="border rounded-md overflow-hidden">
                        <table className="w-full">
                          <thead className="bg-muted">
                            <tr>
                              <th className="py-2 px-4 text-left">{t('endpoint')}</th>
                              <th className="py-2 px-4 text-left">{t('event')}</th>
                              <th className="py-2 px-4 text-left">{t('status')}</th>
                              <th className="py-2 px-4 text-right">{t('actions')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-t">
                              <td className="py-2 px-4">https://api.example.com/webhooks/messages</td>
                              <td className="py-2 px-4">{t('newMessage')}</td>
                              <td className="py-2 px-4">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  {t('active')}
                                </span>
                              </td>
                              <td className="py-2 px-4 text-right">
                                <button className="text-primary hover:text-primary/80 mr-2">
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button className="text-destructive hover:text-destructive/80">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}