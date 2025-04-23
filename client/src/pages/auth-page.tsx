import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';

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
    }
  };

  // Selecionar o idioma atual
  const txt = translations[language as keyof typeof translations] || translations["en-US"];

  return (
    <div className="flex min-h-screen bg-background">
      {/* Formulário de autenticação */}
      <div className="flex flex-col justify-center items-center p-6 w-full md:w-1/2">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-8">
            <img 
              src="/assets/boltdesk-logo.png" 
              alt="BoltDesk" 
              className="h-12"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{txt.loginTitle}</CardTitle>
              <CardDescription>{txt.loginDescription}</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Indicador de integração com RuBOT */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4 bg-muted/50 p-2 rounded">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z"></path>
                  <path d="M12 6v6l4 2"></path>
                </svg>
                <span>{txt.rubotIntegration}</span>
              </div>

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
        </div>
      </div>

      {/* Imagem lateral / Descrição (visível apenas em telas médias e grandes) */}
      <div className="hidden md:flex md:w-1/2 bg-primary text-primary-foreground p-10 flex-col justify-center items-center">
        <div className="max-w-md flex flex-col gap-6">
          <h1 className="text-4xl font-bold">{txt.welcomeTitle}</h1>
          <p className="text-xl">{txt.welcomeDescription}</p>
          <div className="flex flex-wrap gap-4 mt-6">
            <div className="bg-primary-foreground/10 p-3 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary-foreground">
                <path d="M17 2H7C4.23858 2 2 4.23858 2 7V17C2 19.7614 4.23858 22 7 22H17C19.7614 22 22 19.7614 22 17V7C22 4.23858 19.7614 2 17 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M16 11.37C16.1234 12.2022 15.9813 13.0522 15.5938 13.799C15.2063 14.5458 14.5932 15.1514 13.8416 15.5297C13.0901 15.9079 12.2385 16.0396 11.4078 15.9059C10.5771 15.7723 9.80977 15.3801 9.21485 14.7852C8.61993 14.1902 8.22774 13.4229 8.09408 12.5922C7.96042 11.7615 8.09208 10.9099 8.47034 10.1584C8.8486 9.40685 9.4542 8.79374 10.201 8.40624C10.9478 8.01874 11.7978 7.87658 12.63 8C13.4789 8.12588 14.2649 8.52146 14.8717 9.12831C15.4785 9.73515 15.8741 10.5211 16 11.37Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M17.5 6.5H17.51" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="bg-primary-foreground/10 p-3 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary-foreground">
                <path d="M21 11.5C21.0034 12.8199 20.6951 14.1219 20.1 15.3C19.3944 16.7118 18.3098 17.8992 16.9674 18.7293C15.6251 19.5594 14.0782 19.9994 12.5 20C11.1801 20.0035 9.87812 19.6951 8.7 19.1L3 21L4.9 15.3C4.30493 14.1219 3.99656 12.8199 4 11.5C4.00061 9.92179 4.44061 8.37488 5.27072 7.03258C6.10083 5.69028 7.28825 4.6056 8.7 3.90003C9.87812 3.30496 11.1801 2.99659 12.5 3.00003H13C15.0843 3.11502 17.053 3.99479 18.5291 5.47089C20.0052 6.94699 20.885 8.91568 21 11V11.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="bg-primary-foreground/10 p-3 rounded-lg">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary-foreground">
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