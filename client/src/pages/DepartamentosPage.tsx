import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Departamento } from "@shared/schema";
import { useLanguageContext } from "@/lib/LanguageContext";
import { AppNavigation } from "@/components/AppNavigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Interface para o formulário de departamento
interface DepartamentoFormData {
  nome: string;
  ativo: boolean;
}

// Componente principal da página de departamentos
export default function DepartamentosPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useLanguageContext();

  // Estado para paginação e busca
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [search, setSearch] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");

  // Estados para modais
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState<boolean>(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState<boolean>(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [currentDepartamento, setCurrentDepartamento] = useState<Departamento | null>(null);
  
  // Estados para formulário
  const [formData, setFormData] = useState<DepartamentoFormData>({
    nome: "",
    ativo: true,
  });

  // Query para buscar departamentos
  const {
    data: departamentosResponse,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/departamentos", page, limit, search],
    queryFn: async () => {
      const res = await apiRequest(
        "GET", 
        `/api/departamentos?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ""}`
      );
      return await res.json();
    },
  });

  // Mutation para criar departamento
  const createMutation = useMutation({
    mutationFn: async (data: DepartamentoFormData) => {
      const res = await apiRequest("POST", "/api/departamentos", data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Departamento criado",
        description: "O departamento foi criado com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] });
      resetAndCloseModals();
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao criar departamento",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation para atualizar departamento
  const updateMutation = useMutation({
    mutationFn: async ({ codigo, data }: { codigo: number; data: DepartamentoFormData }) => {
      const res = await apiRequest("PUT", `/api/departamentos/${codigo}`, data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Departamento atualizado",
        description: "O departamento foi atualizado com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] });
      resetAndCloseModals();
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao atualizar departamento",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation para excluir departamento
  const deleteMutation = useMutation({
    mutationFn: async (codigo: number) => {
      await apiRequest("DELETE", `/api/departamentos/${codigo}`);
    },
    onSuccess: () => {
      toast({
        title: "Departamento excluído",
        description: "O departamento foi excluído com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] });
      resetAndCloseModals();
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao excluir departamento",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Reset do formulário e fechamento dos modais
  const resetAndCloseModals = useCallback(() => {
    setFormData({ nome: "", ativo: true });
    setCurrentDepartamento(null);
    setIsCreateDialogOpen(false);
    setIsEditDialogOpen(false);
    setIsDeleteDialogOpen(false);
  }, []);

  // Manipulador de pesquisa
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1); // Voltar para a primeira página ao pesquisar
  };

  // Manipulador para limpar pesquisa
  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  // Manipulador para abrir o modal de edição
  const handleEdit = (departamento: Departamento) => {
    setCurrentDepartamento(departamento);
    setFormData({
      nome: departamento.nome,
      ativo: departamento.ativo,
    });
    setIsEditDialogOpen(true);
  };

  // Manipulador para abrir o modal de exclusão
  const handleDelete = (departamento: Departamento) => {
    setCurrentDepartamento(departamento);
    setIsDeleteDialogOpen(true);
  };

  // Manipulador para o envio do formulário de criação
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  // Manipulador para o envio do formulário de edição
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentDepartamento) {
      updateMutation.mutate({
        codigo: currentDepartamento.codigo,
        data: formData,
      });
    }
  };

  // Manipulador para confirmação de exclusão
  const handleDeleteConfirm = () => {
    if (currentDepartamento) {
      deleteMutation.mutate(currentDepartamento.codigo);
    }
  };

  // Calcular o número total de páginas
  const totalPages = departamentosResponse?.meta.totalPages || 1;

  // Gerar links de paginação
  const generatePaginationLinks = () => {
    const links = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      // Mostrar todas as páginas se houver poucas
      for (let i = 1; i <= totalPages; i++) {
        links.push(
          <PaginationItem key={i}>
            <PaginationLink
              onClick={() => setPage(i)}
              isActive={page === i}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }
    } else {
      // Lógica para muitas páginas
      // Sempre mostrar primeira página
      links.push(
        <PaginationItem key={1}>
          <PaginationLink
            onClick={() => setPage(1)}
            isActive={page === 1}
          >
            1
          </PaginationLink>
        </PaginationItem>
      );

      // Mostrar ellipsis se a página atual estiver longe do início
      if (page > 3) {
        links.push(
          <PaginationItem key="ellipsis-start">
            <PaginationEllipsis />
          </PaginationItem>
        );
      }

      // Mostrar páginas ao redor da página atual
      const startPage = Math.max(2, page - 1);
      const endPage = Math.min(totalPages - 1, page + 1);

      for (let i = startPage; i <= endPage; i++) {
        links.push(
          <PaginationItem key={i}>
            <PaginationLink
              onClick={() => setPage(i)}
              isActive={page === i}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }

      // Mostrar ellipsis se a página atual estiver longe do fim
      if (page < totalPages - 2) {
        links.push(
          <PaginationItem key="ellipsis-end">
            <PaginationEllipsis />
          </PaginationItem>
        );
      }

      // Sempre mostrar a última página
      if (totalPages > 1) {
        links.push(
          <PaginationItem key={totalPages}>
            <PaginationLink
              onClick={() => setPage(totalPages)}
              isActive={page === totalPages}
            >
              {totalPages}
            </PaginationLink>
          </PaginationItem>
        );
      }
    }

    return links;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">{t('departmentsManagement')}</h1>
        <AppNavigation />
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">{t('departmentsManagement')}</CardTitle>
          <CardDescription>
            {t('departmentsDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-6">
            <form onSubmit={handleSearch} className="flex gap-2 w-full max-w-sm">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  type="text"
                  placeholder={t('searchDepartments')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Button type="submit" variant="default">
                {t('search')}
              </Button>
              {search && (
                <Button type="button" variant="outline" onClick={clearSearch}>
                  {t('close')}
                </Button>
              )}
            </form>

            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-1">
                  <Plus className="h-4 w-4" />
                  {t('newDepartment')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('createDepartment')}</DialogTitle>
                  <DialogDescription>
                    {t('createDepartmentDesc')}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="nome">{t('departmentName')}*</Label>
                      <Input
                        id="nome"
                        name="nome"
                        value={formData.nome}
                        onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                        required
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="ativo"
                        checked={formData.ativo}
                        onCheckedChange={(checked) => 
                          setFormData({ ...formData, ativo: checked === true })
                        }
                      />
                      <Label htmlFor="ativo">{t('departmentActive')}</Label>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsCreateDialogOpen(false)}
                    >
                      {t('cancel')}
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createMutation.isPending}
                    >
                      {createMutation.isPending ? t('saveSettings') + "..." : t('save')}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {search && (
            <div className="mb-4">
              <Badge variant="secondary" className="text-sm px-3 py-1">
                Pesquisando por: {search}
              </Badge>
            </div>
          )}

          {isLoading ? (
            <div className="text-center py-10">Carregando departamentos...</div>
          ) : error ? (
            <div className="text-center py-10 text-red-500">
              Erro ao carregar departamentos. Tente novamente.
            </div>
          ) : departamentosResponse?.data.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
              {search 
                ? "Nenhum departamento encontrado para a pesquisa realizada." 
                : "Nenhum departamento cadastrado."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 text-center">Código</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead className="w-20 text-center">Status</TableHead>
                    <TableHead className="w-40 text-center">Data de criação</TableHead>
                    <TableHead className="w-40 text-center">Última atualização</TableHead>
                    <TableHead className="w-32 text-center">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {departamentosResponse?.data.map((departamento: Departamento) => (
                    <TableRow key={departamento.codigo}>
                      <TableCell className="text-center font-medium">
                        {departamento.codigo}
                      </TableCell>
                      <TableCell>{departamento.nome}</TableCell>
                      <TableCell className="text-center">
                        {departamento.ativo ? (
                          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                            Ativo
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-500">
                            Inativo
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {new Date(departamento.createdAt).toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-center">
                        {new Date(departamento.updatedAt).toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(departamento)}
                          >
                            <Pencil className="h-4 w-4" />
                            <span className="sr-only">Editar</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => handleDelete(departamento)}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Excluir</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        {departamentosResponse && departamentosResponse.meta.total > 0 && (
          <CardFooter>
            <div className="w-full flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="text-sm text-gray-500">
                Mostrando {Math.min((page - 1) * limit + 1, departamentosResponse.meta.total)} - {Math.min(page * limit, departamentosResponse.meta.total)} de {departamentosResponse.meta.total} departamentos
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    {page === 1 ? (
                      <PaginationPrevious className="pointer-events-none opacity-50" />
                    ) : (
                      <PaginationPrevious onClick={() => setPage(Math.max(1, page - 1))} />
                    )}
                  </PaginationItem>
                  
                  {generatePaginationLinks()}
                  
                  <PaginationItem>
                    {page === totalPages ? (
                      <PaginationNext className="pointer-events-none opacity-50" />
                    ) : (
                      <PaginationNext onClick={() => setPage(Math.min(totalPages, page + 1))} />
                    )}
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </CardFooter>
        )}
      </Card>

      {/* Modal de Edição */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Departamento</DialogTitle>
            <DialogDescription>
              Atualize os dados do departamento.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-nome">Nome do departamento*</Label>
                <Input
                  id="edit-nome"
                  name="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="edit-ativo"
                  checked={formData.ativo}
                  onCheckedChange={(checked) => 
                    setFormData({ ...formData, ativo: checked === true })
                  }
                />
                <Label htmlFor="edit-ativo">Departamento ativo</Label>
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Exclusão */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir o departamento{" "}
              <strong>{currentDepartamento?.nome}</strong>?
              Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancelar
            </Button>
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Excluindo..." : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}