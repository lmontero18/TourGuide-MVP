"use client";

import { Toaster as Sonner } from "sonner";
import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import type { AppTheme } from "@/components/layout/theme";

// Avisos (toasts) del panel con el design system. Va dentro de .tf-theme para
// usar los tokens; el Toaster de la raiz no se muestra en el panel
// (components/layout/RootToaster.tsx).
export function Toaster({ theme }: { theme: AppTheme }) {
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      offset={16}
      mobileOffset={{ bottom: 72 }}
      closeButton
      gap={8}
      icons={{
        success: <CircleCheck className="tf-ic" />,
        error: <CircleAlert className="tf-ic" />,
        warning: <TriangleAlert className="tf-ic" />,
        info: <Info className="tf-ic" />,
        loading: <LoaderCircle className="tf-ic tf-spin" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "tf-toast",
          content: "tf-toast-content",
          title: "tf-toast-title",
          description: "tf-toast-desc",
          icon: "tf-toast-icon",
          closeButton: "tf-toast-close",
          actionButton: "tf-btn tf-btn--secondary tf-btn--sm",
          cancelButton: "tf-btn tf-btn--ghost tf-btn--sm",
          success: "tf-toast--success",
          error: "tf-toast--error",
          warning: "tf-toast--warning",
          info: "tf-toast--info",
        },
      }}
    />
  );
}
