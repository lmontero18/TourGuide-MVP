"use client";

import { useCallback, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Ellipsis, MailPlus, Trash2, User, UserCog, Users } from "lucide-react";
import type { Role, TeamMember } from "@/types";
import { timeAgo } from "@/components/leads/leadMeta";
import { useDismiss, useFixedMenu } from "@/hooks/useDismiss";
import { Avatar, Button, Chip, Icon, Modal, Tag } from "@/components/ui/tourfy";

interface AgentRowProps {
  agent: TeamMember;
  /** Chats y tiempo de respuesta de los ultimos 7 dias (Metricas > Equipo) */
  chats?: number;
  response?: string;
  lastUsed?: string | null;
  onChangeRole: (role: Role) => Promise<void>;
  onResend: () => Promise<void>;
  onRemove: () => Promise<void>;
  /** La usan varias personas (flag attendantLock). Sin el flag no viene. */
  onSetShared?: (shared: boolean) => Promise<void>;
}

function initials(agent: TeamMember): string {
  const source = agent.full_name?.trim() || agent.email;
  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

// Fila de la tabla de Agentes (15-Agentes) con su menu de acciones.
export default function AgentRow({ agent, chats, response, lastUsed, onChangeRole, onResend, onRemove, onSetShared }: AgentRowProps) {
  const t = useTranslations("dashboard.agents");
  const locale = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setMenuOpen(false), []);
  useDismiss(ref, menuOpen, close);
  const menu = useFixedMenu(ref, menuOpen, close, "below-right");
  const pending = agent.status === "pending";
  const name = agent.full_name || agent.email;
  const last = lastUsed ?? agent.last_sign_in_at;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMenuOpen(false);
    try {
      await action();
    } finally {
      setBusy(false);
      setConfirmRemove(false);
    }
  }

  return (
    <tr style={busy ? { opacity: 0.6 } : undefined}>
      <td className="tf-strong tf-cell-wrap">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar size={32}>{initials(agent)}</Avatar>
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span className="tf-row tf-wrap-sm" style={{ gap: 6, flexWrap: "nowrap", color: "var(--text)", fontWeight: 500 }}>
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
              {agent.is_self && <Tag>{t("youTag")}</Tag>}
              {pending && <Tag>{t("pendingTag")}</Tag>}
              {agent.is_shared && <Tag>{t("sharedTag")}</Tag>}
            </span>
            {agent.full_name && <span className="caption" style={{ color: "var(--text-3)" }}>{agent.email}</span>}
            {/* Celular: el rol va aca (la columna Rol no entra) */}
            <span className="tf-mobile-only" style={{ marginTop: 4 }}>
              <Chip tone={agent.role === "admin" ? "negocio" : "neutral"}>{t(`roleName.${agent.role}`)}</Chip>
            </span>
          </div>
        </div>
      </td>
      <td className="tf-col-sm">
        <Chip tone={agent.role === "admin" ? "negocio" : "neutral"}>{t(`roleName.${agent.role}`)}</Chip>
      </td>
      <td className="tf-r tf-num tf-col-opt tf-col-md">{chats ?? "—"}</td>
      <td className="tf-r tf-num tf-col-opt tf-col-md" style={response ? undefined : { color: "var(--text-3)" }}>{response ?? t("noData")}</td>
      <td className="tf-col-opt" style={last ? undefined : { color: "var(--warning-text)" }}>{last ? timeAgo(last, locale) : t("neverSignedIn")}</td>
      <td className="tf-r">
        {(!agent.is_self || onSetShared) && (
          <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              icon={Ellipsis}
              onClick={() => {
                if (!menuOpen) menu.place();
                setMenuOpen((o) => !o);
              }}
              disabled={busy}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={t("optionsFor", { name })}
            />
            {menuOpen && (
              <div role="menu" className="tf-menu" style={menu.style}>
                {onSetShared && (
                  <button type="button" role="menuitem" className="tf-menu-item" onClick={() => run(() => onSetShared(!agent.is_shared))}>
                    <Icon icon={agent.is_shared ? User : Users} />
                    {agent.is_shared ? t("makePersonal") : t("makeShared")}
                  </button>
                )}
                {!agent.is_self && (
                  <>
                    <button type="button" role="menuitem" className="tf-menu-item" onClick={() => run(() => onChangeRole(agent.role === "admin" ? "agent" : "admin"))}>
                      <Icon icon={UserCog} />
                      {agent.role === "admin" ? t("makeAgent") : t("makeAdmin")}
                    </button>
                    {pending && (
                      <button type="button" role="menuitem" className="tf-menu-item" onClick={() => run(onResend)}>
                        <Icon icon={MailPlus} />
                        {t("resend")}
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="tf-menu-item tf-menu-item--danger"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmRemove(true);
                      }}
                    >
                      <Icon icon={Trash2} />
                      {t("remove")}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        <Modal
          open={confirmRemove}
          onClose={() => setConfirmRemove(false)}
          title={t("removeTitle", { name })}
          closeLabel={t("cancel")}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmRemove(false)}>{t("cancel")}</Button>
              <Button variant="danger" onClick={() => run(onRemove)} disabled={busy}>{t("removeYes")}</Button>
            </>
          }
        >
          <p className="body" style={{ margin: 0, color: "var(--text-2)", textAlign: "left", whiteSpace: "normal" }}>{t("removeConfirm")}</p>
        </Modal>
      </td>
    </tr>
  );
}
