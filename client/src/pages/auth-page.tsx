import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useThemeContext } from '@/lib/ThemeContext';
import { VERSION } from '@/lib/version';
import LanguageSelector from '@/components/LanguageSelector';
import ApiOfflineMessage from '@/components/ApiOfflineMessage';
import { SafeStorage } from '@/lib/safeStorage';

// Definição dos banners rotativos com suporte a internacionalização
const BANNERS = [
  {
    id: "multichannel",
    bgColor: "bg-orange-500",
    image: "/assets/banner-multichannel.jpg",
    translations: {
      "pt-BR": {
        title: "Atendimento Multicanal",
        description: "Integre WhatsApp, Instagram e Facebook em uma única plataforma de atendimento."
      },
      "en-US": {
        title: "Multichannel Support",
        description: "Integrate WhatsApp, Instagram, and Facebook into a single service platform."
      },
      "es-ES": {
        title: "Soporte Multicanal",
        description: "Integre WhatsApp, Instagram y Facebook en una única plataforma de servicio."
      }
    }
  },
  {
    id: "productivity",
    bgColor: "bg-blue-600",
    image: "/assets/banner-productivity.jpg",
    translations: {
      "pt-BR": {
        title: "Comunicação Eficiente",
        description: "Organize seus atendimentos por tickets e aumente a produtividade da sua equipe."
      },
      "en-US": {
        title: "Efficient Communication",
        description: "Organize your support through tickets and increase your team's productivity."
      },
      "es-ES": {
        title: "Comunicación Eficiente",
        description: "Organice su atención por tickets y aumente la productividad de su equipo."
      }
    }
  },
  {
    id: "analytics",
    bgColor: "bg-purple-600",
    image: "/assets/banner-analytics.jpg",
    translations: {
      "pt-BR": {
        title: "Análise de Desempenho",
        description: "Acompanhe métricas de atendimento e melhore a experiência dos seus clientes."
      },
      "en-US": {
        title: "Performance Analytics",
        description: "Track service metrics and improve your customers' experience."
      },
      "es-ES": {
        title: "Análisis de Rendimiento",
        description: "Siga las métricas de servicio y mejore la experiencia de sus clientes."
      }
    }
  },
  {
    id: "automation",
    bgColor: "bg-teal-600",
    image: "/assets/banner-automation.jpg",
    translations: {
      "pt-BR": {
        title: "Mensagens Automatizadas",
        description: "Configure respostas automáticas e agilize o primeiro contato com seus clientes."
      },
      "en-US": {
        title: "Automated Messages",
        description: "Set up automatic responses and streamline first contact with your customers."
      },
      "es-ES": {
        title: "Mensajes Automatizados",
        description: "Configure respuestas automáticas y agilice el primer contacto con sus clientes."
      }
    }
  },
  {
    id: "tags",
    bgColor: "bg-rose-600",
    image: "/assets/banner-tags.jpg",
    translations: {
      "pt-BR": {
        title: "Categorize seus Contatos",
        description: "Use tags personalizadas para organizar e filtrar seus atendimentos de forma eficiente."
      },
      "en-US": {
        title: "Categorize your Contacts",
        description: "Use custom tags to organize and filter your customer service efficiently."
      },
      "es-ES": {
        title: "Categorice sus Contactos",
        description: "Use etiquetas personalizadas para organizar y filtrar su servicio de manera eficiente."
      }
    }
  }
];

// UI Components
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';

