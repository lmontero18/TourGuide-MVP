"use client";

import { MessageCircle } from "lucide-react";
import type { PublicWebChat, WebLang } from "@/lib/webchat/config";
import WebChatPanel from "./WebChatPanel";

interface Props {
  config: PublicWebChat;
  lang: WebLang;
  // Texto cuando el chat esta apagado (se dibuja igual, para poder prepararlo).
  off: string | null;
}

// Vista previa de Configuracion: el mismo panel que ve el visitante, sin poder
// escribir (inert), y el boton como lo dibuja public/chat.js.
export default function WebChatPreview({ config, lang, off }: Props) {
  return (
    <div className="tf-webchat-page" style={{ alignItems: config.side === "left" ? "flex-start" : "flex-end" }}>
      {off && <p className="tf-webchat-off">{off}</p>}
      <div inert className="tf-webchat-frame">
        <WebChatPanel config={config} lang={lang} messages={[]} picking draft="" />
      </div>
      <span className="tf-webchat-button" style={{ background: config.color, color: config.ink }}>
        <MessageCircle size={22} aria-hidden />
        {config.button[lang]}
      </span>
    </div>
  );
}
