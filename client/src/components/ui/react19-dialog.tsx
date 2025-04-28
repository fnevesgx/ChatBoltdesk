"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

// Esta é uma versão modificada do Dialog para trabalhar com o React 19
// Ela contém alterações que ajudam a evitar problemas de travamento na UI

// Componente de contexto para garantir limpeza adequada
const DialogMountContext = React.createContext<{
  mounted: boolean;
  setMounted: React.Dispatch<React.SetStateAction<boolean>>;
}>({
  mounted: false,
  setMounted: () => {},
});

// Componente Root modificado que garante desmontagem total do conteúdo
const Dialog = ({ children, ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) => {
  const [mounted, setMounted] = React.useState(false);
  
  // Controlamos o ciclo de vida do diálogo explicitamente
  React.useEffect(() => {
    if (props.open) {
      setMounted(true);
    } else {
      // Desmontamos com delay para permitir animações
      const timer = setTimeout(() => {
        setMounted(false);
      }, 300); // Tempo suficiente para animação completar
      return () => clearTimeout(timer);
    }
  }, [props.open]);
  
  return (
    <DialogMountContext.Provider value={{ mounted, setMounted }}>
      <DialogPrimitive.Root {...props}>
        {children}
      </DialogPrimitive.Root>
    </DialogMountContext.Provider>
  );
};

const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

// Content modificado para lidar melhor com estados de foco
const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const { mounted } = React.useContext(DialogMountContext);
  const contentRef = React.useRef<HTMLDivElement>(null);
  
  // Usamos ref para combinar com o fornecido externamente
  const combinedRef = (node: HTMLDivElement) => {
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
    contentRef.current = node;
  };
  
  // Gerenciamos foco manualmente para evitar problemas de travamento
  React.useEffect(() => {
    if (mounted && contentRef.current) {
      const focusableElements = contentRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      
      if (focusableElements.length > 0) {
        // Apenas se houver elementos focáveis
        (focusableElements[0] as HTMLElement).focus();
      }
    }
  }, [mounted]);

  // Limpamos o foco ao desmontar para evitar loops de foco
  React.useEffect(() => {
    return () => {
      if (document.activeElement instanceof HTMLElement) {
        // Força o foco de volta para o body ao fechar
        document.body.focus();
      }
    };
  }, []);

  if (!mounted) return null;

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={combinedRef}
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
          className
        )}
        onEscapeKeyDown={(e) => {
          // Prevenir múltiplos eventos de Escape
          e.preventDefault();
          if (props.onEscapeKeyDown) {
            props.onEscapeKeyDown(e);
          }
        }}
        onPointerDownOutside={(e) => {
          // Prevenir múltiplos eventos de clique externo
          e.preventDefault();
          if (props.onPointerDownOutside) {
            props.onPointerDownOutside(e);
          }
        }}
        {...props}
      >
        {children}
        <DialogPrimitive.Close 
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
          onClick={(e) => {
            // Garantir que o evento de clique não cause efeitos colaterais
            e.stopPropagation();
          }}
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};