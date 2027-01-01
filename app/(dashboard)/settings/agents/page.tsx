"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Send, UserPlus } from "lucide-react";
import { Alert, Button, Chip, Field, Modal, PageHeader, SearchInput, Segmented, Table } from "@/components/ui/tourfy";
import { useAuth } from "@/hooks/useAuth";
import { useTeamMetrics } from "@/hooks/useTeamMetrics";
import { hasFeature } from "@/lib/features";
import AgentRow from "@/components/agents/AgentRow";
import { useAgents } from "@/hooks/useAgents";
import type { Role } from "@/types";
import SharedNames from "@/components/agents/SharedNames";
import { AgentRowsSkeleton } from "@/components/skeletons/AgentsSkeleton";

export default function AgentsPage() {
  const t = useTranslations("dashboard.agents");
  const { agents, error, invite, changeRole, setShared, remove, resend } = useAgents();
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("agent");
  const [sending, setSending] = useState(false);
  const [query, setQuery] = useState("");
  const { featureFlags } = useAuth();
  // Cuentas que usan varias personas: piden el nombre en cada chat.
  const canShare = hasFeature(featureFlags, "attendants") && hasFeature(featureFlags, "attendantLock");
  const tTeam = useTranslations("dashboard.metrics.team");
  // Chats y tiempo de respuesta de 7 dias: el mismo dato de Metricas > Equipo.
  const team = useTeamMetrics("7d", hasFeature(featureFlags, "teamMetrics"));

  function closeInvite() {
    setShowInvite(false);
    setInviteEmail("");
    setInviteName("");
    setInviteRole("agent");
  }

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const res = await invite(inviteEmail.trim(), inviteRole, inviteName.trim() || undefined);
    setSending(false);
    if (res.ok) {
      toast.success(t("inviteSent", { email: inviteEmail.trim() }));
      closeInvite();
    } else if (res.code === "already_in_team") {
      toast.error(t("errors.alreadyInTeam"));
    } else if (res.code === "email_taken") {
      toast.error(t("errors.emailTaken"));
    } else {
      toast.error(t("errors.invite"));
    }
  }

  const roleCounts = { admin: agents?.filter((a) => a.role === "admin").length ?? 0, agent: agents?.filter((a) => a.role === "agent").length ?? 0 };
  const neverIn = agents?.filter((a) => !a.is_self && !a.last_sign_in_at).length ?? 0;
  const q = query.trim().toLowerCase();
  const shown = agents?.filter((a) => !q || a.email.toLowerCase().includes(q) || (a.full_name ?? "").toLowerCase().includes(q));
  const stats = new Map((team.data?.members ?? []).map((m) => [m.id, m]));

  return (
    <div className="tf-page">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Button variant="primary" icon={UserPlus} onClick={() => setShowInvite(true)}>
            {t("invite")}
          </Button>
        }
      />

      <div className="tf-side-layout">
        <section style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span className="body" style={{ color: "var(--text-2)" }}>
              {agents ? t("summary", { count: agents.length, admins: roleCounts.admin, agents: roleCounts.agent }) : "\u00a0"}
            </span>
            <SearchInput label={t("search")} placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} style={{ maxWidth: 260 }} />
          </div>

          {error && <Alert tone="error" title={t("errors.load")} />}
          {!agents && !error && <AgentRowsSkeleton />}

          {shown && (
            <Table>
              <thead>
                <tr>
                  <th>{t("col.person")}</th>
                  <th className="tf-col-sm">{t("col.role")}</th>
                  <th className="tf-r tf-col-opt tf-col-md">{t("col.chats")}</th>
                  <th className="tf-r tf-col-opt tf-col-md">{t("col.response")}</th>
                  <th className="tf-col-opt">{t("col.lastUsed")}</th>
                  <th className="tf-r"><span className="tf-sr">{t("actions")}</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((agent) => {
                  const m = stats.get(agent.id);
                  return (
                    <AgentRow
                      key={agent.id}
                      agent={agent}
                      chats={m?.chats}
                      response={m && m.response_minutes != null ? minutes(m.response_minutes, tTeam("lessThanMinute")) : undefined}
                      lastUsed={m?.last_used}
                      onChangeRole={async (role) => {
                        const res = await changeRole(agent.id, role);
                        if (!res.ok) toast.error(t("errors.role"));
                      }}
                      onSetShared={
                        canShare
                          ? async (shared) => {
                              const res = await setShared(agent.id, shared);
                              if (res.ok) toast.success(t(shared ? "nowShared" : "nowPersonal"));
                              else toast.error(t("errors.shared"));
                            }
                          : undefined
                      }
                      onResend={async () => {
                        const res = await resend(agent.id);
                        if (res.ok) toast.success(t("resent", { email: agent.email }));
                        else toast.error(t("errors.resend"));
                      }}
                      onRemove={async () => {
                        const res = await remove(agent.id);
                        if (res.ok) toast.success(t("removed"));
                        else toast.error(t("errors.remove"));
                      }}
                    />
                  );
                })}
              </tbody>
            </Table>
          )}
          {canShare && agents?.some((a) => a.is_shared) && <SharedNames />}
        </section>

        <aside className="tf-card tf-hide-sm" style={{ alignSelf: "stretch", padding: 16, display: "flex", flexDirection: "column", gap: 16, borderRadius: "var(--radius-xl)" }}>
          <h2 className="tf-panel-sec-title" style={{ margin: 0 }}>{t("rolesTitle")}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
            <Chip tone="negocio">{t("roleName.admin")}</Chip>
            <span className="body" style={{ color: "var(--text-2)" }}>{t("adminHelp")}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
            <Chip tone="neutral">{t("roleName.agent")}</Chip>
            <span className="body" style={{ color: "var(--text-2)" }}>{t("agentHelp")}</span>
          </div>
          {neverIn > 0 && (
            <Alert tone="warning" title={t("neverInTitle", { count: neverIn })}>
              {t("neverInText")}
            </Alert>
          )}
        </aside>
      </div>

      <Modal
        open={showInvite}
        onClose={closeInvite}
        title={t("inviteTitle")}
        closeLabel={t("cancel")}
        footer={
          <>
            <Button variant="ghost" onClick={closeInvite}>{t("cancel")}</Button>
            <Button type="submit" form="invite-form" variant="primary" icon={Send} disabled={sending}>
              {sending ? `${t("send")}…` : t("send")}
            </Button>
          </>
        }
      >
        <form id="invite-form" onSubmit={sendInvite} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Field
            label={t("email")}
            id="invite-email"
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder={t("emailPlaceholder")}
          />
          <Field
            label={t("name")}
            id="invite-name"
            maxLength={100}
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder={t("namePlaceholder")}
          />
          <div className="tf-field">
            <span className="tf-field-label">{t("role")}</span>
            <Segmented
              label={t("role")}
              value={inviteRole === "admin" ? "admin" : "agent"}
              onChange={(v) => setInviteRole(v)}
              options={[
                { value: "agent", label: t("roleName.agent") },
                { value: "admin", label: t("roleName.admin") },
              ]}
            />
            <span className="tf-field-help">{t("roleHelp")}</span>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function minutes(value: number, lessThanMinute: string): string {
  if (value < 1) return lessThanMinute;
  const total = Math.round(value);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
