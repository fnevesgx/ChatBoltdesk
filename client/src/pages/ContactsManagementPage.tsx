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
import { Search, Filter, ChevronLeft, ChevronRight, Eye, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import ContactDetailsDialog from "@/components/ContactDetailsDialog";

interface Contact {
  ContactId: string;
  ContactNumber: string;
  ContactName: string;
  ContactOriginService: string;
  ContactServiceNumber: string;
  ContactLastUser: string;
  ContactTag: string;
  ContactLastInteraction: string;
  ContactStatus: string;
}

interface ContactsResponse {
  ReturnContacts: Contact[];
  ReturnContactsCount: number;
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
  
  // Ordenação
  const [orderBy, setOrderBy] = useState("ContactLastInteraction");
  
  // Dialog de detalhes do contato
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"view" | "edit">("view");

  // Construir query params
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    if (contactNumber) params.append("ContactNumber", contactNumber);
    if (contactName) params.append("ContactName", contactName);
    if (originService) params.append("ContactOriginService", originService);
    if (serviceNumber) params.append("ContacServicetNumber", serviceNumber);
    if (lastUser) params.append("ContactLastUser", lastUser);
    if (tag) params.append("ContactTag", tag);
    if (orderBy) params.append("OrderBy", orderBy);
    params.append("Skip", ((currentPage - 1) * itemsPerPage).toString());
    params.append("Count", itemsPerPage.toString());
    return params.toString();
  };

  // Buscar contatos
  const { data, isLoading, error, refetch } = useQuery<ContactsResponse>({
    queryKey: ["/api/contacts/manage", buildQueryParams()],
  });

  const contacts = data?.ReturnContacts || [];
  const totalContacts = data?.ReturnContactsCount || 0;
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

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">{t("contacts_management")}</h1>
          <p className="text-muted-foreground mt-1">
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
                    <SelectItem value="">Todos</SelectItem>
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

        {/* Ordenação */}
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">{t("sort_by")}:</span>
          <Select value={orderBy} onValueChange={setOrderBy}>
            <SelectTrigger data-testid="select-sort-by" className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ContactLastInteraction">{t("last_interaction")}</SelectItem>
              <SelectItem value="ContactName">{t("name")}</SelectItem>
              <SelectItem value="ContactNumber">{t("number")}</SelectItem>
              <SelectItem value="ContactOriginService">{t("service")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabela */}
        <Card>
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
                    <TableHead>{t("name")}</TableHead>
                    <TableHead>{t("service")}</TableHead>
                    <TableHead>{t("service_number")}</TableHead>
                    <TableHead>{t("last_user")}</TableHead>
                    <TableHead>{t("tag")}</TableHead>
                    <TableHead>{t("last_interaction")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contacts.map((contact) => (
                    <TableRow key={contact.ContactId} data-testid={`row-contact-${contact.ContactId}`}>
                      <TableCell className="font-mono">
                        {contact.ContactNumber}
                      </TableCell>
                      <TableCell>{contact.ContactName || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{contact.ContactOriginService}</Badge>
                      </TableCell>
                      <TableCell className="font-mono">
                        {contact.ContactServiceNumber || "-"}
                      </TableCell>
                      <TableCell>{contact.ContactLastUser || "-"}</TableCell>
                      <TableCell>
                        {contact.ContactTag ? (
                          <Badge>{contact.ContactTag}</Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>
                        {formatDate(contact.ContactLastInteraction)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            contact.ContactStatus === "Active"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {contact.ContactStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            data-testid={`button-view-${contact.ContactId}`}
                            variant="ghost"
                            size="sm"
                            className="gap-1"
                            onClick={() => handleViewContact(contact.ContactId)}
                          >
                            <Eye className="h-4 w-4" />
                            {t("view")}
                          </Button>
                          <Button
                            data-testid={`button-edit-${contact.ContactId}`}
                            variant="ghost"
                            size="sm"
                            className="gap-1"
                            onClick={() => handleEditContact(contact.ContactId)}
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
        mode={dialogMode}
      />
    </div>
  );
}
