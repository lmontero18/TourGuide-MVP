"use client";

import { useParams } from "next/navigation";
import ConversationList from "@/components/conversations/ConversationList";
import InboxList from "@/components/conversations/InboxList";
import { hasFeature } from "@/lib/features";
import { useAuth } from "@/hooks/useAuth";

// La lista vive en el layout, no en cada pagina: Next no re-monta los layouts
// al navegar entre rutas hijas, asi que pasar de una conversacion a otra solo
// cambia el panel derecho. Antes cada click re-montaba la lista, que volvia a
// pedir todas las conversaciones y reabria su canal de realtime.
// Grilla del diseño (01-Main): bandeja de 340 px | chat | ficha.
export default function ConversationsLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ id?: string }>();
  const activeId = params.id;
  const { featureFlags } = useAuth();

  return (
    <div className="tf-conv" data-open={activeId ? "true" : undefined}>
      <div className="tf-conv-list">
        {hasFeature(featureFlags, "inboxPreview") ? <InboxList activeId={activeId} /> : <ConversationList activeId={activeId} />}
      </div>
      <div className="tf-conv-main">{children}</div>
    </div>
  );
}
