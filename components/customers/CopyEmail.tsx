"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Icon } from "@/components/ui/tourfy";

// Un clic en el correo lo copia; el icono pasa a "Copiado" un momento.
export default function CopyEmail({ email }: { email: string }) {
  const t = useTranslations("dashboard.customers");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      toast.error(t("copyError"));
    }
  };

  return (
    <button type="button" className="tf-copy" onClick={() => void copy()} title={t("copyEmail")} aria-label={`${t("copyEmail")}: ${email}`}>
      <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{email}</span>
      <span className={copied ? "tf-copy-state is-copied" : "tf-copy-state"} aria-live="polite">
        <Icon icon={copied ? Check : Copy} small />
        {copied && t("copied")}
      </span>
    </button>
  );
}
