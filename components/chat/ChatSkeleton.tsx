import { Skeleton } from "@/components/ui/skeleton";
import LoadingRegion from "@/components/skeletons/LoadingRegion";
import { ButtonSkeleton } from "@/components/skeletons/primitives";
import { cn } from "@/lib/utils";

// Conversacion tipica: el cliente pregunta (izquierda), el bot y el agente
// responden (derecha, con su nombre arriba). Lineas por burbuja = alto
// parecido al real.
const BUBBLES: { from: "client" | "bot" | "agent"; lines: string[] }[] = [
  { from: "client", lines: ["w-44"] },
  { from: "bot", lines: ["w-64", "w-40"] },
  { from: "client", lines: ["w-36"] },
  { from: "bot", lines: ["w-56", "w-48", "w-28"] },
  { from: "client", lines: ["w-52"] },
  { from: "agent", lines: ["w-32"] },
];

// Mismas clases que MessageBubble (.tf-msg / .tf-bubble) dentro de .tf-chat.
function Bubbles() {
  return (
    <>
      <div className="tf-sys" aria-hidden>
        <Skeleton className="h-2.5 w-16" />
      </div>
      {BUBBLES.map((b, i) => {
        const out = b.from !== "client";
        return (
          <div key={i} className={cn("tf-msg", out ? "tf-msg--out" : "tf-msg--in")} aria-hidden>
            {out && (
              <div className={cn("tf-msg-who", b.from === "bot" && "tf-msg-who--bot")}>
                <div className="flex h-4 items-center"><Skeleton className="h-2.5 w-12" /></div>
              </div>
            )}
            <div className={cn("tf-bubble", b.from === "bot" && "tf-bubble--bot", b.from === "agent" && "tf-bubble--agent")}>
              {b.lines.map((w, j) => (
                <div key={j} className="flex h-5 items-center">
                  <Skeleton className={`h-3 ${w} max-w-full`} />
                </div>
              ))}
            </div>
            <div className="tf-msg-meta">
              <div className="flex h-4 items-center"><Skeleton className="h-2.5 w-9" /></div>
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Solo las burbujas — para el .tf-chat de un ChatWindow ya montado. */
export function ChatMessagesSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-3">
      <Bubbles />
    </LoadingRegion>
  );
}

/** Panel de chat completo (como ChatWindow): encabezado, mensajes y campo para escribir. */
export default function ChatSkeleton() {
  return (
    <LoadingRegion className="flex h-full flex-col bg-[var(--surface-2)]">
      {/* Encabezado: contacto + Tomar control / Asignar / Resolver / menu */}
      <div
        aria-hidden
        style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 20px", borderBottom: "1px solid var(--border)" }}
      >
        <Skeleton className="tf-mobile-only size-7" style={{ borderRadius: "var(--radius-md)" }} />
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          <div className="flex h-5 items-center"><Skeleton className="h-3.5 w-32" /></div>
          <div className="flex h-4 items-center"><Skeleton className="h-2.5 w-28" /></div>
        </div>
        <div className="tf-row" style={{ flexWrap: "nowrap", flex: "none" }}>
          <ButtonSkeleton w="w-36" />
          <Skeleton className="h-8 w-10" style={{ borderRadius: "var(--radius-md)" }} />
          <ButtonSkeleton w="w-12" />
          <ButtonSkeleton w="w-9" />
        </div>
      </div>

      {/* Mensajes */}
      <div className="tf-chat" style={{ flex: 1, overflow: "hidden", padding: 20 }}>
        <Bubbles />
      </div>

      {/* Campo para escribir (ChatInput): adjuntar + texto de 2 lineas + enviar */}
      <div aria-hidden style={{ padding: "12px 20px 20px" }}>
        <div className="tf-input" style={{ height: "auto", alignItems: "flex-end", padding: 6, gap: 6 }}>
          <ButtonSkeleton w="w-9" />
          <div style={{ flex: 1, height: 52, display: "flex", alignItems: "center", padding: "6px 4px" }}>
            <Skeleton className="h-3 w-48 max-w-full" />
          </div>
          <ButtonSkeleton w="w-9" />
        </div>
      </div>
    </LoadingRegion>
  );
}
