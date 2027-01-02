"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MessageCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/tourfy";
import { useWebChatTest } from "@/hooks/useWebChatTest";
import type { PublicWebChat, WebLang } from "@/lib/webchat/config";
import WebChatPanel from "./WebChatPanel";

interface Props {
  config: PublicWebChat;
  lang: WebLang;
  // Texto cuando el chat esta apagado (se dibuja igual, para poder prepararlo).
  off: string | null;
}

// Vista previa de Configuracion: el mismo panel que ve el visitante, y se puede
// probar el bot escribiendo ahi (useWebChatTest, no guarda nada). El boton es
// solo un dibujo del que pone public/chat.js.
export default function WebChatPreview({ config, lang, off }: Props) {
  const t = useTranslations("dashboard.settings.webChat");
  const chat = useWebChatTest(lang, t("testError"));
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const started = chat.messages.length > 0;

  return (
    <>
      <div className="tf-webchat-try">
        <h2 className="label" style={{ margin: 0, color: "var(--text-2)" }}>{t("preview")}</h2>
        {started && (
          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            onClick={() => {
              chat.restart();
              setDraft("");
              setAsking(false);
            }}
          >
            {t("restart")}
          </Button>
        )}
      </div>
      <p className="tf-field-help" style={{ margin: 0 }}>{t("previewSub")}</p>
      <div className="tf-webchat-page" style={{ alignItems: config.side === "left" ? "flex-start" : "flex-end" }}>
        {off && <p className="tf-webchat-off">{off}</p>}
        <div className="tf-webchat-frame">
          <WebChatPanel
            config={config}
            lang={lang}
            messages={chat.messages}
            picking={!started && !asking}
            typing={chat.typing}
            note={chat.team ? t("testTeam") : chat.error}
            draft={draft}
            onDraft={setDraft}
            onSend={(text) => {
              setDraft("");
              chat.send(text);
            }}
            onOther={() => setAsking(true)}
            onRetry={chat.retry}
          />
        </div>
        <span aria-hidden className="tf-webchat-button" style={{ background: config.color, color: config.ink }}>
          <MessageCircle size={22} aria-hidden />
          {config.button[lang]}
        </span>
      </div>
    </>
  );
}