// Esquema de validação do formulário de login
const loginSchema = z.object({
  username: z.string().min(1, 'Nome de usuário é obrigatório'),
  password: z.string().min(1, 'Senha é obrigatória'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const AuthPage = () => {
  const [_, navigate] = useLocation();
  const { user, loginMutation } = useAuth();
  const { language } = useLanguageContext();
  const { setTheme } = useThemeContext();
  // Chave para identificar a versão dos termos (altere quando os termos mudarem)
  const TERMS_VERSION = "v1.0";
  const TERMS_STORAGE_KEY = `boltdesk_terms_accepted_${TERMS_VERSION}`;
  
  const [termsAccepted, setTermsAccepted] = useState(() => {
    // Carregar estado salvo dos termos do localStorage
    try {
      const savedTerms = SafeStorage.getItem(TERMS_STORAGE_KEY);
      return savedTerms === "true";
    } catch (error) {
      console.warn("Erro ao carregar termos do localStorage:", error);
      return false;
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isApiOffline, setIsApiOffline] = useState(false);
  
  // Seleciona um banner aleatório quando o componente é montado
  const [selectedBanner, setSelectedBanner] = useState(() => {
    const randomIndex = Math.floor(Math.random() * BANNERS.length);
    return BANNERS[randomIndex];
  });
  
  // Forçar o tema claro na página de login
  useEffect(() => {
    setTheme('light');
  }, [setTheme]);

  // Verifica se o IP está configurado no localStorage
  useEffect(() => {
    if (!SafeStorage.getItem("IP")) {
      SafeStorage.setItem("IP", window.location.hostname);
    }
  }, []);

  // Redirecionar se o usuário já estiver autenticado
  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  // Configuração do formulário de login
  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Função para lidar com envio do formulário de login
  const onLoginSubmit = (values: LoginFormValues) => {
    if (!termsAccepted) {
      // Mostrar erro se os termos não foram aceitos
      loginForm.setError("root", {
        type: "manual",
        message: txt.termsError
      });
      return;
    }
    
    setIsApiOffline(false); // Reset API offline state on new attempt
    loginMutation.mutate(values, {
      onSuccess: () => {
        navigate("/");
      },
      onError: (error) => {
        // Verificar se o erro sugere que a API do RuBOT está offline
        const errorMsg = error.message?.toLowerCase() || '';
        if (
          errorMsg.includes('serviço indisponível') || 
          errorMsg.includes('service unavailable') ||
          errorMsg.includes('falha na autenticação rubot') ||
          errorMsg.includes('401 unauthorized') ||
          errorMsg.includes('refused') ||
          errorMsg.includes('timeout') ||
          errorMsg.includes('network error')
        ) {
          setIsApiOffline(true);
        }
      }
    });
  };

  // Tradução dos textos com base no idioma selecionado
  const translations = {
    "pt-BR": {
      username: "Nome de usuário",
      password: "Senha",
      loginAction: "Entrar",
      loginTitle: "Acesse sua conta Boltdesk!",
      loginDescription: "Entre com suas credenciais para acessar o sistema",
      welcomeTitle: "Bem-vindo ao BoltDesk",
      welcomeDescription: "Sistema de atendimento multicanal com suporte a WhatsApp, Instagram e Facebook. Gerencie seus atendimentos de forma eficiente.",
      loading: "Carregando...",
      authError: "Erro de autenticação",
      authErrorDesc: "Verifique seus dados e tente novamente",
      rubotIntegration: "",
      termsAgree: "Concordo com os Termos de Uso e Política de Cookies",
      termsError: "Você precisa aceitar os termos para continuar",
      termsOfUse: "Termos de Uso",
      cookiePolicy: "Política de Cookies",
      copyright: "© 2025 BoltDesk - Desenvolvido por NL Soluções em TI. Todos os direitos reservados.",
      
      // Textos dos termos de uso
      termsReadCarefully: "Leia atentamente os termos e condições de uso.",
      termsSection1Title: "1. Termos",
      termsSection1Text: "Ao acessar e utilizar o BoltDesk, você concorda em cumprir e estar vinculado a estes Termos de Serviço. Se você não concorda com algum aspecto destes termos, não utilize nosso serviço.",
      termsSection2Title: "2. Uso do Serviço",
      termsSection2Text: "O BoltDesk é um sistema de atendimento multicanal que deve ser utilizado de acordo com todas as leis e regulamentos aplicáveis. O uso indevido resultará na suspensão ou encerramento da sua conta.",
      termsSection3Title: "3. Privacidade",
      termsSection3Text: "Sua privacidade é importante para nós. Consulte nossa Política de Privacidade para entender como coletamos, usamos e protegemos seus dados.",
      termsSection4Title: "4. Limitação de Responsabilidade",
      termsSection4Text: "O BoltDesk é fornecido \"como está\", sem garantias de qualquer tipo. Não nos responsabilizamos por danos diretos, indiretos, incidentais ou consequenciais resultantes do uso do serviço.",
      closeButton: "Fechar",
      
      // Textos da política de cookies
      cookiesPolicyDescription: "Informações sobre como utilizamos cookies em nosso site.",
      cookiesWhatAreTitle: "O que são cookies?",
      cookiesWhatAreText: "Cookies são pequenos arquivos de texto armazenados em seu dispositivo quando você visita um site. Eles são amplamente utilizados para fazer os sites funcionarem com mais eficiência e fornecer informações aos proprietários.",
      cookiesHowWeUseTitle: "Como utilizamos cookies",
      cookiesHowWeUseText: "O BoltDesk utiliza cookies para:",
      cookiesUsage1: "Lembrar suas preferências de idioma e tema",
      cookiesUsage2: "Manter sua sessão ativa",
      cookiesUsage3: "Compreender como você utiliza nosso serviço",
      cookiesUsage4: "Melhorar a segurança e desempenho",
      cookiesTypesTitle: "Tipos de cookies que utilizamos",
      cookiesTypeEssential: "Cookies essenciais: Necessários para o funcionamento do site",
      cookiesTypePreferences: "Cookies de preferências: Lembram suas escolhas para melhorar sua experiência",
      cookiesTypeAnalytics: "Cookies analíticos: Nos ajudam a entender como você usa o site"
    },
    "en-US": {
      username: "Username",
      password: "Password",
      loginAction: "Sign In",
      loginTitle: "Access your Boltdesk account",
      loginDescription: "Enter your credentials to access the system",
      welcomeTitle: "Welcome to BoltDesk",
      welcomeDescription: "Multichannel customer service system with support for WhatsApp, Instagram and Facebook. Manage your services efficiently.",
      loading: "Loading...",
      authError: "Authentication Error",
      authErrorDesc: "Please check your credentials and try again",
      rubotIntegration: "",
      termsAgree: "I agree to the Terms of Use and Cookie Policy",
      termsError: "You must agree to the terms to continue",
      termsOfUse: "Terms of Use",
      cookiePolicy: "Cookie Policy",
      copyright: "© 2025 BoltDesk - Developed by NL Soluções em TI. All rights reserved.",
      
      // Terms of use texts
      termsReadCarefully: "Please read the terms and conditions of use carefully.",
      termsSection1Title: "1. Terms",
      termsSection1Text: "By accessing and using BoltDesk, you agree to comply with and be bound by these Terms of Service. If you disagree with any aspect of these terms, do not use our service.",
      termsSection2Title: "2. Service Usage",
      termsSection2Text: "BoltDesk is a multichannel service system that must be used in accordance with all applicable laws and regulations. Misuse will result in suspension or termination of your account.",
      termsSection3Title: "3. Privacy",
      termsSection3Text: "Your privacy is important to us. Please refer to our Privacy Policy to understand how we collect, use, and protect your data.",
      termsSection4Title: "4. Limitation of Liability",
      termsSection4Text: "BoltDesk is provided \"as is\", without warranties of any kind. We are not responsible for direct, indirect, incidental, or consequential damages resulting from the use of the service.",
      closeButton: "Close",
      
      // Cookie policy texts
      cookiesPolicyDescription: "Information about how we use cookies on our site.",
      cookiesWhatAreTitle: "What are cookies?",
      cookiesWhatAreText: "Cookies are small text files stored on your device when you visit a website. They are widely used to make websites work more efficiently and provide information to owners.",
      cookiesHowWeUseTitle: "How we use cookies",
      cookiesHowWeUseText: "BoltDesk uses cookies to:",
      cookiesUsage1: "Remember your language and theme preferences",
      cookiesUsage2: "Keep your session active",
      cookiesUsage3: "Understand how you use our service",
      cookiesUsage4: "Improve security and performance",
      cookiesTypesTitle: "Types of cookies we use",
      cookiesTypeEssential: "Essential cookies: Necessary for the site to function",
      cookiesTypePreferences: "Preference cookies: Remember your choices to improve your experience",
      cookiesTypeAnalytics: "Analytics cookies: Help us understand how you use the site"
    },
    "es-ES": {
      username: "Nombre de usuario",
      password: "Contraseña",
      loginAction: "Entrar",
      loginTitle: "Accede a tu cuenta Boltdesk",
      loginDescription: "Ingresa tus credenciales para acceder al sistema",
      welcomeTitle: "Bienvenido a BoltDesk",
      welcomeDescription: "Sistema de atención al cliente multicanal con soporte para WhatsApp, Instagram y Facebook. Administre sus servicios de manera eficiente.",
      loading: "Cargando...",
      authError: "Error de autenticación",
      authErrorDesc: "Verifique sus credenciales e intente nuevamente",
      rubotIntegration: "",
      termsAgree: "Acepto los Términos de Uso y la Política de Cookies",
      termsError: "Debe aceptar los términos para continuar",
      termsOfUse: "Términos de Uso",
      cookiePolicy: "Política de Cookies",
      copyright: "© 2025 BoltDesk - Desarrollado por NL Soluções em TI. Todos los derechos reservados.",
      
      // Textos de términos de uso
      termsReadCarefully: "Lea atentamente los términos y condiciones de uso.",
      termsSection1Title: "1. Términos",
      termsSection1Text: "Al acceder y utilizar BoltDesk, acepta cumplir y estar sujeto a estos Términos de Servicio. Si no está de acuerdo con algún aspecto de estos términos, no utilice nuestro servicio.",
      termsSection2Title: "2. Uso del Servicio",
      termsSection2Text: "BoltDesk es un sistema de servicio multicanal que debe utilizarse de acuerdo con todas las leyes y regulaciones aplicables. El mal uso resultará en la suspensión o terminación de su cuenta.",
      termsSection3Title: "3. Privacidad",
      termsSection3Text: "Su privacidad es importante para nosotros. Consulte nuestra Política de Privacidad para comprender cómo recopilamos, usamos y protegemos sus datos.",
      termsSection4Title: "4. Limitación de Responsabilidad",
      termsSection4Text: "BoltDesk se proporciona \"tal cual\", sin garantías de ningún tipo. No somos responsables de daños directos, indirectos, incidentales o consecuentes que resulten del uso del servicio.",
      closeButton: "Cerrar",
      
      // Textos de política de cookies
      cookiesPolicyDescription: "Información sobre cómo utilizamos cookies en nuestro sitio.",
      cookiesWhatAreTitle: "¿Qué son las cookies?",
      cookiesWhatAreText: "Las cookies son pequeños archivos de texto almacenados en su dispositivo cuando visita un sitio web. Se utilizan ampliamente para hacer que los sitios web funcionen de manera más eficiente y proporcionar información a los propietarios.",
      cookiesHowWeUseTitle: "Cómo utilizamos las cookies",
      cookiesHowWeUseText: "BoltDesk utiliza cookies para:",
      cookiesUsage1: "Recordar sus preferencias de idioma y tema",
      cookiesUsage2: "Mantener su sesión activa",
      cookiesUsage3: "Comprender cómo utiliza nuestro servicio",
      cookiesUsage4: "Mejorar la seguridad y el rendimiento",
      cookiesTypesTitle: "Tipos de cookies que utilizamos",
      cookiesTypeEssential: "Cookies esenciales: Necesarias para el funcionamiento del sitio",
      cookiesTypePreferences: "Cookies de preferencias: Recuerdan sus elecciones para mejorar su experiencia",
      cookiesTypeAnalytics: "Cookies analíticas: Nos ayudan a entender cómo utiliza el sitio"
    }
  };

  // Selecionar o idioma atual
  const txt = translations[language as keyof typeof translations] || translations["en-US"];

  // Se a API estiver offline, mostrar a mensagem amigável
  if (isApiOffline) {
    return <ApiOfflineMessage />;
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Formulário de autenticação */}
      <div className="flex flex-col justify-center items-center p-6 w-full md:w-1/2">
        <div className="w-full max-w-md">
          <div className="flex justify-between items-center mb-8">
            <img 
              src="/assets/boltdesk-logo.png" 
              alt="BoltDesk" 
              className="h-12"
            />
            <div className="flex items-center">
              <LanguageSelector />
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{txt.loginTitle}</CardTitle>
              <CardDescription>{txt.loginDescription}</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Mensagem de erro de autenticação */}
              {loginMutation.isError && !isApiOffline && (
                <Alert variant="destructive" className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{txt.authError}</AlertTitle>
                  <AlertDescription>
                    {loginMutation.error?.message || txt.authErrorDesc}
                  </AlertDescription>
                </Alert>
              )}

              <Form {...loginForm}>
                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                  <FormField
                    control={loginForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{txt.username}</FormLabel>
                        <FormControl>
                          <Input placeholder="" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{txt.password}</FormLabel>
                        <div className="relative">
                          <FormControl>
                            <Input 
                              type={showPassword ? "text" : "password"} 
                              {...field} 
                            />
                          </FormControl>
                          <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {/* Checkbox para aceitar os termos */}
                  <div className="flex items-start space-x-2 mb-4">
                    <Checkbox 
                      id="terms" 
                      checked={termsAccepted}
                      onCheckedChange={(checked) => {
                        const isAccepted = checked === true;
                        setTermsAccepted(isAccepted);
                        
                        // Salvar estado dos termos no localStorage
                        try {
                          SafeStorage.setItem(TERMS_STORAGE_KEY, isAccepted.toString());
                        } catch (error) {
                          console.warn("Erro ao salvar termos no localStorage:", error);
                        }
                        
                        if (isAccepted) {
                          loginForm.clearErrors("root");
                        }
                      }}
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label
                        htmlFor="terms"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-1"
                      >
                        {txt.termsAgree}
                      </Label>
                      <div className="text-xs text-muted-foreground flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="link" className="h-auto p-0 text-xs">{txt.termsOfUse}</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>{txt.termsOfUse}</DialogTitle>
                              <DialogDescription>{txt.termsReadCarefully}</DialogDescription>
                            </DialogHeader>
                            <div className="py-4 px-2 max-h-[60vh] overflow-y-auto">
                              <h3 className="text-lg font-semibold mb-2">{txt.termsSection1Title}</h3>
                              <p className="mb-4">
                                {txt.termsSection1Text}
                              </p>
                              <h3 className="text-lg font-semibold mb-2">{txt.termsSection2Title}</h3>
                              <p className="mb-4">
                                {txt.termsSection2Text}
                              </p>
                              <h3 className="text-lg font-semibold mb-2">{txt.termsSection3Title}</h3>
                              <p className="mb-4">
                                {txt.termsSection3Text}
                              </p>
                              <h3 className="text-lg font-semibold mb-2">{txt.termsSection4Title}</h3>
                              <p className="mb-4">
                                {txt.termsSection4Text}
                              </p>
                            </div>
                            <DialogFooter>
                              <DialogClose asChild>
                                <Button>{txt.closeButton}</Button>
                              </DialogClose>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        
                        <span>•</span>
                        
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="link" className="h-auto p-0 text-xs">{txt.cookiePolicy}</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>{txt.cookiePolicy}</DialogTitle>
                              <DialogDescription>{txt.cookiesPolicyDescription}</DialogDescription>
                            </DialogHeader>
                            <div className="py-4 px-2 max-h-[60vh] overflow-y-auto">
                              <h3 className="text-lg font-semibold mb-2">{txt.cookiesWhatAreTitle}</h3>
                              <p className="mb-4">
                                {txt.cookiesWhatAreText}
                              </p>
                              <h3 className="text-lg font-semibold mb-2">{txt.cookiesHowWeUseTitle}</h3>
                              <div className="mb-4">
                                <p className="mb-2">{txt.cookiesHowWeUseText}</p>
                                <ul className="list-disc pl-5 mt-2">
                                  <li>{txt.cookiesUsage1}</li>
                                  <li>{txt.cookiesUsage2}</li>
                                  <li>{txt.cookiesUsage3}</li>
                                  <li>{txt.cookiesUsage4}</li>
                                </ul>
                              </div>
                              <h3 className="text-lg font-semibold mb-2">{txt.cookiesTypesTitle}</h3>
                              <div className="mb-4">
                                <ul className="list-disc pl-5">
                                  <li>{txt.cookiesTypeEssential}</li>
                                  <li>{txt.cookiesTypePreferences}</li>
                                  <li>{txt.cookiesTypeAnalytics}</li>
                                </ul>
                              </div>
                            </div>
                            <DialogFooter>
                              <DialogClose asChild>
                                <Button>{txt.closeButton}</Button>
                              </DialogClose>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  </div>

                  {/* Erro de termos não aceitos */}
                  {loginForm.formState.errors.root && (
                    <p className="text-sm font-medium text-destructive mb-4">
                      {loginForm.formState.errors.root.message}
                    </p>
                  )}

                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? txt.loading : txt.loginAction}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Rodapé com copyright e versão */}
          <div className="mt-8 text-center text-xs text-muted-foreground">
            {txt.copyright}
            <div className="mt-2">
              v{VERSION}
            </div>
          </div>
        </div>
      </div>

      {/* Banner lateral / Descrição (visível apenas em telas médias e grandes) */}
      <div 
        className={`hidden md:flex md:w-1/2 ${selectedBanner.bgColor} text-white p-10 flex-col justify-center items-center relative overflow-hidden transition-all duration-500`}
        style={{
          backgroundImage: selectedBanner.image ? `url(${selectedBanner.image})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Gradiente de sobreposição para garantir legibilidade do texto */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent z-0"></div>
        
        <div className="max-w-md flex flex-col gap-6 z-10 relative">
          <h1 className="text-4xl font-bold">
            {selectedBanner.translations[language as keyof typeof selectedBanner.translations]?.title || 
             selectedBanner.translations["en-US"].title}
          </h1>
          <p className="text-xl">
            {selectedBanner.translations[language as keyof typeof selectedBanner.translations]?.description || 
             selectedBanner.translations["en-US"].description}
          </p>
          <div className="flex flex-wrap gap-4 mt-6">
            <a 
              href="https://www.instagram.com/boltdesk/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-white/10 p-3 rounded-lg hover:bg-white/20 transition-all"
              title="Siga-nos no Instagram"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
                <path d="M17 2H7C4.23858 2 2 4.23858 2 7V17C2 19.7614 4.23858 22 7 22H17C19.7614 22 22 19.7614 22 17V7C22 4.23858 19.7614 2 17 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M16 11.37C16.1234 12.2022 15.9813 13.0522 15.5938 13.799C15.2063 14.5458 14.5932 15.1514 13.8416 15.5297C13.0901 15.9079 12.2385 16.0396 11.4078 15.9059C10.5771 15.7723 9.80977 15.3801 9.21485 14.7852C8.61993 14.1902 8.22774 13.4229 8.09408 12.5922C7.96042 11.7615 8.09208 10.9099 8.47034 10.1584C8.8486 9.40685 9.4542 8.79374 10.201 8.40624C10.9478 8.01874 11.7978 7.87658 12.63 8C13.4789 8.12588 14.2649 8.52146 14.8717 9.12831C15.4785 9.73515 15.8741 10.5211 16 11.37Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M17.5 6.5H17.51" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
            <a 
              href="https://api.whatsapp.com/send?phone=5511993368925" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-white/10 p-3 rounded-lg hover:bg-white/20 transition-all"
              title="Fale conosco no WhatsApp"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
                <path d="M21 11.5C21.0034 12.8199 20.6951 14.1219 20.1 15.3C19.3944 16.7118 18.3098 17.8992 16.9674 18.7293C15.6251 19.5594 14.0782 19.9994 12.5 20C11.1801 20.0035 9.87812 19.6951 8.7 19.1L3 21L4.9 15.3C4.30493 14.1219 3.99656 12.8199 4 11.5C4.00061 9.92179 4.44061 8.37488 5.27072 7.03258C6.10083 5.69028 7.28825 4.6056 8.7 3.90003C9.87812 3.30496 11.1801 2.99659 12.5 3.00003H13C15.0843 3.11502 17.053 3.99479 18.5291 5.47089C20.0052 6.94699 20.885 8.91568 21 11V11.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
            <a 
              href="https://www.facebook.com/Boltdesk.brasil" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-white/10 p-3 rounded-lg hover:bg-white/20 transition-all"
              title="Visite nossa página no Facebook"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
                <path d="M18 2H15C13.9391 2 12.9217 2.42143 12.1716 3.17157C11.4214 3.92172 11 4.93913 11 6V8H8V11H11V19H14V11H17L18 8H14V6C14 5.73478 14.1054 5.48043 14.2929 5.29289C14.4804 5.10536 14.7348 5 15 5H18V2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;