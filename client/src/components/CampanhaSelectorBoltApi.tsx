import { useEffect, useState } from 'react';
import { Check, ChevronDown, RefreshCw } from 'lucide-react';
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
import { useQueryClient } from '@tanstack/react-query';

const STORAGE_KEY = 'boltdesk_campanha_atual';

type Campanha = {
  EncurtadorURLGUID: string;
  EncurtadorURLCampanha: string;
  EncurtadorURLImagem_GXI?: string;
};

export function CampanhaSelectorBoltApi() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCampanha, setSelectedCampanha] = useState<Campanha | null>(null);
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Usar o hook para buscar campanhas
  const { useCampanhas } = useBoltApi();
  const { data: campanhasData, isLoading: isLoadingCampanhas } = useCampanhas();
  const campanhas = (campanhasData || []) as Campanha[];

  // Efeito para carregar a campanha salva quando o componente montar
  useEffect(() => {
    const savedCampanhaGuid = localStorage.getItem(STORAGE_KEY);
    if (savedCampanhaGuid && campanhas.length > 0 && !selectedCampanha) {
      const saved = campanhas.find(c => c.EncurtadorURLGUID === savedCampanhaGuid);
      if (saved) {
        setSelectedCampanha(saved);
      }
    }
  }, [campanhas, selectedCampanha]);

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
      
      // Atualizar o estado local
      setSelectedCampanha(campanha);
      
      // Salvar a seleção no localStorage
      if (campanha) {
        localStorage.setItem(STORAGE_KEY, campanha.EncurtadorURLGUID);
        
        // Atualizar a campanha atual na sessão via API
        try {
          await fetch('/api/user/campanha', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ campanhaGuid: campanha.EncurtadorURLGUID }),
          });
        } catch (error) {
          console.error('Erro ao atualizar campanha na sessão:', error);
        }
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      
      // Invalidar consultas para forçar a recarga de dados baseados na campanha
      queryClient.invalidateQueries({ queryKey: ['/api/boltapi'] });
      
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
      console.error("Erro ao mudar campanha:", error, 'CampanhaSelectorBoltApi.tsx:104');
      setIsLoading(false);
      
      toast({
        title: t('connectionError'),
        description: t('errorLoadingContacts'),
        variant: "destructive",
      });
    }
  };

  if (campanhas.length === 0 && !isLoadingCampanhas) {
    return null;
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          className="flex items-center gap-2" 
          disabled={isLoading || isLoadingCampanhas}
        >
          {(isLoading || isLoadingCampanhas) && (
            <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
          )}
          
          {selectedCampanha ? (
            <>
              {selectedCampanha.EncurtadorURLImagem_GXI && (
                <img 
                  src={selectedCampanha.EncurtadorURLImagem_GXI} 
                  alt={selectedCampanha.EncurtadorURLCampanha}
                  className="h-6 w-6 object-contain"
                  onError={(e) => {
                    // Em caso de erro ao carregar a imagem, esconder o elemento
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <span className="max-w-[150px] truncate">{selectedCampanha.EncurtadorURLCampanha}</span>
            </>
          ) : (
            <span>{isLoadingCampanhas ? t('loading') : t('viewAll')}</span>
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
        {isLoadingCampanhas ? (
          <DropdownMenuItem disabled>
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            {t('loading')}
          </DropdownMenuItem>
        ) : (
          campanhas.map((campanha) => (
            <DropdownMenuItem
              key={campanha.EncurtadorURLGUID}
              onClick={() => handleSelectCampanha(campanha)}
              className="flex items-center justify-between gap-2"
              disabled={isLoading}
            >
              <div className="flex items-center gap-2">
                {campanha.EncurtadorURLImagem_GXI && (
                  <img 
                    src={campanha.EncurtadorURLImagem_GXI} 
                    alt={campanha.EncurtadorURLCampanha}
                    className="h-5 w-5 object-contain"
                    onError={(e) => {
                      // Em caso de erro ao carregar a imagem, esconder o elemento
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
                <span className="truncate">{campanha.EncurtadorURLCampanha}</span>
              </div>
              {selectedCampanha?.EncurtadorURLGUID === campanha.EncurtadorURLGUID && (
                <Check className="h-4 w-4" />
              )}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}