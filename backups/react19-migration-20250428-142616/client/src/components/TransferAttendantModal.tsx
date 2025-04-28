import { useState, useEffect } from 'react';
import { User } from '@shared/schema';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

// Define o tipo de dados para os atendentes
interface Attendant {
  id: number;
  nickname: string;
  fullName: string;
  activeChats: number;
  avatar?: string | null;
}

interface TransferAttendantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTransfer: (attendantId: number) => void;
}

const TransferAttendantModal: React.FC<TransferAttendantModalProps> = ({
  isOpen,
  onClose,
  onTransfer
}) => {
  const [attendants, setAttendants] = useState<Attendant[]>([]);
  const [selectedAttendantId, setSelectedAttendantId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Simular o carregamento dos atendentes disponíveis
      // Em um caso real, isso seria uma chamada de API
      setIsLoading(true);
      
      // Dados simulados para demonstração
      setTimeout(() => {
        const mockAttendants: Attendant[] = [
          { id: 101, nickname: 'ana_support', fullName: 'Ana Silva', activeChats: 3, avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80' },
          { id: 102, nickname: 'carlos_atend', fullName: 'Carlos Santos', activeChats: 1, avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80' },
          { id: 103, nickname: 'julia_help', fullName: 'Julia Ferreira', activeChats: 5, avatar: null },
          { id: 104, nickname: 'pedro_tech', fullName: 'Pedro Oliveira', activeChats: 0, avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80' },
          { id: 105, nickname: 'mariana_suporte', fullName: 'Mariana Costa', activeChats: 2, avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80' },
        ];
        
        setAttendants(mockAttendants);
        setIsLoading(false);
      }, 1000);
    }
  }, [isOpen]);

  const handleTransfer = () => {
    if (selectedAttendantId) {
      onTransfer(selectedAttendantId);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md md:max-w-lg bg-white">
        <DialogHeader className="bg-white">
          <DialogTitle>Transferir Atendimento</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="py-6 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            <div className="py-4 bg-white">
              <ScrollArea className="h-[300px] pr-4 bg-white">
                <RadioGroup value={selectedAttendantId?.toString()} onValueChange={(value) => setSelectedAttendantId(Number(value))}>
                  {attendants.map((attendant) => (
                    <div 
                      key={attendant.id} 
                      className="flex items-center space-x-3 p-3 mb-2 rounded-md hover:bg-gray-50 cursor-pointer border"
                      onClick={() => setSelectedAttendantId(attendant.id)}
                    >
                      <RadioGroupItem value={attendant.id.toString()} id={`attendant-${attendant.id}`} />
                      
                      <div className="flex items-center flex-1">
                        <div className="relative">
                          {attendant.avatar ? (
                            <img 
                              src={attendant.avatar} 
                              alt={attendant.fullName} 
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                              {attendant.fullName.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        
                        <div className="ml-3 flex-1">
                          <div className="flex items-center justify-between">
                            <Label 
                              htmlFor={`attendant-${attendant.id}`} 
                              className="text-sm font-medium cursor-pointer"
                            >
                              {attendant.nickname}
                            </Label>
                            <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">
                              {attendant.activeChats} atendimento{attendant.activeChats !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500">{attendant.fullName}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {attendants.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      Nenhum atendente disponível no momento.
                    </div>
                  )}
                </RadioGroup>
              </ScrollArea>
            </div>
            
            <DialogFooter className="flex justify-between space-x-2 bg-white">
              <Button variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button 
                onClick={handleTransfer} 
                disabled={!selectedAttendantId}
              >
                Transferir
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TransferAttendantModal;