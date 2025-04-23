import axios from 'axios';
import qs from 'qs';

// Funções utilitárias para manipulação de localStorage
export const fGetStorage = (key: string) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return localStorage.getItem(key);
  }
};

export const fSetStorage = (key: string, value: any) => {
  if (typeof value === 'object') {
    localStorage.setItem(key, JSON.stringify(value));
  } else {
    localStorage.setItem(key, value);
  }
};

export const fErro = (message: string | any) => {
  console.error('Erro:', message);
  return message;
};

// Determina a URL base do serviço
export const getUrlService = () => {
  const ipStorage = localStorage.getItem("IP");
  // Se IP não estiver definido, usa o padrão de produção
  if (!ipStorage) {
    return 'https://rubot.com.br/backoffice/';
  }
  return (ipStorage.indexOf('localhost') < 0 
    ? 'https://rubot.com.br/backoffice/' 
    : 'https://desenvolvimento.rubot.com.br/homologa/');
};

// Gerencia a autenticação no RuBOT
export const rubotAuth = {
  // Define um ID de cliente padrão
  initClientId: () => {
    if (!fGetStorage("clientID")) {
      fSetStorage("clientID", "RubotLogin");
    }
  },

  // Obtém o token de acesso
  getAccessToken: async (login: string, password: string): Promise<{ success: boolean, error?: string }> => {
    try {
      let encrypted = btoa(unescape(encodeURIComponent(password)));
      let clientid = fGetStorage("clientID") || "RubotLogin";
      const urlService = getUrlService();

      let data = qs.stringify({
        Login: login,
        EncPass: encrypted,
        ClientId: clientid,
      });

      let config = {
        method: "post",
        url: urlService + "aprloginrubot.aspx",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        data: data,
      };

      const response = await axios(config);
      
      // Armazena as informações retornadas pela API
      fSetStorage("access_token", response.data.sdtAccessToken.access_token);
      fSetStorage("UsuarioGUID", response.data.sdtAccessToken.user_guid);
      fSetStorage("Campanhas", response.data.Campanhas);

      if (response.data.Campanhas.length === 1) {
        fSetStorage(
          "EncurtadorURLGUID",
          response.data.Campanhas[0].EncurtadorURLGUID
        );
        fSetStorage(
          "EncurtadorURLCampanha",
          response.data.Campanhas[0].EncurtadorURLCampanha
        );
        fSetStorage(
          "EncurtadorURLImagem_GXI",
          response.data.Campanhas[0].EncurtadorURLImagem_GXI
        );
        fSetStorage("CampanhaSelecionada", response.data.Campanhas[0]);
      }

      return { success: true };
    } catch (error: any) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("Campanhas");
      
      if (error.message === "Network Error") {
        return { success: false, error: "Erro de rede" };
      } else if (error.response) {
        switch (error.response.status) {
          case 406:
          case 401:
            return { success: false, error: "Acesso não autorizado! Verifique o usuário/senha" };
          default:
            return { success: false, error: error.response.data?.message || "Erro desconhecido" };
        }
      }
      return { success: false, error: "Erro ao conectar com o servidor" };
    }
  },

  // Verifica se o usuário está autenticado
  isAuthenticated: (): boolean => {
    return !!fGetStorage("access_token");
  },

  // Obtém o token de acesso atual
  getToken: (): string | null => {
    return fGetStorage("access_token");
  },

  // Obtém o usuário atual
  getUserGuid: (): string | null => {
    return fGetStorage("UsuarioGUID");
  },

  // Obtém as campanhas disponíveis
  getCampanhas: (): any[] => {
    return fGetStorage("Campanhas") || [];
  },

  // Limpa todos os dados de autenticação
  logout: (): void => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("UsuarioGUID");
    localStorage.removeItem("Campanhas");
    localStorage.removeItem("EncurtadorURLGUID");
    localStorage.removeItem("EncurtadorURLCampanha");
    localStorage.removeItem("EncurtadorURLImagem_GXI");
    localStorage.removeItem("CampanhaSelecionada");
  }
};

// Inicializa o clientID
rubotAuth.initClientId();