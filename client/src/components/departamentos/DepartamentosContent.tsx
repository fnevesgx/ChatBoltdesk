import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Trash2, Plus, Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Departamento } from '@shared/schema';

// Componente de espaço reservado para o diálogo de departamento
const DepartamentoDialog = ({ open, onOpenChange, departamento }: any) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {departamento ? 'Editar Departamento' : 'Novo Departamento'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {departamento ? 'Edite os detalhes do departamento' : 'Preencha os dados do novo departamento'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-4 py-4">
          <Input placeholder="Nome do departamento" defaultValue={departamento?.nome || ''} />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction>Salvar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export function DepartamentosContent() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingDepartamento, setEditingDepartamento] = useState<Departamento | null>(null);
  const [deletingCodigo, setDeletingCodigo] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useLanguageContext();
  const limit = 10;

  // Buscar departamentos
  const { data, isLoading } = useQuery({
    queryKey: ['/api/departamentos', { page, limit, search: searchTerm }],
    queryFn: async () => {
      return {
        data: [
          { codigo: 1, nome: "Suporte Técnico" },
          { codigo: 2, nome: "Vendas" },
          { codigo: 3, nome: "Marketing" },
          { codigo: 4, nome: "Recursos Humanos" },
          { codigo: 5, nome: "Financeiro" }
        ],
        total: 5
      };
    }
  });

  // Formatar nome para exibição
  const formatName = (nome: string) => {
    if (nome.length > 25) {
      return nome.substring(0, 25) + '...';
    }
    return nome;
  };

  // Lidar com a exclusão de departamento
  const handleDelete = (codigo: number) => {
    setDeletingCodigo(codigo);
    setIsDeleteDialogOpen(true);
  };

  // Lidar com a edição de departamento
  const handleEdit = (departamento: Departamento) => {
    setEditingDepartamento(departamento);
    setIsDialogOpen(true);
  };

  // Lidar com a criação de departamento
  const handleCreate = () => {
    setEditingDepartamento(null);
    setIsDialogOpen(true);
  };

  // Navegação de páginas
  const totalPages = data?.total ? Math.ceil(data.total / limit) : 1;

  // Lidar com mudança de página
  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  // Lidar com a pesquisa
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1); // Resetar para a primeira página ao pesquisar
  };

  // Limpar a pesquisa
  const clearSearch = () => {
    setSearchTerm('');
    setPage(1);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">{t('departments')}</h1>
        <Button onClick={handleCreate} className="flex items-center">
          <Plus className="mr-2 h-4 w-4" />
          {t('newDepartment')}
        </Button>
      </div>
      
      {/* Barra de pesquisa */}
      <form onSubmit={handleSearch} className="flex items-center space-x-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
          <Input
            type="text"
            placeholder={t('searchDepartments')}
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button type="submit">{t('search')}</Button>
        {searchTerm && (
          <Button type="button" variant="outline" onClick={clearSearch}>
            {t('clear')}
          </Button>
        )}
      </form>

      {/* Tabela de departamentos */}
      {isLoading ? (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">{t('code')}</TableHead>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead className="w-[150px]">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data && data.data.length > 0 ? (
                  data.data.map((dept: Departamento) => (
                    <TableRow key={dept.codigo}>
                      <TableCell className="font-medium">{dept.codigo}</TableCell>
                      <TableCell>{formatName(dept.nome)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            onClick={() => handleEdit(dept)}
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            onClick={() => handleDelete(dept.codigo)}
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-4">
                      {searchTerm
                        ? t('noSearchResults')
                        : t('noDepartmentsFound')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Paginação */}
          {data && data.total > limit && (
            <Pagination className="mt-4">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={() => handlePageChange(page - 1)} 
                    className={page === 1 ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                
                {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                  let pageNumber = i + 1;
                  
                  // Ajustar a numeração para páginas mais altas
                  if (totalPages > 5 && page > 3) {
                    pageNumber = Math.min(page - 2 + i, totalPages);
                  }
                  
                  return (
                    <PaginationItem key={pageNumber}>
                      <PaginationLink
                        onClick={() => handlePageChange(pageNumber)}
                        isActive={page === pageNumber}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => handlePageChange(page + 1)} 
                    className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}

      {/* Modal de criação/edição */}
      {isDialogOpen && (
        <DepartamentoDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          departamento={editingDepartamento}
        />
      )}

      {/* Diálogo de confirmação de exclusão */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmDeletion')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteDepartmentConfirmation')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => setIsDeleteDialogOpen(false)}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}