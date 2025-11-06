import { useAuth } from "./use-auth";

/**
 * Interface para os dados do usuário retornados pela API ReturnUserbyId do RuBOT
 */
export interface RubotUserData {
  UserName: string;
  UserNickName: string;
  UserCountryPhone: number;
  UserNumberWhatsapp: string;
  URLAvatar: string;
  UserEmail: string;
  UserAdministrator: string;
  UserDepartment: string;
  UserProfileName: string;
  UserIdOut: string;
}

/**
 * Hook para acessar os dados completos do usuário RuBOT
 * 
 * Retorna os dados do usuário obtidos via API ReturnUserbyId após o login,
 * ou null se os dados não estiverem disponíveis.
 * 
 * @returns Dados do usuário RuBOT ou null
 * 
 * @example
 * ```tsx
 * const rubotData = useRubotUserData();
 * 
 * if (rubotData) {
 *   console.log('Nome:', rubotData.UserName);
 *   console.log('Email:', rubotData.UserEmail);
 *   console.log('Departamento:', rubotData.UserDepartment);
 * }
 * ```
 */
export function useRubotUserData(): RubotUserData | null {
  const { user } = useAuth();
  
  // Verificações de tipo robustas
  if (!user || !user.clientSettings || typeof user.clientSettings !== 'object') {
    return null;
  }
  
  const settings = user.clientSettings as any;
  const rubotData = settings.rubotUserData;
  
  // Verificar se os dados existem e têm a estrutura esperada
  if (!rubotData || typeof rubotData !== 'object') {
    return null;
  }
  
  // Validação básica dos campos obrigatórios
  if (!rubotData.UserName && !rubotData.UserEmail) {
    console.warn('[useRubotUserData] Dados do RuBOT estão incompletos');
    return null;
  }
  
  return rubotData as RubotUserData;
}
