import React, { useState } from 'react';
import { User } from '@shared/schema';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useThemeContext } from '@/lib/ThemeContext';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { React19Dialog } from './ui/react19-dialog';

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function SettingsDialogReact19({ open, onOpenChange, user }: SettingsDialogProps) {
  const { t, language, setLanguage } = useLanguageContext();
  // Opções de idioma disponíveis
  const availableLanguages = [
    { code: 'pt-BR' as const, name: 'Português' },
    { code: 'en-US' as const, name: 'English' },
    { code: 'es-ES' as const, name: 'Español' },
  ];
  const { theme, setTheme } = useThemeContext();
  const { toast } = useToast();
  type Language = 'pt-BR' | 'en-US' | 'es-ES';
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(language as Language);
  const [selectedTheme, setSelectedTheme] = useState(theme);
  const [audioTranscription, setAudioTranscription] = useState(user?.enableAudioTranscription ?? true);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSettings = async () => {
    try {
      setIsSaving(true);
      
      // Atualizar idioma e tema
      // Verificar se o idioma selecionado é válido antes de aplicar
      if (selectedLanguage === 'pt-BR' || selectedLanguage === 'en-US' || selectedLanguage === 'es-ES') {
        setLanguage(selectedLanguage);
      }
      setTheme(selectedTheme);
      
      // Salvar preferências de transcrição de áudio
      if (user && typeof user.id === 'number') {
        await apiRequest('PATCH', `/api/users/${user.id}`, {
          enableAudioTranscription: audioTranscription
        });
        
        // Invalidar cache do usuário
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      }
      
      toast({
        title: t('settingsSaved'),
        description: t('settingsSavedDescription'),
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        title: t('errorSavingSettings'),
        description: t('errorSavingSettingsDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <React19Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('settings') || "Configurações"}
      description={t('settingsDescription') || "Personalize sua experiência no Boltdesk"}
      className="max-w-md mx-auto"
    >
      <Tabs defaultValue="appearance" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="appearance">{t('appearance') || "Aparência"}</TabsTrigger>
          <TabsTrigger value="language">{t('language') || "Idioma"}</TabsTrigger>
          <TabsTrigger value="features">{t('features') || "Recursos"}</TabsTrigger>
        </TabsList>
        
        {/* Aba de Aparência */}
        <TabsContent value="appearance" className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="theme">{t('theme') || "Tema"}</Label>
            <Select
              value={selectedTheme}
              onValueChange={setSelectedTheme}
            >
              <SelectTrigger id="theme">
                <SelectValue placeholder={t('selectTheme') || "Selecione um tema"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">{t('light') || "Claro"}</SelectItem>
                <SelectItem value="dark">{t('dark') || "Escuro"}</SelectItem>
                <SelectItem value="system">{t('system') || "Sistema"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </TabsContent>
        
        {/* Aba de Idioma */}
        <TabsContent value="language" className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="language">{t('interfaceLanguage') || "Idioma da interface"}</Label>
            <Select
              value={selectedLanguage}
              onValueChange={(value) => setSelectedLanguage(value as Language)}
            >
              <SelectTrigger id="language">
                <SelectValue placeholder={t('selectLanguage') || "Selecione um idioma"} />
              </SelectTrigger>
              <SelectContent>
                {availableLanguages.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </TabsContent>
        
        {/* Aba de Recursos */}
        <TabsContent value="features" className="space-y-4 py-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="audio-transcription">
                {t('audioTranscription') || "Transcrição de áudio"}
              </Label>
              <p className="text-sm text-muted-foreground">
                {t('audioTranscriptionDescription') || "Ativar transcrição automática de mensagens de áudio"}
              </p>
            </div>
            <Switch
              id="audio-transcription"
              checked={audioTranscription}
              onCheckedChange={setAudioTranscription}
            />
          </div>
        </TabsContent>
      </Tabs>
      
      <div className="flex justify-end space-x-2 mt-6 pt-4 border-t">
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isSaving}
        >
          {t('cancel') || "Cancelar"}
        </Button>
        <Button
          onClick={handleSaveSettings}
          disabled={isSaving}
        >
          {isSaving ? (t('saving') || "Salvando...") : (t('save') || "Salvar")}
        </Button>
      </div>
    </React19Dialog>
  );
}