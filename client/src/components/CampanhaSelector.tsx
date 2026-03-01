import { useEffect, useState } from 'react';
import { Check, ChevronDown, RefreshCw } from 'lucide-react';
import { Campanha } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { useLanguageContext } from '@/lib/LanguageContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { useBoltApi } from '@/hooks/useBoltApi';

interface CampanhaSelectorProps {
  campanhas: Campanha[];
  onChange: (campanha: Campanha | null) => void;
  selectedCampanha: Campanha | null;
}

const STORAGE_KEY = 'boltdesk_campanha_atual';

export function CampanhaSelector({ 
  campanhas, 
  onChange, 
  selectedCampanha 
}: CampanhaSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useLanguageContext();
  const { toast } = useToast();

  // Efeito para carregar a campanha salva quando o componente montar
  useEffect(() => {
    const savedCampanhaGuid = localStorage.getItem(STORAGE_KEY);
    if (savedCampanhaGuid && campanhas.length > 0 && !selectedCampanha) {
      const saved = campanhas.find(c => c.EncurtadorURLGUID === savedCampanhaGuid);
      if (saved) {
        onChange(saved);
      }
    }
  }, [campanhas, onChange, selectedCampanha]);
  
  // Efeito para disparar o onChange quando já temos uma campanha selecionada no login
  useEffect(() => {
    // Se já temos uma campanha selecionada ao montar o componente, precisamos
    // disparar o onChange para forçar o carregamento dos contatos
    if (selectedCampanha && campanhas.length > 0) {
      console.log("Campanha já selecionada ao iniciar, carregando contatos...", selectedCampanha.EncurtadorURLCampanha);
      onChange(selectedCampanha);
    }
  }, []);

  const handleSelectCampanha = async (campanha: Campanha | null) => {
    setIsLoading(true);
    
    try {
      // Fechar o dropdown antes de iniciar a mudança
      setIsOpen(false);
      
      // Notificar sobre a mudança de campanha
      toast({
        title: campanha 
          ? `${t('campaigns')}: ${campanha.EncurtadorURLCampanha}`
          : t('viewAll'),
        description: t('reconnecting'),
      });
      
      // Enviar a mudança para o componente pai
      await onChange(campanha);
      
      // Salvar a seleção no localStorage
      if (campanha) {
        localStorage.setItem(STORAGE_KEY, campanha.EncurtadorURLGUID);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      
      // Simular um pequeno delay para que o usuário perceba a mudança
      setTimeout(() => {
        setIsLoading(false);
        
        // Notificar que a recarga foi concluída
        toast({
          title: campanha 
            ? `${t('campaigns')}: ${campanha.EncurtadorURLCampanha}`
            : t('viewAll'),
          description: campanha 
            ? `${t('campaigns')} ${campanha.EncurtadorURLCampanha} ${t('loaded')}`
            : `${t('viewAll')} ${t('loaded')}`,
        });
      }, 1000);
    } catch (error) {
      console.error("Erro ao mudar campanha:", error, 'CampanhaSelector.tsx:96');
      setIsLoading(false);
      
      // toast({
      //   title: t('connectionError'),
      //   description: t('errorLoadingContacts'),
      //   variant: "destructive",
      // });
    }
  };

  if (campanhas.length === 0) {
    return null;
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          className="flex items-center gap-2" 
          disabled={isLoading}
        >
          {isLoading && (
            <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
          )}
          
          {selectedCampanha ? (
            <>
              <img 
                src={selectedCampanha.EncurtadorURLImagem_GXI} 
                alt={selectedCampanha.EncurtadorURLCampanha}
                className="h-6 w-6 object-contain"
                onError={(e) => {
                  // Em caso de erro ao carregar a imagem, esconder o elemento
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              <span className="max-w-[150px] truncate">{selectedCampanha.EncurtadorURLCampanha}</span>
            </>
          ) : (
            <span>{t('viewAll')}</span>
          )}
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[220px]">
        <DropdownMenuLabel>{t('selectCampaign')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {/* Opção para visualizar todos */}
        <DropdownMenuItem 
          onClick={() => handleSelectCampanha(null)}
          className="flex items-center justify-between"
          disabled={isLoading}
        >
          <span>{t('viewAll')}</span>
          {!selectedCampanha && <Check className="h-4 w-4" />}
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        {/* Lista de campanhas */}
        {campanhas.map((campanha) => (
          <DropdownMenuItem
            key={campanha.EncurtadorURLGUID}
            onClick={() => handleSelectCampanha(campanha)}
            className="flex items-center justify-between gap-2"
            disabled={isLoading}
          >
            <div className="flex items-center gap-2">
              <img 
                src={campanha.EncurtadorURLImagem_GXI} 
                alt={campanha.EncurtadorURLCampanha}
                className="h-5 w-5 object-contain"
                onError={(e) => {
                  // Em caso de erro ao carregar a imagem, esconder o elemento
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              <span className="truncate">{campanha.EncurtadorURLCampanha}</span>
            </div>
            {selectedCampanha?.EncurtadorURLGUID === campanha.EncurtadorURLGUID && (
              <Check className="h-4 w-4" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}