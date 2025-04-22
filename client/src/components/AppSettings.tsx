import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sun, Moon, Globe, Check } from "lucide-react";
import { useLanguageContext } from "../lib/LanguageContext";
import { useThemeContext } from "../lib/ThemeContext";

export type Language = 'pt-BR' | 'en-US' | 'es-ES';

interface LanguageOption {
  id: Language;
  name: string;
  flag: string;
}

const AppSettings = () => {
  const { theme, setTheme } = useThemeContext();
  const { language, setLanguage, t } = useLanguageContext();
  
  const languages: LanguageOption[] = [
    { id: 'pt-BR', name: 'Português', flag: '🇧🇷' },
    { id: 'en-US', name: 'English', flag: '🇺🇸' },
    { id: 'es-ES', name: 'Español', flag: '🇪🇸' },
  ];
  
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="rounded-full">
          <Globe className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <Tabs defaultValue="language">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="language">{t('language')}</TabsTrigger>
            <TabsTrigger value="theme">{t('theme')}</TabsTrigger>
          </TabsList>
          
          <TabsContent value="language" className="mt-4">
            <div className="space-y-2">
              <h4 className="font-medium text-sm">{t('selectLanguage')}</h4>
              <div className="grid gap-2">
                {languages.map((lang) => (
                  <Button
                    key={lang.id}
                    variant={language === lang.id ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => setLanguage(lang.id)}
                  >
                    <span className="mr-2">{lang.flag}</span>
                    {lang.name}
                    {language === lang.id && <Check className="ml-auto h-4 w-4" />}
                  </Button>
                ))}
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="theme" className="mt-4">
            <div className="space-y-2">
              <h4 className="font-medium text-sm">{t('selectTheme')}</h4>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={theme === "light" ? "default" : "outline"}
                  className="w-full justify-center"
                  onClick={() => setTheme("light")}
                >
                  <Sun className="mr-2 h-4 w-4" />
                  {t('lightTheme')}
                </Button>
                <Button
                  variant={theme === "dark" ? "default" : "outline"}
                  className="w-full justify-center"
                  onClick={() => setTheme("dark")}
                >
                  <Moon className="mr-2 h-4 w-4" />
                  {t('darkTheme')}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </PopoverContent>
    </Popover>
  );
};

export default AppSettings;