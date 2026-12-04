"use client";

import { useTranslations } from "next-intl";
import { Switch } from "@/components/ui/tourfy";
import { toast } from "sonner";
import type { NotifyScope, TeamMember } from "@/types";

interface TeamNotificationsProps {
  agents: TeamMember[];
  onChange: (id: string, prefs: { notify_scope?: NotifyScope }) => Promise<{ ok: boolean }>;
}

// Avisos del equipo (CODE-195): el admin decide quien recibe los avisos
// generales (traspaso del bot, cliente sin respuesta). notify_scope 'all' =
// prendido, 'mine' = apagado. Lo asignado y lo que cada uno atiende le llega
// siempre; el sonido es personal (campana).
export default function TeamNotifications({ agents, onChange }: TeamNotificationsProps) {
  const t = useTranslations("dashboard.agents.notifications");
  const nobodyOn = agents.length > 0 && agents.every((a) => a.notify_scope !== "all");

  const toggle = async (a: TeamMember) => {
    const res = await onChange(a.id, { notify_scope: a.notify_scope === "all" ? "mine" : "all" });
    if (!res.ok) toast.error(t("error"));
  };

  return (
    <section className="tf-card" style={{ borderRadius: "var(--radius-xl)", overflow: "hidden" }}>
      <div className="flex items-end justify-between gap-4 border-b border-slate-100 px-5 py-3">
        <div>
          <h2 className="section-title" style={{ margin: 0 }}>{t("title")}</h2>
          <p className="mt-0.5 text-xs text-slate-400">{t("sub")}</p>
        </div>
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t("column")}</span>
      </div>

      {nobodyOn && (
        <p role="alert" className="border-b border-amber-100 bg-amber-50 px-5 py-3 text-xs leading-relaxed text-amber-800">
          {t("nobody")}
        </p>
      )}

      <div>
        {agents.map((a) => {
          const name = a.full_name?.trim() || a.email.split("@")[0];
          const on = a.notify_scope === "all";
          return (
            <div key={a.id} className="tf-list-row" style={{ justifyContent: "space-between" }}>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-navy-900">
                  {name}
                  {a.is_self && <span className="ml-1 text-xs font-normal text-slate-400">({t("you")})</span>}
                </p>
                <p className="truncate text-xs text-slate-400">{a.email}</p>
              </div>
              <Switch checked={on} onChange={() => toggle(a)} label={t("toggleLabel", { name })} />
            </div>
          );
        })}
      </div>

      <p className="border-t border-slate-100 px-5 py-3 text-xs leading-relaxed text-slate-500">{t("help")}</p>
    </section>
  );
}
