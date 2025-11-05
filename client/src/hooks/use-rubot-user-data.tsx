import { useAuth } from "./use-auth";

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
}

export function useRubotUserData(): RubotUserData | null {
  const { user } = useAuth();
  
  if (!user || !user.clientSettings || typeof user.clientSettings !== 'object') {
    return null;
  }
  
  const settings = user.clientSettings as any;
  return settings.rubotUserData || null;
}
