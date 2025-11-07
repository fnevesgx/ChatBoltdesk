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
import { Input } from "@/components/ui/input";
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
  X,
  Save
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  mode: initialMode,
}: ContactDetailsDialogProps) {
  const { t } = useLanguageContext();
  const { toast } = useToast();
  const [mode, setMode] = useState<"view" | "edit">(initialMode);
  const [formData, setFormData] = useState<Partial<Contact>>({});

  // Buscar detalhes do contato
  const { data: contact, isLoading } = useQuery<Contact>({
    queryKey: ["/api/contacts/manage", contactId],
    enabled: !!contactId && open,
  });

  // Reset form data when contact changes
  useEffect(() => {
    if (contact) {
      setFormData(contact);
    }
  }, [contact]);

  // Reset mode when dialog opens
  useEffect(() => {
    if (open) {
      setMode(initialMode);
    }
  }, [open, initialMode]);

  const handleClose = () => {
    setFormData({});
    onOpenChange(false);
  };

  const handleSave = () => {
    // TODO: Implementar a atualização do contato via API
    toast({
      title: t("profileUpdated"),
      description: t("profileUpdatedDesc"),
    });
    handleClose();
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
            {mode === "view" ? t("contactInfo") : t("edit")}
          </DialogTitle>
          <DialogDescription>
            {mode === "view" 
              ? "Visualize as informações do contato" 
              : "Edite as informações do contato"}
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
              <Label htmlFor="contactNumber" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                {t("contact_number")}
              </Label>
              {mode === "view" ? (
                <p className="text-sm font-mono" data-testid="text-contact-number">
                  {contact.ContactNumber}
                </p>
              ) : (
                <Input
                  id="contactNumber"
                  data-testid="input-edit-contact-number"
                  value={formData.ContactNumber || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, ContactNumber: e.target.value })
                  }
                />
              )}
            </div>

            <Separator />

            {/* Contact Name */}
            <div className="space-y-2">
              <Label htmlFor="contactName" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                {t("contact_name")}
              </Label>
              {mode === "view" ? (
                <p className="text-sm" data-testid="text-contact-name">
                  {contact.ContactName || "-"}
                </p>
              ) : (
                <Input
                  id="contactName"
                  data-testid="input-edit-contact-name"
                  value={formData.ContactName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, ContactName: e.target.value })
                  }
                />
              )}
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
          {mode === "view" ? (
            <>
              <Button
                data-testid="button-close-dialog"
                variant="outline"
                onClick={handleClose}
              >
                <X className="h-4 w-4 mr-2" />
                {t("close")}
              </Button>
              <Button
                data-testid="button-edit-mode"
                onClick={() => setMode("edit")}
              >
                {t("edit")}
              </Button>
            </>
          ) : (
            <>
              <Button
                data-testid="button-cancel-edit"
                variant="outline"
                onClick={() => {
                  setMode("view");
                  setFormData(contact || {});
                }}
              >
                {t("cancel")}
              </Button>
              <Button data-testid="button-save-contact" onClick={handleSave}>
                <Save className="h-4 w-4 mr-2" />
                {t("save")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
