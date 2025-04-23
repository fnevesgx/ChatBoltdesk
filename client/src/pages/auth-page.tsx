import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '../lib/LanguageContext';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';

const AuthPage = () => {
  const [location, setLocation] = useLocation();
  const { language } = useLanguageContext();
  const { toast } = useToast();
  const { loginMutation, registerMutation, user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('login');
  
  const [loginData, setLoginData] = useState({
    username: '',
    password: ''
  });
  
  const [registerData, setRegisterData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    fullName: ''
  });
  
  // Redirect to home if user is already logged in
  if (user) {
    setLocation('/');
    return null;
  }
  
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await loginMutation.mutateAsync({
        username: loginData.username,
        password: loginData.password
      });
      
      // Redirect happens automatically when the user context is updated
    } catch (error) {
      // Toast is handled in the mutation error handler
    }
  };
  
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: language === 'pt-BR' ? 'Erro de senha' : 
               language === 'en-US' ? 'Password error' : 
               'Error de contraseña',
        description: language === 'pt-BR' ? 'As senhas não coincidem' : 
                    language === 'en-US' ? 'Passwords do not match' : 
                    'Las contraseñas no coinciden',
        variant: 'destructive'
      });
      return;
    }
    
    try {
      await registerMutation.mutateAsync({
        username: registerData.username,
        password: registerData.password,
        fullName: registerData.fullName,
        avatar: null,
        status: 'Online',
        phone: null,
        email: null,
        company: null,
        location: null,
        source: null,
        enableAudioTranscription: true,
        clientSettings: {}
      });
      
      // Redirect happens automatically when the user context is updated
    } catch (error) {
      // Toast is handled in the mutation error handler
    }
  };
  
  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-gray-50">
      {/* Left panel (form) */}
      <div className="w-full md:w-1/2 p-6 md:p-12 flex flex-col justify-center">
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary">
              BoltDesk
            </h1>
            <p className="text-gray-600 mt-2">
              {language === 'pt-BR' ? 'Plataforma de atendimento ao cliente' : 
               language === 'en-US' ? 'Customer service platform' : 
               'Plataforma de servicio al cliente'}
            </p>
          </div>
          
          <Tabs defaultValue="login" className="w-full" onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-2 mb-6">
              <TabsTrigger value="login">
                {language === 'pt-BR' ? 'Entrar' : 
                 language === 'en-US' ? 'Login' : 
                 'Iniciar sesión'}
              </TabsTrigger>
              <TabsTrigger value="register">
                {language === 'pt-BR' ? 'Registrar' : 
                 language === 'en-US' ? 'Register' : 
                 'Registrarse'}
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-username">
                    {language === 'pt-BR' ? 'Nome de usuário' : 
                     language === 'en-US' ? 'Username' : 
                     'Nombre de usuario'}
                  </Label>
                  <Input 
                    id="login-username"
                    type="text" 
                    placeholder={language === 'pt-BR' ? 'Digite seu nome de usuário' : 
                                 language === 'en-US' ? 'Enter your username' : 
                                 'Ingrese su nombre de usuario'}
                    value={loginData.username}
                    onChange={(e) => setLoginData({...loginData, username: e.target.value})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="login-password">
                    {language === 'pt-BR' ? 'Senha' : 
                     language === 'en-US' ? 'Password' : 
                     'Contraseña'}
                  </Label>
                  <Input 
                    id="login-password"
                    type="password" 
                    placeholder={language === 'pt-BR' ? 'Digite sua senha' : 
                                 language === 'en-US' ? 'Enter your password' : 
                                 'Ingrese su contraseña'}
                    value={loginData.password}
                    onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                    required
                  />
                </div>
                
                <div className="pt-2">
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {language === 'pt-BR' ? 'Entrando...' : 
                         language === 'en-US' ? 'Logging in...' : 
                         'Iniciando sesión...'}
                      </span>
                    ) : (
                      <span>
                        {language === 'pt-BR' ? 'Entrar' : 
                         language === 'en-US' ? 'Login' : 
                         'Iniciar sesión'}
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </TabsContent>
            
            <TabsContent value="register">
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="register-fullname">
                    {language === 'pt-BR' ? 'Nome completo' : 
                     language === 'en-US' ? 'Full name' : 
                     'Nombre completo'}
                  </Label>
                  <Input 
                    id="register-fullname"
                    type="text" 
                    placeholder={language === 'pt-BR' ? 'Digite seu nome completo' : 
                                 language === 'en-US' ? 'Enter your full name' : 
                                 'Ingrese su nombre completo'}
                    value={registerData.fullName}
                    onChange={(e) => setRegisterData({...registerData, fullName: e.target.value})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="register-username">
                    {language === 'pt-BR' ? 'Nome de usuário' : 
                     language === 'en-US' ? 'Username' : 
                     'Nombre de usuario'}
                  </Label>
                  <Input 
                    id="register-username"
                    type="text" 
                    placeholder={language === 'pt-BR' ? 'Escolha um nome de usuário' : 
                                 language === 'en-US' ? 'Choose a username' : 
                                 'Elija un nombre de usuario'}
                    value={registerData.username}
                    onChange={(e) => setRegisterData({...registerData, username: e.target.value})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="register-password">
                    {language === 'pt-BR' ? 'Senha' : 
                     language === 'en-US' ? 'Password' : 
                     'Contraseña'}
                  </Label>
                  <Input 
                    id="register-password"
                    type="password" 
                    placeholder={language === 'pt-BR' ? 'Escolha uma senha' : 
                                 language === 'en-US' ? 'Choose a password' : 
                                 'Elija una contraseña'}
                    value={registerData.password}
                    onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="register-confirm-password">
                    {language === 'pt-BR' ? 'Confirmar senha' : 
                     language === 'en-US' ? 'Confirm password' : 
                     'Confirmar contraseña'}
                  </Label>
                  <Input 
                    id="register-confirm-password"
                    type="password" 
                    placeholder={language === 'pt-BR' ? 'Confirme sua senha' : 
                                 language === 'en-US' ? 'Confirm your password' : 
                                 'Confirme su contraseña'}
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                    required
                  />
                </div>
                
                <div className="pt-2">
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={registerMutation.isPending}
                  >
                    {registerMutation.isPending ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {language === 'pt-BR' ? 'Registrando...' : 
                         language === 'en-US' ? 'Registering...' : 
                         'Registrando...'}
                      </span>
                    ) : (
                      <span>
                        {language === 'pt-BR' ? 'Criar conta' : 
                         language === 'en-US' ? 'Create account' : 
                         'Crear cuenta'}
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      
      {/* Right panel (hero) */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-r from-primary to-purple-600 flex-col justify-center items-center p-12 text-white">
        <div className="max-w-xl text-center">
          <h2 className="text-3xl font-bold mb-4">
            {language === 'pt-BR' ? 'Revolucione seu atendimento ao cliente' : 
             language === 'en-US' ? 'Revolutionize your customer service' : 
             'Revoluciona tu servicio al cliente'}
          </h2>
          <p className="text-lg mb-8">
            {language === 'pt-BR' 
              ? 'A plataforma multicanal que centraliza e organiza todas as suas conversas com clientes em um único lugar.' 
              : language === 'en-US' 
              ? 'The multichannel platform that centralizes and organizes all your customer conversations in one place.'
              : 'La plataforma multicanal que centraliza y organiza todas tus conversaciones con clientes en un solo lugar.'}
          </p>
          
          <div className="grid grid-cols-2 gap-6 mt-12">
            <div className="text-center">
              <div className="rounded-full bg-white/20 w-16 h-16 mx-auto flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {language === 'pt-BR' ? 'Multi-canais' : 
                 language === 'en-US' ? 'Multi-channel' : 
                 'Multicanal'}
              </h3>
              <p className="text-white/80">
                {language === 'pt-BR' ? 'WhatsApp, Instagram, Facebook e mais em um só lugar' : 
                 language === 'en-US' ? 'WhatsApp, Instagram, Facebook and more in one place' : 
                 'WhatsApp, Instagram, Facebook y más en un solo lugar'}
              </p>
            </div>
            
            <div className="text-center">
              <div className="rounded-full bg-white/20 w-16 h-16 mx-auto flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {language === 'pt-BR' ? 'Organização por tickets' : 
                 language === 'en-US' ? 'Ticket organization' : 
                 'Organización por tickets'}
              </h3>
              <p className="text-white/80">
                {language === 'pt-BR' ? 'Acompanhe e priorize atendimentos facilmente' : 
                 language === 'en-US' ? 'Track and prioritize support requests easily' : 
                 'Sigue y prioriza las solicitudes de soporte fácilmente'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;