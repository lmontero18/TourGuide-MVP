"use client";

import { useTranslations } from "next-intl";
import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/tourfy";

// Panel derecho sin conversacion seleccionada. La bandeja vive en
// conversations/layout.tsx.
export default function ConversationsPage() {
  const t = useTranslations("dashboard.conversations");
  return (
    <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: 32, background: "var(--surface-2)" }}>
      <EmptyState icon={MessageSquare} title={t("empty.title")}>
        {t("empty.sub")}
      </EmptyState>
    </div>
  );
}
