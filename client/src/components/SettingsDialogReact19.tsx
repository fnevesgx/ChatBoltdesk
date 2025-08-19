import React, { useState } from 'react';
import { User } from '@shared/schema';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { React19Dialog } from './ui/react19-dialog';

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function SettingsDialogReact19({ open, onOpenChange, user }: SettingsDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSettings = async () => {
    try {
      setIsSaving(true);
      
      toast({
        title: "Configurações salvas",
        description: "As configurações de departamentos foram atualizadas",
      });
      
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        title: "Erro ao salvar",
        description: "Ocorreu um erro ao salvar as configurações",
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
      <Tabs defaultValue="departments" className="w-full">
        <TabsList className="grid w-full grid-cols-1">
          <TabsTrigger value="departments">Departamentos</TabsTrigger>
        </TabsList>
        
        {/* Aba de Departamentos */}
        <TabsContent value="departments" className="space-y-4 py-4">
          <div className="space-y-4">
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                Configurações de departamentos em desenvolvimento
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Em breve você poderá gerenciar departamentos aqui
              </p>
            </div>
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