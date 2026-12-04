import { useTranslations } from "next-intl";
import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/tourfy";
import LoadingRegion from "./LoadingRegion";

/**
 * Panel derecho de /conversations sin conversacion elegida. Es contenido
 * estatico, asi que se muestra tal cual (mismo markup que conversations/page)
 * y el cambio a la pagina real no se nota.
 */
export default function ConversationsEmptySkeleton() {
  const t = useTranslations("dashboard.conversations");
  return (
    <LoadingRegion className="h-full">
      <div
        aria-hidden
        style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: 32, background: "var(--surface-2)" }}
      >
        <EmptyState icon={MessageSquare} title={t("empty.title")}>
          {t("empty.sub")}
        </EmptyState>
      </div>
    </LoadingRegion>
  );
}
