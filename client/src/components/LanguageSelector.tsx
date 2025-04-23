import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Globe, Check } from "lucide-react";
import { useLanguageContext } from "../lib/LanguageContext";
import { Language } from "./AppSettings";

interface LanguageOption {
  id: Language;
  name: string;
  flag: string;
}

const LanguageSelector = () => {
  const { language, setLanguage } = useLanguageContext();
  
  const languages: LanguageOption[] = [
    { id: 'pt-BR', name: 'Português', flag: '🇧🇷' },
    { id: 'en-US', name: 'English', flag: '🇺🇸' },
    { id: 'es-ES', name: 'Español', flag: '🇪🇸' },
  ];
  
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="rounded-full h-8 w-8 p-0"
          aria-label="Mudar idioma"
        >
          <Globe className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-2">
        <div className="space-y-2">
          <div className="grid gap-1">
            {languages.map((lang) => (
              <Button
                key={lang.id}
                variant={language === lang.id ? "default" : "ghost"}
                className="w-full justify-start h-8 px-2"
                onClick={() => setLanguage(lang.id)}
              >
                <span className="mr-2">{lang.flag}</span>
                {lang.name}
                {language === lang.id && <Check className="ml-auto h-3 w-3" />}
              </Button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default LanguageSelector;