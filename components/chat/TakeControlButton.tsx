"use client";

import { useTranslations } from "next-intl";
import { Bot, Hand, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/tourfy";

interface TakeControlButtonProps {
  botActive: boolean;
  // Otro agente atiende la conversacion: el boton ofrece tomarla (con
  // confirmacion en ChatWindow) en lugar de "devolver al bot".
  heldByOther?: boolean;
  // Bot pausado pero nadie la tomo (esperando agente): ofrecer tomarla, no
  // "devolver al bot" algo que ningun agente atendio.
  unassigned?: boolean;
  onToggle: () => void;
  className?: string;
}

// Tomar control (primaria: es lo que hay que hacer) o devolver al bot.
export default function TakeControlButton({ botActive, heldByOther, unassigned, onToggle, className }: TakeControlButtonProps) {
  const offerTake = botActive || (unassigned && !heldByOther);
  const t = useTranslations("dashboard.chat");
  if (heldByOther && !botActive)
    return (
      <Button variant="secondary" icon={UserCheck} onClick={onToggle} className={className}>
        {t("takeOver")}
      </Button>
    );
  if (offerTake)
    return (
      <Button variant="primary" icon={Hand} onClick={onToggle} className={className}>
        {t("takeControl")}
      </Button>
    );
  return (
    <Button variant="secondary" icon={Bot} onClick={onToggle} className={className}>
      {t("returnToBot")}
    </Button>
  );
}
