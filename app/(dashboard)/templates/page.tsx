"use client";

import { Suspense, useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { CircleCheck, CirclePause, CircleX, Clock, Ellipsis, Eye, FileText, Plus, Trash2 } from "lucide-react";
import { Alert, Button, ButtonLink, Card, EmptyState, Icon, Modal, PageHeader, Table, Tabs, Tag, Tr } from "@/components/ui/tourfy";
import { useDismiss, useFixedMenu } from "@/hooks/useDismiss";
import { currentMonth, useTemplateHistory } from "@/hooks/useTemplateHistory";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import TemplateForm, { EMPTY_DRAFT, type TemplateDraft } from "@/components/templates/TemplateForm";
import TemplatePreview from "@/components/templates/TemplatePreview";
import { useTemplates } from "@/hooks/useTemplates";
import type { WhatsAppTemplate } from "@/types";
import { TemplateTableSkeleton } from "@/components/skeletons/TemplatesSkeleton";
import QuickRepliesTab from "@/components/templates/QuickRepliesTab";
import { useAuth } from "@/hooks/useAuth";
import { hasFeature } from "@/lib/features";
import TemplateHistory from "@/components/templates/TemplateHistory";

// Plantillas de arranque para agencias de turismo (se pueden editar antes de
// enviar). El contenido sale de los mensajes segun el idioma del panel; se lee
// con t.raw porque las variables {{x}} no son ICU.
const STARTER_KEYS = [
  { key: "reminder", category: "UTILITY" },
  { key: "followup", category: "UTILITY" },
  { key: "promo", category: "MARKETING" },
] as const;

interface StarterContent {
  title: string;
  header?: string;
  body: string;
  quickReplies: string[];
  examples: Record<string, string>;
}

// Estado de Meta -> color del chip (tokens semanticos).
const STATUS_TONE: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  APPROVED: { icon: CircleCheck, color: "var(--success-text)", bg: "var(--success-bg)" },
  PENDING: { icon: Clock, color: "var(--warning-text)", bg: "var(--warning-bg)" },
  REJECTED: { icon: CircleX, color: "var(--danger-text)", bg: "var(--danger-bg)" },
  PAUSED: { icon: CirclePause, color: "var(--text-2)", bg: "var(--surface-3)" },
  DISABLED: { icon: CirclePause, color: "var(--text-2)", bg: "var(--surface-3)" },
};

const LANGUAGE_NAME: Record<string, string> = { es: "Español", es_ES: "Español", es_MX: "Español", en: "English", en_US: "English", en_GB: "English", pt_BR: "Português" };

function StatusChip({ status }: { status: string }) {
  const t = useTranslations("dashboard.templates");
  const key = STATUS_TONE[status] ? status : "PAUSED";
  const tone = STATUS_TONE[key];
  return (
    <span className="tf-chip" style={{ color: tone.color, background: tone.bg }}>
      <Icon icon={tone.icon} small />
      {t(`status.${key}`)}
    </span>
  );
}

// Fila de la tabla de plantillas (14-PlantillasLista) con su menu.
function TemplateRow({ tpl, sends, onView, onDelete }: { tpl: WhatsAppTemplate; sends: number; onView: () => void; onDelete: () => void }) {
  const t = useTranslations("dashboard.templates");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const menu = useFixedMenu(ref, open, close, "below-right");
  return (
    <Tr onOpen={onView}>
      <td className="tf-strong" style={{ wordBreak: "break-all" }}>{tpl.name}</td>
      <td><Tag>{t(`category.${tpl.category}`)}</Tag></td>
      <td>{LANGUAGE_NAME[tpl.language] ?? tpl.language}</td>
      <td><StatusChip status={tpl.status} /></td>
      <td className="tf-num">
        {tpl.status === "APPROVED" ? sends : tpl.status === "PENDING" ? t("list.availableWhenApproved") : tpl.status === "REJECTED" ? t("list.fixAndResend") : "—"}
      </td>
      <td className="tf-r" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
          <Button variant="ghost" size="sm" iconOnly icon={Ellipsis} onClick={() => { if (!open) menu.place(); setOpen((v) => !v); }} aria-expanded={open} aria-haspopup="menu" aria-label={t("list.options", { name: tpl.name })} />
          {open && (
            <div role="menu" className="tf-menu" style={menu.style}>
              <button type="button" role="menuitem" className="tf-menu-item" onClick={() => { close(); onView(); }}>
                <Icon icon={Eye} />
                {t("list.view")}
              </button>
              <button type="button" role="menuitem" className="tf-menu-item tf-menu-item--danger" onClick={() => { close(); onDelete(); }}>
                <Icon icon={Trash2} />
                {t("delete")}
              </button>
            </div>
          )}
        </div>
      </td>
    </Tr>
  );
}

