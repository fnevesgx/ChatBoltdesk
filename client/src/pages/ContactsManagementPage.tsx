import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguageContext } from "@/lib/LanguageContext";
import { TranslationKey } from "@/lib/translations";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Search, Filter, ChevronLeft, ChevronRight, Eye, Edit, ArrowUpDown, ArrowUp, ArrowDown, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import ContactDetailsDialog from "@/components/ContactDetailsDialog";

interface Contact {
  id_contato: string;
  numero_contato: string;
  alias_contato: string;
  origem_contato: string;
  id_atendimento: string;
  horario_ultimamensagem_contato: string;
  tag_contato: string;
}

interface ContactsResponse {
  Contacts: any;
  Messages: any[];
}

// Mapeamento de serviços para valores numéricos conforme API RuBOT
const SERVICE_TO_NUMBER_MAP: Record<string, string> = {
  "WhatsApp": "1",
  "Facebook": "2",
  "Telegram": "3",
  "ChatWeb": "5",
  "Instagram": "6",
};

export default function ContactsManagementPage() {
  const { t } = useLanguageContext();
  
  // Filtros do formulário (valores digitados pelo usuário)
  const [contactNumber, setContactNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [originService, setOriginService] = useState("");
  const [serviceNumber, setServiceNumber] = useState("");
  const [lastUser, setLastUser] = useState("");
  const [tag, setTag] = useState("");
  
  // Filtros aplicados (usados na query - atualizados apenas ao clicar em "Pesquisar")
  const [appliedContactNumber, setAppliedContactNumber] = useState("");
  const [appliedContactName, setAppliedContactName] = useState("");
  const [appliedOriginService, setAppliedOriginService] = useState("");
  const [appliedServiceNumber, setAppliedServiceNumber] = useState("");
  const [appliedLastUser, setAppliedLastUser] = useState("");
  const [appliedTag, setAppliedTag] = useState("");
  
  // Paginação e Ordenação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [orderBy, setOrderBy] = useState("1"); // 1 = Número Crescente (padrão)
  
  // Dialog de detalhes do contato
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"view" | "edit">("view");
  
  // Estado para controlar se os filtros estão expandidos
  const [filtersExpanded, setFiltersExpanded] = useState(true);

  // Construir query params com os filtros APLICADOS
  // IMPORTANTE: API RuBOT sempre espera receber os 6 campos de pesquisa (mesmo que vazios)
  // e na ordem específica
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    // Campos de pesquisa obrigatórios (sempre enviados, mesmo vazios, na ordem correta)
    params.append("ContactNumber", appliedContactNumber || "");
    params.append("ContactName", appliedContactName || "");
    
    // ContactOriginService: mapear nome do serviço para número, ou "0" quando vazio
    let serviceValue = "0"; // Valor padrão quando vazio
    if (appliedOriginService && appliedOriginService !== "all") {
      serviceValue = SERVICE_TO_NUMBER_MAP[appliedOriginService] || "0";
    }
    params.append("ContactOriginService", serviceValue);
    
    params.append("ContacServicetNumber", appliedServiceNumber || ""); // Note: typo intencional da API
    params.append("ContactLastUser", appliedLastUser || "");
    params.append("ContactTag", appliedTag || "");
    // Parâmetros de paginação e ordenação
    params.append("OrderBy", orderBy);
    params.append("Skip", ((currentPage - 1) * itemsPerPage).toString());
    params.append("Count", itemsPerPage.toString());
    return params.toString();
  };

  // Construir URL completa com query params
  const queryUrl = `/api/contacts/manage?${buildQueryParams()}`;

  // Buscar contatos
  const { data, isLoading, error, refetch } = useQuery<ContactsResponse>({
    queryKey: [queryUrl],
  });

  // A API pode retornar Contacts como objeto vazio {} ou como array []
  // Quando não há contatos, retorna um objeto com campos vazios
  // Quando há contatos, retorna um array
  const contactsData = data?.Contacts;
  let contacts: Contact[] = [];
  
  if (Array.isArray(contactsData)) {
    contacts = contactsData;
  } else if (contactsData && typeof contactsData === 'object') {
    // Se for um objeto, verifica se tem dados válidos (campos não vazios)
    const hasValidData = Object.values(contactsData).some(value => value && value !== '');
    if (hasValidData) {
      contacts = [contactsData];
    }
  }
  
  // Lógica de paginação forward-looking:
  // Se a API retorna exatamente itemsPerPage itens, provavelmente há mais páginas
  // Se retorna menos, estamos na última página
  const hasNextPage = contacts.length === itemsPerPage;

  const handleSearch = () => {
    // Verifica se os filtros mudaram
    const filtersChanged =
      contactNumber !== appliedContactNumber ||
      contactName !== appliedContactName ||
      originService !== appliedOriginService ||
      serviceNumber !== appliedServiceNumber ||
      lastUser !== appliedLastUser ||
      tag !== appliedTag;

    // Aplicar os filtros do formulário
    setAppliedContactNumber(contactNumber);
    setAppliedContactName(contactName);
    setAppliedOriginService(originService);
    setAppliedServiceNumber(serviceNumber);
    setAppliedLastUser(lastUser);
    setAppliedTag(tag);

    if (filtersChanged) {
      // Se os filtros mudaram, resetar para página 1
      // O React Query automaticamente faz a requisição pela mudança na queryKey
      setCurrentPage(1);
    } else {
      // Se os filtros não mudaram, apenas faz refetch na página atual
      refetch();
    }
  };

  const handleClearFilters = () => {
    // Limpar os filtros do formulário
    setContactNumber("");
    setContactName("");
    setOriginService("");
    setServiceNumber("");
    setLastUser("");
    setTag("");
    // Limpar os filtros aplicados
    setAppliedContactNumber("");
    setAppliedContactName("");
    setAppliedOriginService("");
    setAppliedServiceNumber("");
    setAppliedLastUser("");
    setAppliedTag("");
    setCurrentPage(1);
    setOrderBy("1");
  };

  // Função para alternar ordenação de uma coluna
  const handleSort = (column: 'number' | 'alias' | 'origin' | 'attendance' | 'tag') => {
    const sortMap = {
      number: { asc: "1", desc: "2" },
      alias: { asc: "3", desc: "4" },
      origin: { asc: "5", desc: "6" },
      attendance: { asc: "7", desc: "8" },
      tag: { asc: "9", desc: "10" }
    };

    const currentSort = sortMap[column];
    // Se já está ordenando por essa coluna em modo crescente, muda para decrescente
    // Se já está em decrescente ou não está ordenando por essa coluna, volta para crescente
    if (orderBy === currentSort.asc) {
      setOrderBy(currentSort.desc);
    } else {
      setOrderBy(currentSort.asc);
    }
    setCurrentPage(1); // Resetar para primeira página ao ordenar
  };

  // Função para obter o ícone de ordenação
  const getSortIcon = (column: 'number' | 'alias' | 'origin' | 'attendance' | 'tag') => {
    const sortMap = {
      number: { asc: "1", desc: "2" },
      alias: { asc: "3", desc: "4" },
      origin: { asc: "5", desc: "6" },
      attendance: { asc: "7", desc: "8" },
      tag: { asc: "9", desc: "10" }
    };

    const currentSort = sortMap[column];
    const isActive = orderBy === currentSort.asc || orderBy === currentSort.desc;
    const iconColor = isActive ? "text-red-500" : "";
    
    if (orderBy === currentSort.asc) {
      return <ArrowUp className={`h-4 w-4 ml-1 ${iconColor}`} />;
    } else if (orderBy === currentSort.desc) {
      return <ArrowDown className={`h-4 w-4 ml-1 ${iconColor}`} />;
    }
    return <ArrowUpDown className="h-4 w-4 ml-1 opacity-50" />;
  };

  // Função para obter o texto do tooltip de ordenação
  const getSortTooltip = (column: 'number' | 'alias' | 'origin' | 'attendance' | 'tag') => {
    const sortMap = {
      number: { asc: "1", desc: "2" },
      alias: { asc: "3", desc: "4" },
      origin: { asc: "5", desc: "6" },
      attendance: { asc: "7", desc: "8" },
      tag: { asc: "9", desc: "10" }
    };

    const currentSort = sortMap[column];
    
    if (orderBy === currentSort.asc) {
      return t("ascending");
    } else if (orderBy === currentSort.desc) {
      return t("descending");
    }
    return t("click_to_sort");
  };

  const handleViewContact = (contactId: string) => {
    setSelectedContactId(contactId);
    setDialogMode("view");
    setDialogOpen(true);
  };

  const handleEditContact = (contactId: string) => {
    setSelectedContactId(contactId);
    setDialogMode("edit");
    setDialogOpen(true);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Função para obter os filtros ativos
  const getActiveFilters = () => {
    const filters: { label: string; value: string }[] = [];
    
    if (appliedContactNumber) {
      filters.push({ label: t("contact_number"), value: appliedContactNumber });
    }
    if (appliedContactName) {
      filters.push({ label: t("contact_name"), value: appliedContactName });
    }
    if (appliedOriginService && appliedOriginService !== "all") {
      filters.push({ label: t("origin_service"), value: appliedOriginService });
    }
    if (appliedServiceNumber) {
      filters.push({ label: t("service_number"), value: appliedServiceNumber });
    }
    if (appliedLastUser) {
      filters.push({ label: t("last_user"), value: appliedLastUser });
    }
    if (appliedTag) {
      filters.push({ label: t("tag"), value: appliedTag });
    }
    
    return filters;
  };

  const activeFilters = getActiveFilters();
  const hasActiveFilters = activeFilters.length > 0;

  // Função para obter a chave de tradução da coluna ordenada
  const getOrderColumnKey = (orderByValue: string): TranslationKey => {
    const orderMap: { [key: string]: TranslationKey } = {
      "1": "number", "2": "number",
      "3": "alias", "4": "alias",
      "5": "origin", "6": "origin",
      "7": "attendance", "8": "attendance",
      "9": "tag", "10": "tag"
    };
    return orderMap[orderByValue] || "number";
  };

  // Função para verificar se a ordenação é crescente ou decrescente
  const getOrderDirection = (orderByValue: string): 'asc' | 'desc' => {
    const orderNum = parseInt(orderByValue);
    return orderNum % 2 === 1 ? 'asc' : 'desc';
  };

  // Obter informações da ordenação atual
  const currentOrderColumn = getOrderColumnKey(orderBy);
  const currentOrderDirection = getOrderDirection(orderBy);
  const orderDirectionText = currentOrderDirection === 'asc' ? t("ascending") : t("descending");
  const orderDirectionIcon = currentOrderDirection === 'asc' ? '↑' : '↓';

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="p-4 md:p-6 space-y-4 md:space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("contacts_management")}</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            {t("contacts_management_description")}
          </p>
        </div>

        {/* Filtros */}
        <Collapsible open={filtersExpanded} onOpenChange={setFiltersExpanded}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  {t("filters")}
                </CardTitle>
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2"
                    data-testid="button-toggle-filters"
                  >
                    {filtersExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4" />
                        {t("collapse_filters")}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4" />
                        {t("expand_filters")}
                      </>
                    )}
                  </Button>
                </CollapsibleTrigger>
              </div>
            </CardHeader>
            <CollapsibleContent>
              <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("contact_number")}</label>
                <Input
                  data-testid="input-contact-number"
                  placeholder={t("search_by_number")}
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("contact_name")}</label>
                <Input
                  data-testid="input-contact-name"
                  placeholder={t("search_by_name")}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("origin_service")}</label>
                <Select value={originService} onValueChange={setOriginService}>
                  <SelectTrigger data-testid="select-origin-service">
                    <SelectValue placeholder={t("select_service")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="ChatWeb">ChatWeb</SelectItem>
                    <SelectItem value="Facebook">Facebook</SelectItem>
                    <SelectItem value="Instagram">Instagram</SelectItem>
                    <SelectItem value="Telegram">Telegram</SelectItem>
                    <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("service_number")}</label>
                <Input
                  data-testid="input-service-number"
                  placeholder={t("service_number_placeholder")}
                  value={serviceNumber}
                  onChange={(e) => setServiceNumber(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("last_user")}</label>
                <Input
                  data-testid="input-last-user"
                  placeholder={t("last_user_placeholder")}
                  value={lastUser}
                  onChange={(e) => setLastUser(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("tag")}</label>
                <Input
                  data-testid="input-tag"
                  placeholder={t("tag_placeholder")}
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                />
              </div>
            </div>
            
                <div className="flex gap-2">
                  <Button data-testid="button-search" onClick={handleSearch} className="gap-2">
                    <Search className="h-4 w-4" />
                    {t("search")}
                  </Button>
                  <Button data-testid="button-clear" onClick={handleClearFilters} variant="outline">
                    {t("clear_filters")}
                  </Button>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>

        {/* Resultados - Tabela para Desktop */}
        <Card className="hidden md:block">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : error ? (
              <div className="p-6 text-center text-destructive">
                {/* {t("error_loading_contacts")} */}
              </div>
            ) : contacts.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                {t("no_contacts_found")}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => handleSort('number')}
                            className="flex items-center hover:text-foreground transition-colors"
                            data-testid="sort-number"
                          >
                            {t("number")}
                            {getSortIcon('number')}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSortTooltip('number')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => handleSort('alias')}
                            className="flex items-center hover:text-foreground transition-colors"
                            data-testid="sort-alias"
                          >
                            {t("alias")}
                            {getSortIcon('alias')}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSortTooltip('alias')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => handleSort('origin')}
                            className="flex items-center hover:text-foreground transition-colors"
                            data-testid="sort-origin"
                          >
                            {t("origin")}
                            {getSortIcon('origin')}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSortTooltip('origin')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => handleSort('attendance')}
                            className="flex items-center hover:text-foreground transition-colors"
                            data-testid="sort-attendance"
                          >
                            {t("attendance")}
                            {getSortIcon('attendance')}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSortTooltip('attendance')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead>{t("last_message")}</TableHead>
                    <TableHead>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => handleSort('tag')}
                            className="flex items-center hover:text-foreground transition-colors"
                            data-testid="sort-tag"
                          >
                            {t("tag")}
                            {getSortIcon('tag')}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{getSortTooltip('tag')}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map((contact) => (
                    <TableRow key={contact.id_contato} data-testid={`row-contact-${contact.id_contato}`}>
                      <TableCell className="font-mono">
                        {contact.numero_contato}
                      </TableCell>
                      <TableCell>{contact.alias_contato || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{contact.origem_contato}</Badge>
                      </TableCell>
                      <TableCell className="font-mono">
                        {contact.id_atendimento || "-"}
                      </TableCell>
                      <TableCell>
                        {formatDate(contact.horario_ultimamensagem_contato)}
                      </TableCell>
                      <TableCell>
                        {contact.tag_contato ? (
                          <Badge>{contact.tag_contato}</Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button
                            data-testid={`button-view-${contact.id_contato}`}
                            variant="ghost"
                            size="sm"
                            className="gap-1"
                            onClick={() => handleViewContact(contact.id_contato)}
                          >
                            <Eye className="h-4 w-4" />
                            {t("view")}
                          </Button>
                          <Button
                            data-testid={`button-edit-${contact.id_contato}`}
                            variant="ghost"
                            size="sm"
                            className="gap-1"
                            onClick={() => handleEditContact(contact.id_contato)}
                          >
                            <Edit className="h-4 w-4" />
                            {t("edit")}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Resultados - Cards para Mobile */}
        <div className="md:hidden space-y-3">
          {isLoading ? (
            [...Array(5)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))
          ) : error ? (
            <Card>
              <CardContent className="p-6 text-center text-destructive">
                {/* {t("error_loading_contacts")} */}
              </CardContent>
            </Card>
          ) : contacts.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-muted-foreground">
                {t("no_contacts_found")}
              </CardContent>
            </Card>
          ) : (
            contacts.map((contact) => (
              <Card key={contact.id_contato} data-testid={`card-contact-${contact.id_contato}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="font-mono text-sm font-medium truncate">
                        {contact.numero_contato}
                      </div>
                      <div className="text-sm text-muted-foreground truncate">
                        {contact.alias_contato || t("no_name")}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        data-testid={`button-view-mobile-${contact.id_contato}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleViewContact(contact.id_contato)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        data-testid={`button-edit-mobile-${contact.id_contato}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditContact(contact.id_contato)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Paginação e Controles */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Itens por Página + Ordenação + Filtros Ativos (lado esquerdo/cima) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            {/* Itens por Página */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium whitespace-nowrap">{t("items_per_page")}:</label>
              <Select
                value={itemsPerPage.toString()}
                onValueChange={(value) => {
                  setItemsPerPage(Number(value));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[100px]" data-testid="select-items-per-page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Indicador de Ordenação */}
            <div className="flex flex-wrap items-center gap-2 p-2 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800" data-testid="ordering-indicator">
              <span className="text-sm font-medium text-blue-700 dark:text-blue-300">{t("ordering_by")}</span>
              <Badge variant="outline" className="gap-1 bg-white dark:bg-gray-900 border-blue-300 dark:border-blue-700">
                <span className="text-xs font-medium text-blue-700 dark:text-blue-300">{t(currentOrderColumn)}</span>
                <span className="text-xs text-blue-600 dark:text-blue-400">{orderDirectionIcon}</span>
              </Badge>
            </div>
            
            {/* Indicador de Filtros Ativos */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 p-2 bg-muted/50 rounded-lg border" data-testid="active-filters-indicator">
                <span className="text-sm font-medium text-muted-foreground">{t("filtering_by")}</span>
                {activeFilters.map((filter, index) => (
                  <Badge key={index} variant="secondary" className="gap-1">
                    <span className="text-xs font-medium">{filter.label}:</span>
                    <span className="text-xs">{filter.value}</span>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Paginação (lado direito/baixo) */}
          {/* Mostrar controles sempre que há contatos OU quando estamos além da página 1 */}
          {(contacts.length > 0 || currentPage > 1) && (
            <div className="flex gap-2 justify-center sm:justify-end" data-testid="pagination-controls">
              <Button
                data-testid="button-prev-page"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                {t("previous")}
              </Button>
              <div className="flex items-center gap-2 px-3 border rounded-md bg-background">
                <span className="text-sm font-medium" data-testid="current-page-indicator">
                  {t("page")} {currentPage}
                </span>
              </div>
              <Button
                data-testid="button-next-page"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => p + 1)}
                disabled={!hasNextPage}
              >
                {t("next")}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Contact Details Dialog */}
      <ContactDetailsDialog
        contactId={selectedContactId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialMode={dialogMode}
        readOnly={dialogMode === "view"} // Desabilitar edição quando for visualização
      />
    </div>
  );
}
