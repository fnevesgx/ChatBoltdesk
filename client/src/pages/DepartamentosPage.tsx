import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Departamento } from "@shared/schema";
import { useLanguageContext } from "@/lib/LanguageContext";
import { Header } from "@/components/Header";
import { ServerSidebar } from "@/components/ServerSidebar";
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
import { Pencil, Plus, Search, Trash2, MoreVertical, ArrowUp, ArrowDown, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  
  // Estado para ordenação
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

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
        title: t('createDepartment'),
        description: t('departmentCreated'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] });
      resetAndCloseModals();
    },
    onError: (error: Error) => {
      toast({
        title: t('errorCreatingDepartment'),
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
        title: t('editDepartment'),
        description: t('departmentUpdated'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] });
      resetAndCloseModals();
    },
    onError: (error: Error) => {
      toast({
        title: t('errorUpdatingDepartment'),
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
        title: t('deleteDepartment'),
        description: t('departmentDeleted'),
      });
      queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] });
      resetAndCloseModals();
    },
    onError: (error: Error) => {
      toast({
        title: t('errorDeletingDepartment'),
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
  
  // Manipulador para ordenação de colunas
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Se já está ordenando por esta coluna, inverte a direção
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Se está ordenando por uma nova coluna, define a coluna e direção padrão
      setSortColumn(column);
      setSortDirection('asc');
    }
  };
  
  // Função para ordenar os dados
  const getSortedData = useCallback(() => {
    if (!departamentosResponse || !sortColumn) return departamentosResponse?.data;
    
    return [...departamentosResponse.data].sort((a, b) => {
      let valueA, valueB;
      
      switch (sortColumn) {
        case 'codigo':
          valueA = a.codigo;
          valueB = b.codigo;
          break;
        case 'nome':
          valueA = a.nome.toLowerCase();
          valueB = b.nome.toLowerCase();
          break;
        case 'ativo':
          valueA = a.ativo ? 1 : 0;
          valueB = b.ativo ? 1 : 0;
          break;
        case 'createdAt':
          valueA = new Date(a.createdAt).getTime();
          valueB = new Date(b.createdAt).getTime();
          break;
        case 'updatedAt':
          valueA = new Date(a.updatedAt).getTime();
          valueB = new Date(b.updatedAt).getTime();
          break;
        default:
          return 0;
      }
      
      if (valueA < valueB) {
        return sortDirection === 'asc' ? -1 : 1;
      }
      if (valueA > valueB) {
        return sortDirection === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }, [departamentosResponse, sortColumn, sortDirection]);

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

  // Estado para controlar a exibição da barra lateral
  const [showSidebar, setShowSidebar] = useState(false);
  
  // Toggle da barra lateral
  const toggleSidebar = () => {
    setShowSidebar(!showSidebar);
  };
  
  return (
    <div className="flex h-screen bg-background">
      {/* Barra lateral */}
      {/* ServerSidebar - barra será implementada posteriormente */}
      
      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header com logo */}
        <Header 
          isMobile={true}
          onMobileMenuToggle={toggleSidebar}
        />
        
        <div className="flex-1 overflow-auto px-4 py-6">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-3xl font-bold">{t('departmentsManagement')}</h1>
          </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">{t('departmentsManagement')}</CardTitle>
          <CardDescription>
            {t('departmentsDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 w-full md:max-w-sm">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                <Input
                  type="text"
                  placeholder={t('searchDepartments')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-8 w-full"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="default">
                  {t('search')}
                </Button>
                {search && (
                  <Button type="button" variant="outline" onClick={clearSearch}>
                    {t('close')}
                  </Button>
                )}
              </div>
            </form>

            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-1 w-full md:w-auto justify-center">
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
                {t('searchingFor')}: {search}
              </Badge>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-lg font-medium text-muted-foreground">{t('loading') || "Loading..."}</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="rounded-full bg-red-100 p-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6 text-red-600"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <p className="text-lg font-medium text-red-600">{t('errorLoadingContacts')}</p>
              <Button onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/departamentos"] })} variant="outline" size="sm">
                <svg 
                  className="mr-2 h-4 w-4" 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="24" 
                  height="24" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M21 2v6h-6"></path>
                  <path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path>
                  <path d="M3 22v-6h6"></path>
                  <path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path>
                </svg>
                {t('tryAgain')}
              </Button>
            </div>
          ) : departamentosResponse?.data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="rounded-full bg-gray-100 p-3">
                <svg 
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6 text-gray-500"
                >
                  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  <path d="M12 11h4" />
                  <path d="M12 16h4" />
                  <path d="M8 11h.01" />
                  <path d="M8 16h.01" />
                </svg>
              </div>
              <p className="text-lg font-medium text-gray-600">
                {search 
                  ? t('noDepartmentsForSearch')
                  : t('noDepartmentsFound')}
              </p>
              {search && (
                <Button onClick={clearSearch} variant="outline" size="sm">
                  {t('clearSearch')}
                </Button>
              )}
              {!search && (
                <Button onClick={() => setIsCreateDialogOpen(true)} variant="outline" size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  {t('createNewDepartment')}
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead 
                      className="w-14 text-center md:table-cell cursor-pointer"
                      onClick={() => handleSort('codigo')}
                    >
                      <div className="flex items-center justify-center">
                        {t('departmentCode')}
                        {sortColumn === 'codigo' && (
                          <span className="ml-1">
                            {sortDirection === 'asc' 
                              ? <ArrowUp className="h-3 w-3" /> 
                              : <ArrowDown className="h-3 w-3" />
                            }
                          </span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="w-full md:w-auto cursor-pointer"
                      onClick={() => handleSort('nome')}
                    >
                      <div className="flex items-center">
                        {t('departmentName')}
                        {sortColumn === 'nome' && (
                          <span className="ml-1">
                            {sortDirection === 'asc' 
                              ? <ArrowUp className="h-3 w-3" /> 
                              : <ArrowDown className="h-3 w-3" />
                            }
                          </span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="w-20 text-center hidden md:table-cell cursor-pointer"
                      onClick={() => handleSort('ativo')}
                    >
                      <div className="flex items-center justify-center">
                        {t('status')}
                        {sortColumn === 'ativo' && (
                          <span className="ml-1">
                            {sortDirection === 'asc' 
                              ? <ArrowUp className="h-3 w-3" /> 
                              : <ArrowDown className="h-3 w-3" />
                            }
                          </span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="w-40 text-center hidden md:table-cell cursor-pointer"
                      onClick={() => handleSort('createdAt')}
                    >
                      <div className="flex items-center justify-center">
                        {t('createdAt')}
                        {sortColumn === 'createdAt' && (
                          <span className="ml-1">
                            {sortDirection === 'asc' 
                              ? <ArrowUp className="h-3 w-3" /> 
                              : <ArrowDown className="h-3 w-3" />
                            }
                          </span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="w-40 text-center hidden md:table-cell cursor-pointer"
                      onClick={() => handleSort('updatedAt')}
                    >
                      <div className="flex items-center justify-center">
                        {t('updatedAt')}
                        {sortColumn === 'updatedAt' && (
                          <span className="ml-1">
                            {sortDirection === 'asc' 
                              ? <ArrowUp className="h-3 w-3" /> 
                              : <ArrowDown className="h-3 w-3" />
                            }
                          </span>
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="w-16 text-center">{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getSortedData()?.map((departamento: Departamento) => (
                    <TableRow key={departamento.codigo}>
                      <TableCell className="text-center font-medium md:table-cell">
                        {departamento.codigo}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div>{departamento.nome}</div>
                          <div className="md:hidden mt-1">
                            {departamento.ativo ? (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                                {t('active')}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-gray-500">
                                {t('inactive')}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center hidden md:table-cell">
                        {departamento.ativo ? (
                          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                            {t('active')}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-500">
                            {t('inactive')}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center hidden md:table-cell">
                        {new Date(departamento.createdAt).toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-center hidden md:table-cell">
                        {new Date(departamento.updatedAt).toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0"
                            >
                              <span className="sr-only">{t('actions')}</span>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(departamento)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              <span>{t('edit')}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(departamento)}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>{t('delete')}</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
                {Math.min((page - 1) * limit + 1, departamentosResponse.meta.total)} - {Math.min(page * limit, departamentosResponse.meta.total)} {t('of')} {departamentosResponse.meta.total} {t('departments')}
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

      {/* Edit Modal */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('editDepartment')}</DialogTitle>
            <DialogDescription>
              {t('editDepartmentDesc')}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-nome">{t('departmentName')}*</Label>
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
                <Label htmlFor="edit-ativo">{t('departmentActive')}</Label>
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsEditDialogOpen(false)}
              >
                {t('cancel')}
              </Button>
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? t('saveSettings') + "..." : t('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Modal */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('deleteDepartment')}</DialogTitle>
            <DialogDescription>
              {t('confirmDeleteDepartment')}{" "}
              <strong>{currentDepartamento?.nome}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              {t('cancel')}
            </Button>
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t('delete') + "..." : t('delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        </div>
      </div>
    </div>
  );
}