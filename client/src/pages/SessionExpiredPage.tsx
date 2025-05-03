import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ClockIcon, LogOutIcon } from "lucide-react";

export default function SessionExpiredPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md mx-auto shadow-lg">
        <CardHeader className="space-y-1 flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
            <ClockIcon className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Sessão Expirada</CardTitle>
          <CardDescription>
            Sua sessão no RuBOT expirou por inatividade ou foi finalizada.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <p className="mb-4">
            Para continuar usando o Boltdesk, é necessário realizar o login novamente.
          </p>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Link href="/auth">
            <Button className="w-full">
              <LogOutIcon className="mr-2 h-4 w-4" />
              Ir para o Login
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}