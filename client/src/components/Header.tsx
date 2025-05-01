import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useAuth } from '@/hooks/use-auth';
import { useQueryClient } from '@tanstack/react-query';
import { Switch } from '@/components/ui/switch';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { CampanhaSelector } from '@/components/CampanhaSelector';
import { Campanha } from '@shared/schema';

interface HeaderProps {
  isMobile?: boolean;
  onMobileMenuToggle?: () => void;
  onMobileProfileToggle?: () => void;
}

export function Header({ isMobile = false, onMobileMenuToggle, onMobileProfileToggle }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguageContext();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedCampanha, _setSelectedCampanha] = useState<Campanha | null>(
    user?.rubotAuth?.campanhaAtual || null
  );
  
  // Função para gerenciar a mudança de campanha
  const handleCampanhaChange = async (campanha: Campanha | null) => {
    try {
      // Atualizar o estado com a nova campanha
      _setSelectedCampanha(campanha);
      
      // Especificar o GUID da campanha como parâmetro para a API
      const campanhaGuid = campanha?.EncurtadorURLGUID || null;
      
      // Atualizar a sessão via API (opcional, depende do backend)
      try {
        await fetch('/api/user/campanha', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ campanhaGuid }),
        });
        
        // Invalidar todas as queries para forçar a recarga dos dados
        if (user) {
          queryClient.invalidateQueries({ 
            queryKey: [`/api/users/${user.id}/contacts`] 
          });
          
          // Força a recarga dos contatos
          queryClient.refetchQueries({ 
            queryKey: [`/api/users/${user.id}/contacts`]
          });
        }
      } catch (error) {
        console.error('Erro ao atualizar campanha na sessão:', error);
      }
      
      return true;
    } catch (error) {
      console.error('Erro ao mudar de campanha:', error);
      toast({
        title: t('connectionError'),
        description: t('errorLoadingContacts'),
        variant: "destructive",
      });
      return false;
    }
  };

  return (
    <header className="bg-card shadow-sm p-3 flex items-center justify-between z-10">
      <div className="flex items-center space-x-2">
        {isMobile && onMobileMenuToggle && (
          <button 
            onClick={onMobileMenuToggle}
            className="text-foreground focus:outline-none"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        
        {/* Logo Boltdesk */}
        <div className="flex items-center">
          {/* Logo SVG embutido diretamente */}
          <svg width="32" height="32" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mr-2">
            {/* Raio estilizado */}
            <path d="M15 8C15 8 9 14 9 20C9 26 15 38 15 38L30 18L18 20L27 4C27 4 21 8 15 8Z" fill="#FFB627" stroke="#FFB627" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M11 20C11 16 15 10 15 10C15 10 19 12 21 20C23 28 15 36 15 36C15 36 11 24 11 20Z" fill="#FFCB5B" stroke="#FFCB5B" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
            
            {/* Letra B estilizada */}
            <path d="M35 12H41C42.1046 12 43 12.8954 43 14V20C43 21.1046 42.1046 22 41 22H37C35.8954 22 35 22.8954 35 24V34C35 35.1046 35.8954 36 37 36H41C42.1046 36 43 35.1046 43 34V28C43 26.8954 42.1046 26 41 26H37" fill="none" stroke="#000039" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="text-xl font-bold text-primary hidden sm:inline">Boltdesk</span>
        </div>
      </div>
      
      {/* Seletor de Campanhas - centralizado */}
      <div className="flex-1 flex justify-center">
        {user?.rubotAuth?.campanhas && (
          <CampanhaSelector 
            campanhas={user.rubotAuth.campanhas}
            selectedCampanha={selectedCampanha}
            onChange={handleCampanhaChange}
          />
        )}
      </div>
      
      <div className="flex items-center space-x-3">
        {/* Controles de tema e idioma */}
        <div className="hidden sm:flex items-center space-x-2">
          {/* Switch de tema (sol/lua) */}
          <div className="flex items-center bg-muted rounded-full p-1">
            <span className={`inline-flex p-1 ${theme === 'light' ? 'text-primary' : 'text-muted-foreground'}`}>
              <Sun size={14} />
            </span>
            <Switch 
              checked={theme === 'dark'}
              onCheckedChange={(checked: boolean) => setTheme(checked ? 'dark' : 'light')}
              className="mx-1 h-5 w-9"
            />
            <span className={`inline-flex p-1 ${theme === 'dark' ? 'text-primary' : 'text-muted-foreground'}`}>
              <Moon size={14} />
            </span>
          </div>
          
          {/* Selector de idioma */}
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-[110px] h-8 text-xs">
              <SelectValue placeholder={language === 'pt-BR' ? 'Português' : language === 'en-US' ? 'English' : 'Español'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pt-BR" className="text-xs">Português</SelectItem>
              <SelectItem value="en-US" className="text-xs">English</SelectItem>
              <SelectItem value="es-ES" className="text-xs">Español</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Botão para exibir detalhes do perfil em telas móveis */}
        {isMobile && onMobileProfileToggle && (
          <button 
            onClick={onMobileProfileToggle}
            className="text-foreground focus:outline-none"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}