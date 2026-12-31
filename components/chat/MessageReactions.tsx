"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus, Smile } from "lucide-react";
import { Icon } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";
import { QUICK_REACTIONS, reactionBadge } from "@/lib/reactions";
import { cn } from "@/lib/utils";

// La lista completa pesa: se baja recien al tocar "+".
const EmojiPicker = dynamic(() => import("./EmojiPicker"), { ssr: false });

export interface MessageReactionsProps {
  client: string | null;
  agent: string | null;
  clientName: string;
  enabled: boolean;
  // null = quitar la reaccion.
  onReact: (emoji: string | null) => void;
  out: boolean;
  children: ReactNode;
}

type Panel = "bar" | "picker" | "details";

// Alto y ancho de cada panel, para ubicarlo antes de que se dibuje.
const SIZE: Record<Panel, { w: number; h: number }> = {
  bar: { w: 316, h: 52 },
  picker: { w: 336, h: 380 },
  details: { w: 240, h: 56 },
};
const GAP = 6;
const EDGE = 8;

// Reacciones como en WhatsApp Web: la carita sale al pasar el mouse, abre la
// barra de seis emojis y "+" abre todos. La reaccion queda pegada abajo del
// mensaje; tocarla dice quien la puso y deja quitar la propia.
export default function MessageReactions({ client, agent, clientName, enabled, onReact, out, children }: MessageReactionsProps) {
  const t = useTranslations("dashboard.chat.reactions");
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const smileyRef = useRef<HTMLButtonElement>(null);
  const badgeRef = useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [style, setStyle] = useState<CSSProperties>({});
  const close = useCallback(() => setPanel(null), []);
  useDismiss(ref, panel !== null, close);

  // Los paneles van con position fixed (el chat recorta lo que se sale), asi
  // que al mover el chat se cierran. El scroll de los emojis no cuenta.
  useEffect(() => {
    if (!panel) return;
    const onScroll = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(".tf-react-panel")) return;
      close();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [panel, close]);

  // Centrado en el boton y arriba de el; si no cabe, abajo.
  const open = (next: Panel, anchor: HTMLElement | null) => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const { w, h: base } = SIZE[next];
    // Una fila de 48 px por cada quien reacciono.
    const h = next === "details" && client && agent ? base + 48 : base;
    const top = anchor.closest(".tf-chat")?.getBoundingClientRect().top ?? 0;
    const center = r.left + r.width / 2;
    const left = Math.max(EDGE, Math.min(center - w / 2, window.innerWidth - w - EDGE));
    const above = r.top - GAP - h >= top;
    const y = above ? r.top - GAP - h : Math.max(EDGE, Math.min(r.bottom + GAP, window.innerHeight - h - EDGE));
    setStyle({ left, top: y, width: w, height: h, transformOrigin: `${center - left}px ${above ? "100%" : "0%"}` });
    setPanel(next);
  };

  const pick = (emoji: string) => {
    close();
    // Tocar la que ya esta puesta la quita.
    onReact(emoji === agent ? null : emoji);
  };

  const badge = reactionBadge(client, agent);
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 30 };
  const bounce = (delay = 0) => (reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 600, damping: 17, delay });

  return (
    <div ref={ref} className={cn("tf-react", out && "tf-react--out", panel && "is-open")}>
      <div className="tf-react-body">
        {children}
        {enabled && (
          <button
            ref={smileyRef}
            type="button"
            className="tf-react-smiley"
            aria-label={t("react")}
            title={t("react")}
            aria-expanded={panel === "bar" || panel === "picker"}
            onClick={() => (panel ? close() : open("bar", smileyRef.current))}
          >
            <Icon icon={Smile} />
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {badge.count > 0 && (
          <motion.button
            ref={badgeRef}
            type="button"
            className="tf-react-badge"
            aria-label={`${t("view")}: ${badge.emojis.join(" ")}`}
            aria-expanded={panel === "details"}
            onClick={() => (panel ? close() : open("details", badgeRef.current))}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0, transition: { duration: reduced ? 0 : 0.14 } }}
            transition={bounce()}
          >
            {badge.emojis.map((e) => (
              // key por emoji: al cambiarla, la nueva entra con su salto.
              <motion.span key={e} initial={{ scale: 0.2 }} animate={{ scale: 1 }} transition={bounce()}>
                {e}
              </motion.span>
            ))}
            {badge.count > badge.emojis.length && <span className="tf-react-count tf-num">{badge.count}</span>}
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {panel === "bar" && (
          <motion.div
            key="bar"
            role="dialog"
            aria-label={t("react")}
            className="tf-react-panel tf-react-bar"
            style={style}
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
            transition={spring}
          >
            {QUICK_REACTIONS.map((e, i) => (
              <motion.button
                key={e}
                type="button"
                className={cn("tf-react-quick", e === agent && "is-mine")}
                aria-label={e}
                aria-pressed={e === agent}
                onClick={() => pick(e)}
                initial={{ scale: 0, y: 14 }}
                animate={{ scale: 1, y: 0, transition: bounce(0.03 + i * 0.03) }}
                whileHover={{ scale: 1.25, y: -3, transition: bounce() }}
                whileTap={{ scale: 0.9 }}
              >
                {e}
              </motion.button>
            ))}
            <motion.button
              type="button"
              className="tf-react-more"
              aria-label={t("more")}
              title={t("more")}
              onClick={() => open("picker", smileyRef.current)}
              initial={{ scale: 0 }}
              animate={{ scale: 1, transition: bounce(0.03 + QUICK_REACTIONS.length * 0.03) }}
            >
              <Icon icon={Plus} />
            </motion.button>
          </motion.div>
        )}
        {panel === "picker" && (
          <motion.div
            key="picker"
            role="dialog"
            aria-label={t("more")}
            className="tf-react-panel tf-react-picker"
            style={style}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
            transition={spring}
          >
            <EmojiPicker onPick={pick} />
          </motion.div>
        )}
        {panel === "details" && badge.count > 0 && (
          <motion.div
            key="details"
            role="dialog"
            aria-label={t("view")}
            className="tf-react-panel tf-react-details"
            style={style}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
            transition={spring}
          >
            {agent && (
              <button type="button" className="tf-react-row" disabled={!enabled} onClick={() => pick(agent)}>
                <span className="tf-react-row-text">
                  <span>{t("yourAgency")}</span>
                  {enabled && <span className="caption">{t("tapToRemove")}</span>}
                </span>
                <span className="tf-react-row-emoji">{agent}</span>
              </button>
            )}
            {client && (
              <div className="tf-react-row">
                <span className="tf-react-row-text">
                  <span>{clientName}</span>
                </span>
                <span className="tf-react-row-emoji">{client}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
