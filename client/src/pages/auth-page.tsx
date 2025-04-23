import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useThemeContext } from '@/lib/ThemeContext';
import LanguageSelector from '@/components/LanguageSelector';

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
import { AlertCircle } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogFooter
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
  const [termsAccepted, setTermsAccepted] = useState(false);
  
  // Forçar o tema claro na página de login
  useEffect(() => {
    setTheme('light');
  }, [setTheme]);

  // Verifica se o IP está configurado no localStorage
  useEffect(() => {
    if (!localStorage.getItem("IP")) {
      localStorage.setItem("IP", window.location.hostname);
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
    
    loginMutation.mutate(values, {
      onSuccess: () => {
        navigate("/");
      },
    });
  };

  // Tradução dos textos com base no idioma selecionado
  const translations = {
    "pt-BR": {
      username: "Nome de usuário",
      password: "Senha",
      loginAction: "Entrar",
      loginTitle: "Acesse sua conta RuBOT",
      loginDescription: "Entre com suas credenciais para acessar o sistema",
      welcomeTitle: "Bem-vindo ao BoltDesk",
      welcomeDescription: "Sistema de atendimento multicanal com suporte a WhatsApp, Instagram e Facebook. Gerencie seus atendimentos de forma eficiente.",
      loading: "Carregando...",
      authError: "Erro de autenticação",
      authErrorDesc: "Verifique seus dados e tente novamente",
      rubotIntegration: "Integrado com RuBOT API",
      termsAgree: "Concordo com os Termos de Uso e Política de Cookies",
      termsError: "Você precisa aceitar os termos para continuar",
      termsOfUse: "Termos de Uso",
      cookiePolicy: "Política de Cookies",
      copyright: "© 2025 BoltDesk - Desenvolvido por NL Soluções em TI. Todos os direitos reservados."
    },
    "en-US": {
      username: "Username",
      password: "Password",
      loginAction: "Sign In",
      loginTitle: "Access your RuBOT account",
      loginDescription: "Enter your credentials to access the system",
      welcomeTitle: "Welcome to BoltDesk",
      welcomeDescription: "Multichannel customer service system with support for WhatsApp, Instagram and Facebook. Manage your services efficiently.",
      loading: "Loading...",
      authError: "Authentication Error",
      authErrorDesc: "Please check your credentials and try again",
      rubotIntegration: "Integrated with RuBOT API",
      termsAgree: "I agree to the Terms of Use and Cookie Policy",
      termsError: "You must agree to the terms to continue",
      termsOfUse: "Terms of Use",
      cookiePolicy: "Cookie Policy",
      copyright: "© 2025 BoltDesk - Developed by NL Soluções em TI. All rights reserved."
    },
    "es-ES": {
      username: "Nombre de usuario",
      password: "Contraseña",
      loginAction: "Entrar",
      loginTitle: "Accede a tu cuenta RuBOT",
      loginDescription: "Ingresa tus credenciales para acceder al sistema",
      welcomeTitle: "Bienvenido a BoltDesk",
      welcomeDescription: "Sistema de atención al cliente multicanal con soporte para WhatsApp, Instagram y Facebook. Administre sus servicios de manera eficiente.",
      loading: "Cargando...",
      authError: "Error de autenticación",
      authErrorDesc: "Verifique sus credenciales e intente nuevamente",
      rubotIntegration: "Integrado con la API de RuBOT",
      termsAgree: "Acepto los Términos de Uso y la Política de Cookies",
      termsError: "Debe aceptar los términos para continuar",
      termsOfUse: "Términos de Uso",
      cookiePolicy: "Política de Cookies",
      copyright: "© 2025 BoltDesk - Desarrollado por NL Soluções em TI. Todos los derechos reservados."
    }
  };

  // Selecionar o idioma atual
  const txt = translations[language as keyof typeof translations] || translations["en-US"];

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
              {loginMutation.isError && (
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
                          <Input placeholder="john.doe" {...field} />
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
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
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
                        setTermsAccepted(checked === true);
                        if (checked === true) {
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
                              <DialogDescription>Leia atentamente os termos e condições de uso.</DialogDescription>
                            </DialogHeader>
                            <div className="py-4 px-2 max-h-[60vh] overflow-y-auto">
                              <h3 className="text-lg font-semibold mb-2">1. Termos</h3>
                              <p className="mb-4">
                                Ao acessar e utilizar o BoltDesk, você concorda em cumprir e estar vinculado a estes Termos de Serviço. Se você não concorda com algum aspecto destes termos, não utilize nosso serviço.
                              </p>
                              <h3 className="text-lg font-semibold mb-2">2. Uso do Serviço</h3>
                              <p className="mb-4">
                                O BoltDesk é um sistema de atendimento multicanal que deve ser utilizado de acordo com todas as leis e regulamentos aplicáveis. O uso indevido resultará na suspensão ou encerramento da sua conta.
                              </p>
                              <h3 className="text-lg font-semibold mb-2">3. Privacidade</h3>
                              <p className="mb-4">
                                Sua privacidade é importante para nós. Consulte nossa Política de Privacidade para entender como coletamos, usamos e protegemos seus dados.
                              </p>
                              <h3 className="text-lg font-semibold mb-2">4. Limitação de Responsabilidade</h3>
                              <p className="mb-4">
                                O BoltDesk é fornecido "como está", sem garantias de qualquer tipo. Não nos responsabilizamos por danos diretos, indiretos, incidentais ou consequenciais resultantes do uso do serviço.
                              </p>
                            </div>
                            <DialogFooter>
                              <Button onClick={(e) => {
                                // Encontra o Dialog mais próximo e fecha ele
                                const dialogContent = e.currentTarget.closest('[role="dialog"]');
                                const closeButton = dialogContent?.querySelector('button[aria-label="Close"]');
                                if (closeButton) {
                                  (closeButton as HTMLButtonElement).click();
                                }
                              }}>Fechar</Button>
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
                              <DialogDescription>Informações sobre como utilizamos cookies em nosso site.</DialogDescription>
                            </DialogHeader>
                            <div className="py-4 px-2 max-h-[60vh] overflow-y-auto">
                              <h3 className="text-lg font-semibold mb-2">O que são cookies?</h3>
                              <p className="mb-4">
                                Cookies são pequenos arquivos de texto armazenados em seu dispositivo quando você visita um site. Eles são amplamente utilizados para fazer os sites funcionarem com mais eficiência e fornecer informações aos proprietários.
                              </p>
                              <h3 className="text-lg font-semibold mb-2">Como utilizamos cookies</h3>
                              <div className="mb-4">
                                <p className="mb-2">O BoltDesk utiliza cookies para:</p>
                                <ul className="list-disc pl-5 mt-2">
                                  <li>Lembrar suas preferências de idioma e tema</li>
                                  <li>Manter sua sessão ativa</li>
                                  <li>Compreender como você utiliza nosso serviço</li>
                                  <li>Melhorar a segurança e desempenho</li>
                                </ul>
                              </div>
                              <h3 className="text-lg font-semibold mb-2">Tipos de cookies que utilizamos</h3>
                              <div className="mb-4">
                                <ul className="list-disc pl-5">
                                  <li><strong>Cookies essenciais:</strong> Necessários para o funcionamento do site</li>
                                  <li><strong>Cookies de preferências:</strong> Lembram suas escolhas para melhorar sua experiência</li>
                                  <li><strong>Cookies analíticos:</strong> Nos ajudam a entender como você usa o site</li>
                                </ul>
                              </div>
                            </div>
                            <DialogFooter>
                              <Button onClick={(e) => {
                                // Encontra o Dialog mais próximo e fecha ele
                                const dialogContent = e.currentTarget.closest('[role="dialog"]');
                                const closeButton = dialogContent?.querySelector('button[aria-label="Close"]');
                                if (closeButton) {
                                  (closeButton as HTMLButtonElement).click();
                                }
                              }}>Fechar</Button>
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

          {/* Rodapé com copyright */}
          <div className="mt-8 text-center text-xs text-muted-foreground">
            {txt.copyright}
          </div>
        </div>
      </div>

      {/* Imagem lateral / Descrição (visível apenas em telas médias e grandes) */}
      <div className="hidden md:flex md:w-1/2 bg-orange-500 text-white p-10 flex-col justify-center items-center">
        <div className="max-w-md flex flex-col gap-6">
          <h1 className="text-4xl font-bold">{txt.welcomeTitle}</h1>
          <p className="text-xl">{txt.welcomeDescription}</p>
          <div className="flex flex-wrap gap-4 mt-6">
            <div className="bg-white/10 p-3 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
                <path d="M17 2H7C4.23858 2 2 4.23858 2 7V17C2 19.7614 4.23858 22 7 22H17C19.7614 22 22 19.7614 22 17V7C22 4.23858 19.7614 2 17 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M16 11.37C16.1234 12.2022 15.9813 13.0522 15.5938 13.799C15.2063 14.5458 14.5932 15.1514 13.8416 15.5297C13.0901 15.9079 12.2385 16.0396 11.4078 15.9059C10.5771 15.7723 9.80977 15.3801 9.21485 14.7852C8.61993 14.1902 8.22774 13.4229 8.09408 12.5922C7.96042 11.7615 8.09208 10.9099 8.47034 10.1584C8.8486 9.40685 9.4542 8.79374 10.201 8.40624C10.9478 8.01874 11.7978 7.87658 12.63 8C13.4789 8.12588 14.2649 8.52146 14.8717 9.12831C15.4785 9.73515 15.8741 10.5211 16 11.37Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M17.5 6.5H17.51" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="bg-white/10 p-3 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
                <path d="M21 11.5C21.0034 12.8199 20.6951 14.1219 20.1 15.3C19.3944 16.7118 18.3098 17.8992 16.9674 18.7293C15.6251 19.5594 14.0782 19.9994 12.5 20C11.1801 20.0035 9.87812 19.6951 8.7 19.1L3 21L4.9 15.3C4.30493 14.1219 3.99656 12.8199 4 11.5C4.00061 9.92179 4.44061 8.37488 5.27072 7.03258C6.10083 5.69028 7.28825 4.6056 8.7 3.90003C9.87812 3.30496 11.1801 2.99659 12.5 3.00003H13C15.0843 3.11502 17.053 3.99479 18.5291 5.47089C20.0052 6.94699 20.885 8.91568 21 11V11.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="bg-white/10 p-3 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-white">
                <path d="M18 2H15C13.9391 2 12.9217 2.42143 12.1716 3.17157C11.4214 3.92172 11 4.93913 11 6V8H8V11H11V19H14V11H17L18 8H14V6C14 5.73478 14.1054 5.48043 14.2929 5.29289C14.4804 5.10536 14.7348 5 15 5H18V2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;