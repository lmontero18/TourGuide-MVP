"use client";

import { useCallback, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import ChannelIcon from "@/components/conversations/ChannelIcon";
import { Button, Icon } from "@/components/ui/tourfy";
import { useDismiss } from "@/hooks/useDismiss";

export type Channel = "all" | "whatsapp" | "web";
const CHANNELS: Channel[] = ["all", "whatsapp", "web"];

interface ChannelFilterProps {
  value: Channel;
  onChange: (channel: Channel) => void;
}

// Canal de la bandeja, junto al titulo. Un menu y no otra fila de botones: casi
// siempre se miran todos juntos.
export default function ChannelFilter({ value, onChange }: ChannelFilterProps) {
  const t = useTranslations("dashboard.inbox");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const label = (channel: Channel) => (channel === "all" ? t("allChannels") : t(`channels.${channel}`));

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <Button
        variant="ghost"
        size="sm"
        // El texto queda alineado al borde de los controles de abajo.
        style={{ marginRight: -8, ...(value !== "all" ? { color: "var(--text)" } : {}) }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("channelLabel")}: ${label(value)}`}
        onClick={() => setOpen((v) => !v)}
      >
        {value !== "all" && <ChannelIcon channel={value} />}
        {label(value)}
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
              {channel === value && <span style={{ marginLeft: "auto", display: "inline-flex" }}><Icon icon={Check} small /></span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
