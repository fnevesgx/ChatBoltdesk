import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { ChevronDown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useToast } from '@/hooks/use-toast';

export function CampaignSelector() {
  const { user } = useAuth();
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // Obter campanhas do usuário
  const campanhas = user?.rubotAuth?.campanhas || [];
  const campanhaAtual = user?.rubotAuth?.campanhaAtual;

  // Função para trocar de campanha
  const handleCampaignChange = async (campanhaGuid: string) => {
    if (loading) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/user/campanha', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ campanhaGuid }),
      });
      
      if (!response.ok) {
        throw new Error(t('errorChangingCampaign'));
      }
      
      // Recarregar a página para atualizar os dados
      window.location.reload();
    } catch (error) {
      console.error('Erro ao trocar campanha:', error);
      toast({
        title: t('error'),
        description: t('errorChangingCampaign'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Se não houver campanhas, não exibir o seletor
  if (campanhas.length === 0) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="max-w-[220px] sm:max-w-[300px] truncate" disabled={loading}>
          <span className="truncate mr-1">{campanhaAtual?.EncurtadorURLCampanha || t('selectCampaign')}</span>
          <ChevronDown className="h-4 w-4 flex-shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[250px]">
        {campanhas.map((campanha) => (
          <DropdownMenuItem
            key={campanha.EncurtadorURLGUID}
            className="flex items-center justify-between"
            onClick={() => handleCampaignChange(campanha.EncurtadorURLGUID)}
          >
            <span className="truncate">{campanha.EncurtadorURLCampanha}</span>
            {campanhaAtual?.EncurtadorURLGUID === campanha.EncurtadorURLGUID && (
              <Check className="h-4 w-4 ml-2" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}