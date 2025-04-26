import { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Home, Menu, Building2, Settings, Database, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useLanguageContext } from '@/lib/LanguageContext';

export interface AppNavigationProps {
  version?: string;
}

export function AppNavigation({ version }: AppNavigationProps) {
  const [location] = useLocation();
  const { logoutMutation } = useAuth();
  const { translations } = useLanguageContext();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Menu de navegação</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel>
            {translations.navigation?.title || "Navegação"}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild disabled={location === '/'}>
              <Link href="/" onClick={() => setIsOpen(false)}>
                <Home className="mr-2 h-4 w-4" />
                <span>{translations.navigation?.home || "Chat"}</span>
              </Link>
            </DropdownMenuItem>
            
            <DropdownMenuItem asChild disabled={location === '/departamentos'}>
              <Link href="/departamentos" onClick={() => setIsOpen(false)}>
                <Building2 className="mr-2 h-4 w-4" />
                <span>{translations.navigation?.departments || "Departamentos"}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>{translations.auth?.logout || "Sair"}</span>
          </DropdownMenuItem>
          
          {version && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Versão {version}
              </DropdownMenuLabel>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}