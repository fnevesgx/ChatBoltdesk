import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLanguageContext } from '@/lib/LanguageContext';
import { User } from '@shared/schema';
import { useAuth } from '@/hooks/use-auth';
import { queryClient } from '@/lib/queryClient';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/react19-dialog'; // Versão otimizada para React 19
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Upload } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export function EditProfileDialog({ open, onOpenChange, user }: EditProfileDialogProps) {
  const { toast } = useToast();
  const { t } = useLanguageContext();
  
  const [fullName, setFullName] = useState(user.fullName || '');
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [company, setCompany] = useState(user.company || '');
  const [location, setLocation] = useState(user.location || '');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [isLoading, setIsLoading] = useState(false);
  
  // Obter as iniciais do nome para o fallback do avatar
  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.charAt(0).toUpperCase();
  };
  
  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      
      // Preparar os dados a serem atualizados
      const updateData = {
        fullName,
        email,
        phone,
        company,
        location,
        avatar
      };
      
      // Enviar atualização para o servidor
      const response = await apiRequest('PATCH', `/api/users/${user.id}`, updateData);
      const updatedUser = await response.json();
      
      // Atualizar o cache do usuário seria feito aqui com queryClient
      // Esta implementação inicial não usa o queryClient para simplificar
      
      toast({
        title: t('profileUpdated') || 'Perfil atualizado',
        description: t('profileUpdatedDesc') || 'Suas informações foram atualizadas com sucesso',
      });
      
      // Fechar o diálogo
      onOpenChange(false);
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      toast({
        title: t('profileUpdateError') || 'Erro ao atualizar perfil',
        description: t('profileUpdateErrorDesc') || 'Não foi possível salvar as alterações. Tente novamente.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Função simulada para mudança de avatar - em uma implementação real seria feito um upload
  const handleAvatarChange = () => {
    // Aqui seria implementada a lógica para upload de arquivo
    // Usando um avatar fixo para demonstração
    const demoAvatars = [
      'https://ui-avatars.com/api/?name=' + encodeURIComponent(fullName || 'User'),
      'https://randomuser.me/api/portraits/men/32.jpg',
      'https://randomuser.me/api/portraits/women/44.jpg'
    ];
    
    // Alternar entre avatares para demonstração
    const currentIndex = demoAvatars.indexOf(avatar);
    const nextIndex = (currentIndex + 1) % demoAvatars.length;
    setAvatar(demoAvatars[nextIndex]);
    
    toast({
      title: t('avatarUpdated') || 'Avatar atualizado',
      description: t('avatarUpdatedDesc') || 'Seu avatar foi atualizado',
    });
  };
  
  // React 19 compatibilidade - reset de estados quando o diálogo é fechado
  useEffect(() => {
    if (!open) {
      // Reset do formulário ao fechar
      setFullName(user.fullName || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setCompany(user.company || '');
      setLocation(user.location || '');
      setAvatar(user.avatar || '');
    }
  }, [open, user]);

  // Função para lidar com o fechamento do diálogo
  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog 
      open={open} 
      onOpenChange={(newOpen) => {
        if (!isLoading) {
          onOpenChange(newOpen);
        }
      }}
    >
      <DialogContent className="sm:max-w-md md:max-w-lg" onEscapeKeyDown={handleClose}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {t('editProfile') || "Editar Perfil"}
          </DialogTitle>
          <DialogDescription className="text-base">
            {t('editProfileDesc') || "Atualize suas informações pessoais."}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center my-4">
          <div className="relative">
            <Avatar className="h-24 w-24 border-2 border-primary">
              {avatar ? (
                <AvatarImage src={avatar} alt={fullName || user.username} />
              ) : null}
              <AvatarFallback className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-2xl font-bold">
                {getInitials(fullName || (user.username || ''))}
              </AvatarFallback>
            </Avatar>
            <Button 
              size="icon" 
              className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 bg-primary hover:bg-primary/90"
              onClick={handleAvatarChange}
            >
              <Camera className="h-4 w-4 text-white" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {t('uploadNewAvatar') || "Clique no ícone para alterar seu avatar"}
          </p>
        </div>
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="fullName" className="font-medium">
              {t('fullName') || "Nome completo"}
            </Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t('fullNamePlaceholder') || "Digite seu nome completo"}
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="email" className="font-medium">
              {t('email') || "E-mail"}
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('emailPlaceholder') || "Digite seu e-mail"}
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="phone" className="font-medium">
              {t('phoneNumber') || "Telefone"}
            </Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('phonePlaceholder') || "Digite seu telefone"}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="company" className="font-medium">
                {t('company') || "Empresa"}
              </Label>
              <Input
                id="company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={t('companyPlaceholder') || "Digite sua empresa"}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="location" className="font-medium">
                {t('location') || "Localização"}
              </Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t('locationPlaceholder') || "Digite sua localização"}
              />
            </div>
          </div>
        </div>
        
        <DialogFooter className="sm:justify-between">
          <Button 
            type="button" 
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
          >
            {t('cancel') || "Cancelar"}
          </Button>
          <Button 
            type="button" 
            onClick={handleSubmit} 
            className="bg-primary text-white hover:bg-primary/90"
            disabled={isLoading}
          >
            {isLoading 
              ? (t('saving') || "Salvando...") 
              : (t('saveProfile') || "Salvar Perfil")
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default EditProfileDialog;