// Con respuestas rapidas (flag quickReplies) la pantalla tiene dos pestañas; las
// plantillas de Meta siguen siendo solo del admin.
function TemplatesView() {
  const t = useTranslations("dashboard.quickReplies");
  const { role, featureFlags, loading } = useAuth();
  const isMeta = useSearchParams().get("tab") === "meta";
  if (loading) return null;
  if (!hasFeature(featureFlags, "quickReplies")) return <MetaTemplates />;
  const isAdmin = role === "admin";
  const tabs = isAdmin && (
    <Tabs
      label={t("pageTitle")}
      value={isMeta ? "meta" : "quick"}
      items={[
        { key: "quick", label: t("title"), href: "/templates" },
        { key: "meta", label: t("metaTab"), href: "/templates?tab=meta" },
      ]}
    />
  );
  return isAdmin && isMeta ? <MetaTemplates tabs={tabs} /> : <QuickRepliesTab tabs={tabs} />;
}

export default function TemplatesPage() {
  return (
    <Suspense>
      <TemplatesView />
    </Suspense>
  );
}

function MetaTemplates({ tabs }: { tabs?: ReactNode }) {
  const t = useTranslations("dashboard.templates");
  const locale = useLocale();
  const { templates, connected, error, create, remove } = useTemplates();
  const [draft, setDraft] = useState<TemplateDraft | null>(null);
  const [viewing, setViewing] = useState<WhatsAppTemplate | null>(null);
  const [deleting, setDeleting] = useState<WhatsAppTemplate | null>(null);
  const [busy, setBusy] = useState(false);
  // Envios del mes por plantilla (mismo dato que el historial de abajo).
  const { data: sendsThisMonth } = useTemplateHistory(currentMonth());
  const sendsByName = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of sendsThisMonth ?? []) map.set(r.template_name, (map.get(r.template_name) ?? 0) + 1);
    return map;
  }, [sendsThisMonth]);
  // Idioma de la plantilla por defecto = idioma del panel.
  const language = locale === "en" ? "en_US" : "es";
  const emptyDraft = useMemo<TemplateDraft>(() => ({ ...EMPTY_DRAFT, language }), [language]);
  const starters = useMemo(
    () =>
      STARTER_KEYS.map(({ key, category }) => {
        const c = t.raw(`starters.${key}`) as StarterContent;
        return { key, ...emptyDraft, category, title: c.title, header: c.header ?? "", body: c.body, quickReplies: c.quickReplies, examples: c.examples };
      }),
    [t, emptyDraft]
  );
  const rejected = templates?.find((tpl) => tpl.status === "REJECTED");
  const hasTemplates = !!templates && templates.length > 0;

  return (
    <div className="tf-page">
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          !draft &&
          connected && (
            <Button variant="primary" icon={Plus} onClick={() => setDraft(emptyDraft)}>
              {t("new")}
            </Button>
          )
        }
      />
      {tabs}

      {!connected && (
        <Alert tone="warning" title={t("notConnected")} actions={<ButtonLink href="/settings/whatsapp" size="sm">{t("connect")}</ButtonLink>} />
      )}

      {draft && (
        <Card title={t("new")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <TemplateForm
            key={draft.title}
            initial={draft}
            onCancel={() => setDraft(null)}
            onSubmit={async (input) => {
              const res = await create(input);
              if (res.ok) {
                toast.success(t("sentToReview"));
                setDraft(null);
              }
              return res;
            }}
          />
        </Card>
      )}

      {error && <Alert tone="error" title={t("loadError")} />}

      {rejected && !draft && (
        <Alert tone="error" title={t("list.rejectedTitle", { name: rejected.name })}>
          {t("rejectedReason", { reason: rejected.rejected_reason ?? "—" })}
        </Alert>
      )}

      {!templates && !error && connected && <TemplateTableSkeleton />}

      {templates && templates.length === 0 && connected && !draft && (
        <EmptyState
          icon={FileText}
          title={t("emptyTitle")}
          action={
            <Button variant="primary" icon={Plus} onClick={() => setDraft(emptyDraft)}>
              {t("create")}
            </Button>
          }
        >
          {t("emptyText")}
        </EmptyState>
      )}

      {hasTemplates && (
        <Table>
          <thead>
            <tr>
              <th>{t("list.template")}</th>
              <th>{t("list.category")}</th>
              <th>{t("list.language")}</th>
              <th>{t("list.status")}</th>
              <th>{t("list.sends")}</th>
              <th className="tf-r"><span className="tf-sr">{t("list.actions")}</span></th>
            </tr>
          </thead>
          <tbody>
            {templates.map((tpl) => (
              <TemplateRow key={tpl.id} tpl={tpl} sends={sendsByName.get(tpl.name) ?? 0} onView={() => setViewing(tpl)} onDelete={() => setDeleting(tpl)} />
            ))}
          </tbody>
        </Table>
      )}

      {!draft && connected && (
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 className="section-title" style={{ margin: 0 }}>{t("startersTitle")}</h2>
          <div className="tf-g3">
            {starters.map((s) => (
              <article key={s.key} className="tf-card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12, borderRadius: "var(--radius-xl)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <h3 className="item-title" style={{ margin: 0 }}>{s.title}</h3>
                  <Tag>{t(`category.${s.category}`)}</Tag>
                </div>
                <div className="tf-bubble tf-bubble--agent line-clamp-4" style={{ borderBottomRightRadius: 4 }}>{s.body}</div>
                <Button size="sm" onClick={() => setDraft(s)} style={{ alignSelf: "flex-start" }}>
                  {t("useStarter")}
                </Button>
              </article>
            ))}
          </div>
        </section>
      )}

      {connected && <TemplateHistory />}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name ?? ""} closeLabel={t("list.close")}>
        {viewing && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="tf-row">
              <StatusChip status={viewing.status} />
              <Tag>{t(`category.${viewing.category}`)}</Tag>
            </div>
            {viewing.status === "PENDING" && <p className="caption" style={{ margin: 0, color: "var(--warning-text)" }}>{t("pendingNote")}</p>}
            {viewing.variables.length > 0 && (
              <p className="caption" style={{ margin: 0, color: "var(--text-2)" }}>{t("variables")}: {viewing.variables.map((v) => `{{${v}}}`).join(", ")}</p>
            )}
            <TemplatePreview header={viewing.header} body={viewing.body} footer={viewing.footer} buttons={viewing.buttons} />
          </div>
        )}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={t("deleteConfirm")}
        closeLabel={t("form.cancel")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>{t("form.cancel")}</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={async () => {
                if (!deleting) return;
                setBusy(true);
                const res = await remove(deleting.name);
                setBusy(false);
                setDeleting(null);
                if (res.ok) toast.success(t("deleted"));
                else toast.error(res.error || t("errors.delete"));
              }}
            >
              {t("deleteYes")}
            </Button>
          </>
        }
      >
        <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{deleting?.name}</p>
      </Modal>
    </div>
  );
}
