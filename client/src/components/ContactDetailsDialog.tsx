import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  User, 
  Phone, 
  MessageSquare, 
  Clock, 
  Tag,
  X
} from "lucide-react";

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

interface ContactDetailsDialogProps {
  contactId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "view" | "edit";
}

export default function ContactDetailsDialog({
  contactId,
  open,
  onOpenChange,
}: Omit<ContactDetailsDialogProps, "mode">) {
  const { t } = useLanguageContext();

  // Buscar detalhes do contato
  const { data: contact, isLoading } = useQuery<Contact>({
    queryKey: [`/api/contacts/manage/${contactId}`],
    enabled: !!contactId && open,
  });

  const handleClose = () => {
    onOpenChange(false);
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
            Visualize as informações do contato
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : contact ? (
          <div className="space-y-6 py-4">
            {/* Contact Number */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                {t("contact_number")}
              </Label>
              <p className="text-sm font-mono" data-testid="text-contact-number">
                {contact.ContactNumber}
              </p>
            </div>

            <Separator />

            {/* Contact Name */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="h-4 w-4" />
                {t("contact_name")}
              </Label>
              <p className="text-sm" data-testid="text-contact-name">
                {contact.ContactName || "-"}
              </p>
            </div>

            <Separator />

            {/* Origin Service */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                {t("origin_service")}
              </Label>
              <Badge variant="outline" data-testid="badge-origin-service">
                {contact.ContactOriginService}
              </Badge>
            </div>

            <Separator />

            {/* Service Number */}
            <div className="space-y-2">
              <Label>{t("service_number")}</Label>
              <p className="text-sm font-mono" data-testid="text-service-number">
                {contact.ContactServiceNumber || "-"}
              </p>
            </div>

            <Separator />

            {/* Last User */}
            <div className="space-y-2">
              <Label>{t("last_user")}</Label>
              <p className="text-sm" data-testid="text-last-user">
                {contact.ContactLastUser || "-"}
              </p>
            </div>

            <Separator />

            {/* Tag */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                {t("tag")}
              </Label>
              {contact.ContactTag ? (
                <Badge data-testid="badge-contact-tag">{contact.ContactTag}</Badge>
              ) : (
                <p className="text-sm text-muted-foreground">-</p>
              )}
            </div>

            <Separator />

            {/* Last Interaction */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {t("last_interaction")}
              </Label>
              <p className="text-sm" data-testid="text-last-interaction">
                {formatDate(contact.ContactLastInteraction)}
              </p>
            </div>

            <Separator />

            {/* Status */}
            <div className="space-y-2">
              <Label>{t("status")}</Label>
              <Badge
                data-testid="badge-contact-status"
                variant={
                  contact.ContactStatus === "Active" ? "default" : "secondary"
                }
              >
                {contact.ContactStatus}
              </Badge>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">
            {t("no_contacts_found")}
          </div>
        )}

        <DialogFooter>
          <Button
            data-testid="button-close-dialog"
            variant="outline"
            onClick={handleClose}
          >
            <X className="h-4 w-4 mr-2" />
            {t("close")}
          </Button>
          {/* Modo de edição desabilitado até implementar API de atualização */}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
