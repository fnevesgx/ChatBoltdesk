import { useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLanguageContext } from '@/lib/LanguageContext';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Bold, Italic, Underline, Smile, File, ChevronDown } from 'lucide-react';

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Interface para os países
interface Country {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
}

// Lista de países com códigos de discagem
const countries: Country[] = [
  { code: 'BR', name: 'Brasil', dialCode: '+55', flag: '🇧🇷' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸' },
  { code: 'ES', name: 'España', dialCode: '+34', flag: '🇪🇸' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹' },
  { code: 'MX', name: 'México', dialCode: '+52', flag: '🇲🇽' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦' },
  { code: 'AR', name: 'Argentina', dialCode: '+54', flag: '🇦🇷' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧' },
  { code: 'IT', name: 'Italia', dialCode: '+39', flag: '🇮🇹' },
  { code: 'DE', name: 'Deutschland', dialCode: '+49', flag: '🇩🇪' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵' },
  { code: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳' },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺' },
];

export function FeedbackDialog({ open, onOpenChange }: FeedbackDialogProps) {
  const { toast } = useToast();
  const { t } = useLanguageContext();
  const [feedback, setFeedback] = useState('');
  const [subject, setSubject] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(countries[0]);
  const [characterCount, setCharacterCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const MAX_CHARACTERS = 255;
  
  const handleFeedbackChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    if (text.length <= MAX_CHARACTERS) {
      setFeedback(text);
      setCharacterCount(text.length);
    }
  };
  
  const handleFileButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      toast({
        title: "Arquivo selecionado",
        description: `${files[0].name} foi adicionado ao seu feedback.`,
      });
    }
  };
  
  const handleSubmit = () => {
    if (!subject) {
      toast({
        title: "Erro ao enviar feedback",
        description: "Por favor, selecione um assunto.",
        variant: "destructive",
      });
      return;
    }
    
    if (!feedback.trim()) {
      toast({
        title: "Erro ao enviar feedback",
        description: "Por favor, digite sua sugestão ou comentário.",
        variant: "destructive",
      });
      return;
    }
    
    // Aqui seria implementada a lógica para enviar o feedback
    console.log("Enviando feedback:", { subject, feedback, phoneNumber });
    
    toast({
      title: "Feedback enviado",
      description: "Agradecemos seu comentário, ele é muito importante para melhorarmos!",
    });
    
    // Limpar o formulário
    setFeedback('');
    setSubject('');
    setPhoneNumber('');
    setCharacterCount(0);
    
    // Fechar o diálogo
    onOpenChange(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md md:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {t('howToImprove') || "Como podemos melhorar?"}
          </DialogTitle>
          <DialogDescription className="text-base">
            {t('feedbackDescription') || "Descreva abaixo as suas sugestões de melhoria."}
            <br />
            {t('forSpecificProblems') || "Se precisar resolver um problema específico, acesse a "}
            <a href="#" className="text-blue-600 hover:underline">
              {t('helpCenter') || "Central de Ajuda"}
            </a>
            {" "}
            {t('orContact') || "ou entre em contato com o nosso "}
            <a href="#" className="text-blue-600 hover:underline">
              {t('support') || "Suporte"}
            </a>
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="subject" className="font-medium">
              {t('subject') || "Assunto"} <span className="text-red-500">*</span>
            </Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger>
                <SelectValue placeholder={t('selectSubject') || "Selecione..."} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="suggestion">
                  {t('suggestion') || "Sugestão de melhoria"}
                </SelectItem>
                <SelectItem value="bug">
                  {t('bug') || "Problema técnico"}
                </SelectItem>
                <SelectItem value="complaint">
                  {t('complaint') || "Reclamação"}
                </SelectItem>
                <SelectItem value="compliment">
                  {t('compliment') || "Elogio"}
                </SelectItem>
                <SelectItem value="other">
                  {t('other') || "Outro"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="feedback" className="font-medium flex justify-between">
              <div>
                {t('suggestion') || "Sugestão"} <span className="text-red-500">*</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {characterCount}/{MAX_CHARACTERS}
              </div>
            </Label>
            <div className="rounded-md border border-input">
              <Textarea
                id="feedback"
                value={feedback}
                onChange={handleFeedbackChange}
                placeholder={t('feedbackPlaceholder') || "Nos dê o seu feedback, por favor."}
                className="resize-none min-h-[150px] border-0 focus-visible:ring-0"
              />
              <div className="border-t flex items-center gap-1 px-3 py-1.5">
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  <Bold className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  <Italic className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  <Underline className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  <Smile className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="phone" className="font-medium">
              {t('contactPhone') || "Telefone de contato"}
            </Label>
            <div className="flex">
              <div className="relative">
                <Select 
                  value={selectedCountry.code} 
                  onValueChange={(value) => {
                    const country = countries.find(c => c.code === value);
                    if (country) setSelectedCountry(country);
                  }}
                >
                  <SelectTrigger className="w-[120px] rounded-r-none border-r-0 flex items-center gap-1">
                    <div className="flex items-center">
                      <span className="mr-1">{selectedCountry.flag}</span>
                      <span>{selectedCountry.dialCode}</span>
                    </div>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[280px]">
                    {countries.map((country) => (
                      <SelectItem key={country.code} value={country.code} className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <span>{country.flag}</span>
                          <span>{country.name}</span>
                          <span className="text-muted-foreground text-xs">{country.dialCode}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Input
                id="phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="rounded-l-none flex-1"
                placeholder={t('contactPhonePlaceholder') || "Informe o número de telefone"}
              />
            </div>
          </div>
          
          <div>
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              accept="image/*,video/*"
              onChange={handleFileChange}
            />
            <Button 
              variant="outline" 
              type="button" 
              onClick={handleFileButtonClick}
              className="text-blue-600 flex items-center gap-2"
            >
              <File className="h-4 w-4" />
              {t('addMediaFile') || "Adicione um vídeo ou uma captura de tela"}
            </Button>
          </div>
        </div>
        
        <DialogFooter className="sm:justify-between">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {t('cancel') || "Cancelar"}
            </Button>
          </DialogClose>
          <Button type="button" onClick={handleSubmit} className="bg-blue-50 text-blue-600 hover:bg-blue-100">
            {t('sendComment') || "Enviar comentário"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default FeedbackDialog;