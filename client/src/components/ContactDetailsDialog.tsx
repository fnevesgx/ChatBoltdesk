import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLanguageContext } from "@/lib/LanguageContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  User, 
  Phone, 
  MessageSquare, 
  Clock, 
  Tag,
  X,
  Edit,
  Save,
  XCircle
} from "lucide-react";

interface Contact {
  id_contato: string;
  numero_contato: string;
  alias_contato: string;
  origem_contato: string;
  numero_atendimento: string;
  ultimo_usuario: string;
  tag_contato: string;
  horario_ultimamensagem_contato: string;
  situacao_atendimento: string;
}

interface ContactDetailsDialogProps {
  contactId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: "view" | "edit";
}

export default function ContactDetailsDialog({
  contactId,
  open,
  onOpenChange,
  initialMode = "view",
}: ContactDetailsDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  
  // Estado para modo de visualização/edição
  const [isEditMode, setIsEditMode] = useState(initialMode === "edit");
  
  // Estados para campos editáveis
  const [contactName, setContactName] = useState("");
  const [serviceNumber, setServiceNumber] = useState("");
  const [lastUser, setLastUser] = useState("");
  const [contactTag, setContactTag] = useState("");

  // Buscar detalhes do contato
  const { data, isLoading, error, refetch } = useQuery<{ Contact: Contact; Messages: any[] }>({
    queryKey: [`/api/contacts/manage/${contactId}`],
    enabled: !!contactId && open,
  });

  const contact = data?.Contact;
  const hasError = error || (data && (!contact || !contact.id_contato));

  // Resetar modo de edição quando abrir o dialog com novo modo inicial
  useEffect(() => {
    if (open) {
      setIsEditMode(initialMode === "edit");
    }
  }, [open, initialMode]);

  // Atualizar estados quando os dados do contato forem carregados
  useEffect(() => {
    if (contact) {
      setContactName(contact.alias_contato || "");
      setServiceNumber(contact.numero_atendimento || "");
      setLastUser(contact.ultimo_usuario || "");
      setContactTag(contact.tag_contato || "");
    }
  }, [contact]);

  // Mutation para atualizar contato
  const updateMutation = useMutation({
    mutationFn: async (updateData: any) => {
      return await apiRequest(`/api/contacts/manage/${contactId}`, {
        method: "PUT",
        body: JSON.stringify(updateData),
      });
    },
    onSuccess: () => {
      toast({
        title: "Contato atualizado",
        description: "As informações do contato foram atualizadas com sucesso.",
      });
      setIsEditMode(false);
      refetch();
      // Invalidar cache da lista de contatos
      queryClient.invalidateQueries({ queryKey: ["/api/contacts/manage"] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar contato",
        description: error.message || "Não foi possível atualizar o contato.",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setIsEditMode(false);
    onOpenChange(false);
  };

  const handleEdit = () => {
    setIsEditMode(true);
  };

  const handleCancelEdit = () => {
    // Restaurar valores originais
    if (contact) {
      setContactName(contact.alias_contato || "");
      setServiceNumber(contact.numero_atendimento || "");
      setLastUser(contact.ultimo_usuario || "");
      setContactTag(contact.tag_contato || "");
    }
    setIsEditMode(false);
  };

  const handleSave = () => {
    updateMutation.mutate({
      alias_contato: contactName,
      numero_atendimento: serviceNumber,
      ultimo_usuario: lastUser,
      tag_contato: contactTag,
    });
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-contact-details">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {t("contactInfo")}
          </DialogTitle>
          <DialogDescription>
            {isEditMode ? "Edite as informações do contato" : "Visualize as informações do contato"}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : hasError ? (
          <div className="py-8 text-center">
            <div className="text-destructive mb-2">
              ⚠️ Não foi possível carregar os dados do contato
            </div>
            <p className="text-sm text-muted-foreground">
              O contato pode não existir ou você não tem permissão para visualizá-lo.
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              ID do contato: {contactId}
            </p>
          </div>
        ) : contact ? (
          <div className="space-y-6 py-4">
            {/* Contact Number - SEMPRE READ-ONLY */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                {t("contact_number")}
              </Label>
              <p className="text-sm font-mono" data-testid="text-contact-number">
                {contact.numero_contato}
              </p>
            </div>

            <Separator />

            {/* Contact Name - EDITÁVEL */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="h-4 w-4" />
                {t("contact_name")}
              </Label>
              {isEditMode ? (
                <Input
                  data-testid="input-contact-name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder={t("contact_name")}
                />
              ) : (
                <p className="text-sm" data-testid="text-contact-name">
                  {contact.alias_contato || "-"}
                </p>
              )}
            </div>

            <Separator />

            {/* Origin Service - READ-ONLY */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                {t("origin_service")}
              </Label>
              <Badge variant="outline" data-testid="badge-origin-service">
                {contact.origem_contato}
              </Badge>
            </div>

            <Separator />

            {/* Service Number - EDITÁVEL */}
            <div className="space-y-2">
              <Label>{t("service_number")}</Label>
              {isEditMode ? (
                <Input
                  data-testid="input-service-number"
                  value={serviceNumber}
                  onChange={(e) => setServiceNumber(e.target.value)}
                  placeholder={t("service_number")}
                />
              ) : (
                <p className="text-sm font-mono" data-testid="text-service-number">
                  {contact.numero_atendimento || "-"}
                </p>
              )}
            </div>

            <Separator />

            {/* Last User - EDITÁVEL */}
            <div className="space-y-2">
              <Label>{t("last_user")}</Label>
              {isEditMode ? (
                <Input
                  data-testid="input-last-user"
                  value={lastUser}
                  onChange={(e) => setLastUser(e.target.value)}
                  placeholder={t("last_user")}
                />
              ) : (
                <p className="text-sm" data-testid="text-last-user">
                  {contact.ultimo_usuario || "-"}
                </p>
              )}
            </div>

            <Separator />

            {/* Tag - EDITÁVEL */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                {t("tag")}
              </Label>
              {isEditMode ? (
                <Input
                  data-testid="input-contact-tag"
                  value={contactTag}
                  onChange={(e) => setContactTag(e.target.value)}
                  placeholder={t("tag")}
                />
              ) : contact.tag_contato ? (
                <Badge data-testid="badge-contact-tag">{contact.tag_contato}</Badge>
              ) : (
                <p className="text-sm text-muted-foreground">-</p>
              )}
            </div>

            <Separator />

            {/* Last Interaction - READ-ONLY */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {t("last_interaction")}
              </Label>
              <p className="text-sm" data-testid="text-last-interaction">
                {formatDate(contact.horario_ultimamensagem_contato)}
              </p>
            </div>

            <Separator />

            {/* Status - READ-ONLY */}
            <div className="space-y-2">
              <Label>{t("status")}</Label>
              <Badge
                data-testid="badge-contact-status"
                variant={
                  contact.situacao_atendimento === "aberto" ? "default" : "secondary"
                }
              >
                {contact.situacao_atendimento}
              </Badge>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            {t("no_contacts_found")}
          </div>
        )}

        <DialogFooter>
          {isEditMode ? (
            <>
              <Button
                data-testid="button-cancel-edit"
                variant="outline"
                onClick={handleCancelEdit}
                disabled={updateMutation.isPending}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
              <Button
                data-testid="button-save-contact"
                onClick={handleSave}
                disabled={updateMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                {updateMutation.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </>
          ) : (
            <>
              <Button
                data-testid="button-edit-contact"
                variant="default"
                onClick={handleEdit}
              >
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </Button>
              <Button
                data-testid="button-close-dialog"
                variant="outline"
                onClick={handleClose}
              >
                <X className="h-4 w-4 mr-2" />
                {t("close")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
