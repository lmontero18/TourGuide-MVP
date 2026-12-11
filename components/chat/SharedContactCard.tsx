"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Copy, UserRound } from "lucide-react";
import type { SharedContact } from "@/lib/whatsapp/placeholders";

interface SharedContactCardProps {
  contacts: SharedContact[];
}

// Contacto que alguien compartio por WhatsApp: nombre, telefono y copiar.
export default function SharedContactCard({ contacts }: SharedContactCardProps) {
  const t = useTranslations("dashboard.chat");
  const list = contacts.length ? contacts : [{ name: null, phone: null }];

  const copy = (phone: string) => {
    navigator.clipboard
      .writeText(phone)
      .then(() => toast.success(t("phoneCopied")))
      .catch(() => toast.error(t("phoneCopyFailed")));
  };

  return (
    <div className="tf-contact-card">
      <div className="tf-contact-card-label">{t(list.length > 1 ? "sharedContacts" : "sharedContact")}</div>
      {list.map((c, i) => (
        <div key={i} className="tf-contact-card-row">
          <span className="tf-contact-card-avatar" aria-hidden>
            <UserRound size={16} />
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>
            <span className="tf-contact-card-name">{c.name ?? c.phone ?? t("sharedContactUnknown")}</span>
            {c.name && c.phone && <span className="tf-contact-card-phone tf-num">{c.phone}</span>}
          </span>
          {c.phone && (
            <button type="button" className="tf-contact-card-copy" onClick={() => copy(c.phone!)} aria-label={t("copyPhone")} title={t("copyPhone")}>
              <Copy size={14} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
