"use client";

import { useCallback, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import { Badge, Button, Icon } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";

export type Channel = "all" | "whatsapp" | "web";
const CHANNELS: Channel[] = ["all", "whatsapp", "web"];

interface ChannelFilterProps {
  value: Channel;
  onChange: (channel: Channel) => void;
  // Chats sin leer de cada canal.
  unread: Record<Exclude<Channel, "all">, number>;
}

// Canal de la bandeja, junto al titulo. Un menu y no otra fila de botones: casi
// siempre se miran todos juntos.
export default function ChannelFilter({ value, onChange, unread }: ChannelFilterProps) {
  const t = useTranslations("dashboard.inbox");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const label = (channel: Channel) => (channel === "all" ? t("allChannels") : t(`channels.${channel}`));

  // Mirando un solo canal: avisa que entro algo por el otro, que no se ve en la lista.
  const elsewhere = value === "all" ? 0 : unread[value === "web" ? "whatsapp" : "web"];

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <Button
        variant="ghost"
        size="sm"
        // El texto queda alineado al borde de los controles de abajo.
        style={{ marginRight: -8, ...(value !== "all" ? { color: "var(--text)" } : {}) }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("channelLabel")}: ${label(value)}${elsewhere > 0 ? `. ${t("unreadElsewhere", { count: elsewhere })}` : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        {value !== "all" && <ChannelIcon channel={value} />}
        {label(value)}
        {elsewhere > 0 && <span className="tf-badge tf-badge--dot" title={t("unreadElsewhere", { count: elsewhere })} />}
        <Icon icon={ChevronDown} small />
      </Button>
      {open && (
        <div className="tf-menu" role="menu" aria-label={t("channelLabel")} style={{ top: "calc(100% + 4px)", right: 0 }}>
          {CHANNELS.map((channel) => (
            <button
              key={channel}
              type="button"
              role="menuitemradio"
              aria-checked={channel === value}
              className="tf-menu-item"
              onClick={() => {
                onChange(channel);
                close();
              }}
            >
              {channel !== "all" && <ChannelIcon channel={channel} />}
              {label(channel)}
              <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 8 }}>
                {channel !== "all" && unread[channel] > 0 && (
                  <Badge attention className="tf-badge--sm">
                    <span aria-hidden="true">{unread[channel] > 99 ? "99+" : unread[channel]}</span>
                    <span className="tf-sr">{t("unreadChats", { count: unread[channel] })}</span>
                  </Badge>
                )}
                {channel === value && <Icon icon={Check} small />}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
