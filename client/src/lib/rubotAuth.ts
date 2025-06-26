// Funções utilitárias para manipulação de localStorage
export const fGetStorage = (key: string) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    try {
      return localStorage.getItem(key);
    } catch {
      console.warn(`Erro ao acessar localStorage para chave: ${key}`);
      return null;
    }
  }
};

export const fSetStorage = (key: string, value: any) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    if (typeof value === 'object') {
      localStorage.setItem(key, JSON.stringify(value));
    } else {
      localStorage.setItem(key, value);
    }
  } catch (error) {
    console.warn(`Erro ao definir localStorage para chave: ${key}`, error);
  }
};

export const fErro = (message: string | any) => {
  console.error('Erro:', message);
  return message;
};

// Determina a URL base do serviço - usado apenas para referência
export const getUrlService = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return 'https://rubot.com.br/backoffice/';
    }
    const ipStorage = localStorage.getItem("IP");
    // Se IP não estiver definido, usa o padrão de produção
    if (!ipStorage) {
      return 'https://rubot.com.br/backoffice/';
    }
    return (ipStorage.indexOf('localhost') < 0 
      ? 'https://rubot.com.br/backoffice/' 
      : 'https://desenvolvimento.rubot.com.br/homologa/');
  } catch (error) {
    console.warn('Erro ao acessar localStorage para URL do serviço:', error);
    return 'https://rubot.com.br/backoffice/';
  }
};

/**
 * AVISO: Este módulo está deprecado para uso direto de autenticação.
 * A autenticação com o RuBOT agora é feita diretamente pelo servidor.
 * Alguns métodos utilitários são mantidos apenas para compatibilidade.
 */
export const rubotAuth = {
  // Define um ID de cliente padrão no localStorage para fins de compatibilidade
  initClientId: () => {
    if (!fGetStorage("clientID")) {
      fSetStorage("clientID", "RubotLogin");
    }
  },

  // Método obsoleto - não use diretamente
  getAccessToken: async (login: string, password: string): Promise<{ success: boolean, error?: string }> => {
    console.warn('rubotAuth.getAccessToken() está obsoleto. Use o endpoint /api/login do servidor.');
    return { success: false, error: 'Método obsoleto. Use o endpoint /api/login.' };
  },

  // Métodos mantidos apenas para compatibilidade
  isAuthenticated: (): boolean => {
    console.warn('rubotAuth.isAuthenticated() está obsoleto. Use o hook useAuth() para verificar a autenticação.');
    return false;
  },

  getToken: (): string | null => {
    console.warn('rubotAuth.getToken() está obsoleto. O token é gerenciado pelo servidor.');
    return null;
  },

  getUserGuid: (): string | null => {
    console.warn('rubotAuth.getUserGuid() está obsoleto. Use o hook useAuth() para obter os dados do usuário.');
    return null;
  },

  getCampanhas: (): any[] => {
    console.warn('rubotAuth.getCampanhas() está obsoleto. Use o hook useAuth() para obter os dados do usuário.');
    return [];
  },

  // Limpa todos os dados de autenticação do localStorage
  logout: (): void => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("UsuarioGUID");
    localStorage.removeItem("Campanhas");
    localStorage.removeItem("EncurtadorURLGUID");
    localStorage.removeItem("EncurtadorURLCampanha");
    localStorage.removeItem("EncurtadorURLImagem_GXI");
    localStorage.removeItem("CampanhaSelecionada");
    console.warn('rubotAuth.logout() está parcialmente obsoleto. Use o endpoint /api/logout para encerrar a sessão.');
  }
};

// Inicializa o clientID para compatibilidade
rubotAuth.initClientId();