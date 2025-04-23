import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';
import { useThemeContext } from '@/lib/ThemeContext';

// Importe componentes do shadcn
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';

// Importe ícones
import { LockIcon, MailIcon, MoonIcon, SunIcon, Loader2 } from 'lucide-react';

// Esquemas de validação
const loginSchema = z.object({
  username: z.string().min(3, "Nome de usuário deve ter pelo menos 3 caracteres"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
});

const registerSchema = z.object({
  username: z.string().min(3, "Nome de usuário deve ter pelo menos 3 caracteres"),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres"),
  fullName: z.string().min(3, "Nome completo deve ter pelo menos 3 caracteres"),
});

const AuthPage = () => {
  const [activeTab, setActiveTab] = useState<string>('login');
  const [_, navigate] = useLocation();
  const { language, setLanguage } = useLanguageContext();
  const { theme, setTheme } = useThemeContext();
  const { user, isLoading, loginMutation, registerMutation } = useAuth();

  // Formulário de login
  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: ''
    }
  });

  // Formulário de registro
  const registerForm = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      password: '',
      fullName: ''
    }
  });

  // Se o usuário já estiver autenticado, redirecionar para a página inicial
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  // Manipulador de envio do formulário de login
  const handleLoginSubmit = loginForm.handleSubmit(async (data) => {
    await loginMutation.mutateAsync(data);
  });

  // Manipulador de envio do formulário de registro
  const handleRegisterSubmit = registerForm.handleSubmit(async (data) => {
    await registerMutation.mutateAsync({
      ...data,
      avatar: null,
      status: 'Active',
      phone: null,
      email: null,
      company: null,
      location: null,
      source: 'application',
      enableAudioTranscription: false,
      clientSettings: '{}'
    });
  });

  // Traduções
  const translations = {
    'pt-BR': {
      login: 'Entrar',
      register: 'Registrar',
      username: 'Nome de usuário',
      password: 'Senha',
      fullName: 'Nome completo',
      loginBtn: 'Entrar',
      registerBtn: 'Criar conta',
      welcomeTitle: 'Bem-vindo ao Boltdesk',
      welcomeSubtitle: 'A ferramenta de chat para atendimento ao cliente',
      welcomeDesc: 'Gerencie contatos, organize em categorias e etiquetas, envie mensagens de texto, áudio e imagem, tudo com uma interface moderna e intuitiva.',
      darkMode: 'Modo escuro',
      language: 'Idioma',
      portuguese: 'Português',
      english: 'Inglês',
      spanish: 'Espanhol',
    },
    'en-US': {
      login: 'Login',
      register: 'Register',
      username: 'Username',
      password: 'Password',
      fullName: 'Full name',
      loginBtn: 'Sign in',
      registerBtn: 'Create account',
      welcomeTitle: 'Welcome to Boltdesk',
      welcomeSubtitle: 'The chat tool for customer service',
      welcomeDesc: 'Manage contacts, organize in categories and tags, send text, audio and image messages, all with a modern and intuitive interface.',
      darkMode: 'Dark mode',
      language: 'Language',
      portuguese: 'Portuguese',
      english: 'English',
      spanish: 'Spanish',
    },
    'es-ES': {
      login: 'Iniciar sesión',
      register: 'Registrarse',
      username: 'Nombre de usuario',
      password: 'Contraseña',
      fullName: 'Nombre completo',
      loginBtn: 'Iniciar sesión',
      registerBtn: 'Crear cuenta',
      welcomeTitle: 'Bienvenido a Boltdesk',
      welcomeSubtitle: 'La herramienta de chat para servicio al cliente',
      welcomeDesc: 'Gestiona contactos, organiza en categorías y etiquetas, envía mensajes de texto, audio e imagen, todo con una interfaz moderna e intuitiva.',
      darkMode: 'Modo oscuro',
      language: 'Idioma',
      portuguese: 'Portugués',
      english: 'Inglés',
      spanish: 'Español',
    }
  };

  const t = translations[language];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Formulário */}
      <div className="w-full md:w-1/2 p-6 md:p-10 flex flex-col">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-primary">Boltdesk</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <SunIcon className="h-4 w-4" />
              <Switch 
                checked={theme === 'dark'} 
                onCheckedChange={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
              />
              <MoonIcon className="h-4 w-4" />
            </div>
            
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-background border border-input rounded-md px-2 py-1 text-sm"
            >
              <option value="pt-BR">{t.portuguese}</option>
              <option value="en-US">{t.english}</option>
              <option value="es-ES">{t.spanish}</option>
            </select>
          </div>
        </div>
        
        <div className="flex-grow flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>{activeTab === 'login' ? t.login : t.register}</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="w-full mb-6">
                  <TabsTrigger value="login" className="flex-1">{t.login}</TabsTrigger>
                  <TabsTrigger value="register" className="flex-1">{t.register}</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="mt-0">
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-username">{t.username}</Label>
                      <div className="relative">
                        <Input 
                          id="login-username"
                          type="text"
                          {...loginForm.register('username')}
                          className="pl-10"
                        />
                        <MailIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      </div>
                      {loginForm.formState.errors.username && (
                        <p className="text-sm text-destructive">{loginForm.formState.errors.username.message}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="login-password">{t.password}</Label>
                      <div className="relative">
                        <Input 
                          id="login-password"
                          type="password"
                          {...loginForm.register('password')}
                          className="pl-10"
                        />
                        <LockIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      </div>
                      {loginForm.formState.errors.password && (
                        <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                      )}
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      {t.loginBtn}
                    </Button>
                  </form>
                </TabsContent>
                
                <TabsContent value="register" className="mt-0">
                  <form onSubmit={handleRegisterSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="register-fullname">{t.fullName}</Label>
                      <Input 
                        id="register-fullname"
                        type="text"
                        {...registerForm.register('fullName')}
                      />
                      {registerForm.formState.errors.fullName && (
                        <p className="text-sm text-destructive">{registerForm.formState.errors.fullName.message}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="register-username">{t.username}</Label>
                      <div className="relative">
                        <Input 
                          id="register-username"
                          type="text"
                          {...registerForm.register('username')}
                          className="pl-10"
                        />
                        <MailIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      </div>
                      {registerForm.formState.errors.username && (
                        <p className="text-sm text-destructive">{registerForm.formState.errors.username.message}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="register-password">{t.password}</Label>
                      <div className="relative">
                        <Input 
                          id="register-password"
                          type="password"
                          {...registerForm.register('password')}
                          className="pl-10"
                        />
                        <LockIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      </div>
                      {registerForm.formState.errors.password && (
                        <p className="text-sm text-destructive">{registerForm.formState.errors.password.message}</p>
                      )}
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      {t.registerBtn}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Hero */}
      <div className="w-full md:w-1/2 bg-primary p-6 md:p-10 flex items-center justify-center">
        <div className="max-w-md text-white">
          <h1 className="text-4xl font-bold mb-4">{t.welcomeTitle}</h1>
          <h2 className="text-xl mb-6">{t.welcomeSubtitle}</h2>
          <p className="mb-8">{t.welcomeDesc}</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-bold mb-2">Contatos</h3>
              <p className="text-sm">Organize seus contatos em categorias e adicione etiquetas personalizadas.</p>
            </div>
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-bold mb-2">Mensagens</h3>
              <p className="text-sm">Envie e receba mensagens de texto, imagens e áudio em tempo real.</p>
            </div>
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-bold mb-2">Histórico</h3>
              <p className="text-sm">Acesse o histórico completo de conversas com seus contatos.</p>
            </div>
            <div className="bg-white/10 p-4 rounded-lg">
              <h3 className="font-bold mb-2">Integrações</h3>
              <p className="text-sm">Conecte com sistemas externos via API e webhook.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;