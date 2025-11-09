import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguageContext } from "@/lib/LanguageContext";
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
import { Search, Filter, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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

export default function ContactsManagementPage() {
  const { t } = useLanguageContext();
  
  // Filtros
  const [contactNumber, setContactNumber] = useState("");
  const [contactName, setContactName] = useState("");
  const [originService, setOriginService] = useState("");
  const [serviceNumber, setServiceNumber] = useState("");
  const [lastUser, setLastUser] = useState("");
  const [tag, setTag] = useState("");
  
  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  
  // Dialog de detalhes do contato
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Construir query params
  // IMPORTANTE: API RuBOT sempre espera receber os 6 campos de pesquisa (mesmo que vazios)
  // e na ordem específica
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    // Campos de pesquisa obrigatórios (sempre enviados, mesmo vazios, na ordem correta)
    params.append("ContactNumber", contactNumber || "");
    params.append("ContactName", contactName || "");
    params.append("ContactOriginService", (originService && originService !== "all") ? originService : "");
    params.append("ContacServicetNumber", serviceNumber || ""); // Note: typo intencional da API
    params.append("ContactLastUser", lastUser || "");
    params.append("ContactTag", tag || "");
    // Parâmetros de paginação e ordenação
    params.append("OrderBy", "1");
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
  
  const totalContacts = contacts.length;
  const totalPages = Math.ceil(totalContacts / itemsPerPage);

  const handleSearch = () => {
    setCurrentPage(1);
    refetch();
  };

  const handleClearFilters = () => {
    setContactNumber("");
    setContactName("");
    setOriginService("");
    setServiceNumber("");
    setLastUser("");
    setTag("");
    setCurrentPage(1);
  };

  const handleViewContact = (contactId: string) => {
    setSelectedContactId(contactId);
    setDialogOpen(true);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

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
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              {t("filters")}
            </CardTitle>
          </CardHeader>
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
                    <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                    <SelectItem value="Instagram">Instagram</SelectItem>
                    <SelectItem value="Telegram">Telegram</SelectItem>
                    <SelectItem value="Facebook">Facebook</SelectItem>
                    <SelectItem value="WebChat">WebChat</SelectItem>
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
        </Card>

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
                {t("error_loading_contacts")}
              </div>
            ) : contacts.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                {t("no_contacts_found")}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("number")}</TableHead>
                    <TableHead>{t("alias")}</TableHead>
                    <TableHead>{t("origin")}</TableHead>
                    <TableHead>{t("service_number")}</TableHead>
                    <TableHead>{t("last_message")}</TableHead>
                    <TableHead>{t("tag")}</TableHead>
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
                {t("error_loading_contacts")}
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
                    <Button
                      data-testid={`button-view-mobile-${contact.id_contato}`}
                      size="sm"
                      onClick={() => handleViewContact(contact.id_contato)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      {t("view")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t("showing")} {(currentPage - 1) * itemsPerPage + 1} {t("to")}{" "}
              {Math.min(currentPage * itemsPerPage, totalContacts)} {t("of")}{" "}
              {totalContacts} {t("contacts")}
            </p>
            <div className="flex gap-2">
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
              <div className="flex items-center gap-2 px-3">
                <span className="text-sm">
                  {t("page")} {currentPage} {t("of")} {totalPages}
                </span>
              </div>
              <Button
                data-testid="button-next-page"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                {t("next")}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Contact Details Dialog */}
      <ContactDetailsDialog
        contactId={selectedContactId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}
