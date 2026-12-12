import {
  Banknote,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  ChartColumn,
  ChartNoAxesColumn,
  Check,
  Clock,
  Copy,
  Ellipsis,
  FileText,
  Hand,
  Handshake,
  Languages,
  Map,
  MapPin,
  MessageSquare,
  Settings,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Avatar,
  Badge,
  ButtonPreview,
  Chip,
  DataList,
  Icon,
  Message,
  NavGroup,
  NavItem,
  NavLabel,
  NextStep,
  PanelSection,
  Powered,
  SearchPreview,
  SidebarBrand,
  StageChip,
  SystemMessage,
  TempChip,
} from "@/components/ui/tourfy";
import type { LandingContent } from "@/lib/landing/content";

const ellipsis = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

// Vista del producto en el hero: menu, bandeja, chat y ficha del lead, armada
// con los componentes del design system. Es una imagen (role="img"): nada
// adentro recibe foco.
export function HeroMockup({ c }: { c: LandingContent }) {
  const m = c.mockup;
  const t = m.panel.trip;
  return (
    <div
      className="lp-mockin"
      role="img"
      aria-label={m.label}
      style={{ width: "100%", maxWidth: 1240, borderRadius: "var(--radius-2xl)", padding: 8, background: "var(--surface-1)", boxShadow: "var(--shadow-overlay)" }}
    >
      <div
        className="lp-mock-grid"
        style={{ display: "grid", gridTemplateColumns: "212px 272px minmax(0, 1fr) 280px", height: 640, borderRadius: "var(--radius-xl)", overflow: "hidden", border: "1px solid var(--border)", background: "var(--bg)", textAlign: "left" }}
      >
        {/* Menu lateral */}
        <div
          className="lp-mock-side"
          style={{ background: "var(--surface-1)", borderRight: "1px solid var(--border)", padding: "12px 10px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}
        >
          <SidebarBrand logo={m.agency.initials} name={m.agency.name} style={{ padding: 4 }} />
          <NavGroup>
            <NavLabel>{m.nav.work}</NavLabel>
            <NavItem icon={MessageSquare} current>
              <span style={ellipsis}>{m.nav.conversations}</span>
            </NavItem>
            <NavItem icon={Handshake}>
              <span style={ellipsis}>{m.nav.businessConversations}</span>
            </NavItem>
            <NavItem icon={ChartNoAxesColumn}>{m.nav.leads}</NavItem>
            <NavLabel>{m.nav.business}</NavLabel>
            <NavItem icon={ChartColumn}>{m.nav.metrics}</NavItem>
            <NavLabel>{m.nav.bot}</NavLabel>
            <NavItem icon={BookOpen}>{m.nav.tours}</NavItem>
            <NavItem icon={FileText}>{m.nav.templates}</NavItem>
            <NavLabel>{m.nav.account}</NavLabel>
            <NavItem icon={Users}>{m.nav.agents}</NavItem>
            <NavItem icon={Settings}>{m.nav.settings}</NavItem>
          </NavGroup>
          <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 4, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
            <div className="tf-row" style={{ gap: 8, padding: "0 4px" }}>
              <Avatar>{m.user.initials}</Avatar>
              <span className="label" style={{ flex: 1, ...ellipsis }}>
                {m.user.name}
              </span>
              <span style={{ color: "var(--text-3)", display: "inline-flex" }}>
                <Icon icon={Bell} />
              </span>
            </div>
            <Powered style={{ marginTop: 0 }}>{m.powered}</Powered>
          </div>
        </div>

        {/* Bandeja */}
        <div
          className="lp-mock-inbox"
          style={{ background: "var(--bg)", borderRight: "1px solid var(--border)", padding: "14px 10px", display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "0 4px" }}>
            <span className="page-title" style={{ fontSize: 20, lineHeight: "28px" }}>
              {m.inbox.title}
            </span>
            <span className="caption" style={{ color: "var(--text-3)", whiteSpace: "nowrap" }}>
              {m.inbox.waiting}
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {m.inbox.tiles.map((tile) => (
              <div
                key={tile.label}
                className="lp-tile"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                  height: 34,
                  padding: "0 10px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--surface-1)",
                  border: `1px solid ${tile.active ? "var(--accent)" : "var(--border)"}`,
                  font: "500 13px/16px var(--font-sans)",
                  color: tile.active ? "var(--text)" : "var(--text-2)",
                  boxShadow: tile.active ? "0 0 0 1px var(--accent)" : undefined,
                }}
              >
                <span style={ellipsis}>{tile.label}</span>
                {tile.count != null && <Badge attention={tile.attention}>{tile.count}</Badge>}
              </div>
            ))}
          </div>
          <SearchPreview placeholder={m.inbox.search} style={{ height: 32 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {m.inbox.items.map((item) => (
              <div
                key={item.name}
                style={{
                  display: "flex",
                  gap: 10,
                  padding: 10,
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${item.selected ? "var(--border-strong)" : "transparent"}`,
                  background: item.selected ? "var(--surface-2)" : "transparent",
                }}
              >
                <Avatar size={32}>{item.initials}</Avatar>
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                    <span className="item-title" style={ellipsis}>
                      {item.name}
                    </span>
                    <span className="caption tf-num" style={{ color: "var(--text-3)" }}>
                      {item.time}
                    </span>
                  </div>
                  <span className="caption" style={{ color: "var(--text-2)", ...ellipsis }}>
                    {item.tour}
                  </span>
                  <span className="tf-row" style={{ gap: 6, flexWrap: "wrap" }}>
                    {item.waiting && (
                      <Chip tone="neutral" icon={Clock}>
                        {item.waiting}
                      </Chip>
                    )}
                    <StageChip stage={item.stage}>{m.stages[item.stage]}</StageChip>
                    <TempChip temp={item.temp}>{m.temps[item.temp]}</TempChip>
                    {item.bot && (
                      <Chip tone="bot" icon={Bot}>
                        {m.chat.bot}
                      </Chip>
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chat */}
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0, background: "var(--surface-2)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
            <Avatar size={32}>{m.chat.contact.initials}</Avatar>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <span className="item-title" style={ellipsis}>
                {m.chat.contact.name}
              </span>
              <span className="caption tf-num" style={{ color: "var(--text-2)", fontFamily: "var(--font-mono)", ...ellipsis }}>
                {m.chat.contact.phone}
              </span>
            </div>
            <ButtonPreview variant="primary" size="sm" icon={Hand} className="lp-hide-sm">
              {m.chat.takeControl}
            </ButtonPreview>
            <span title={m.chat.assign} style={{ display: "inline-flex" }} className="lp-hide-sm">
              <ButtonPreview variant="secondary" size="sm" icon={UserPlus} iconOnly />
            </span>
            <ButtonPreview variant="secondary" size="sm" icon={Check} className="lp-hide-md">
              {m.chat.resolve}
            </ButtonPreview>
            <span style={{ color: "var(--text-3)", display: "inline-flex" }} className="lp-hide-sm">
              <Icon icon={Ellipsis} />
            </span>
          </div>
          <div className="tf-chat lp-chat" style={{ flex: 1, minWidth: 0, justifyContent: "flex-end", padding: 16 }}>
            <SystemMessage icon={Calendar}>{m.chat.day}</SystemMessage>
            {m.chat.messages.map((msg, i) => (
              <Message key={i} from={msg.from} author={msg.from === "bot" ? m.chat.bot : undefined} meta={msg.meta}>
                {msg.text}
              </Message>
            ))}
            <SystemMessage icon={Bell}>{m.chat.handoff}</SystemMessage>
          </div>
        </div>

        {/* Ficha del lead */}
        <div className="lp-mock-ficha" style={{ background: "var(--bg)", borderLeft: "1px solid var(--border)", display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div className="tf-panel-head" style={{ padding: "14px 16px 12px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
              <span className="section-title">{m.panel.name}</span>
              <div className="tf-row" style={{ gap: 6, flexWrap: "wrap" }}>
                <StageChip stage="listo" withChevron>
                  {m.stages.listo}
                </StageChip>
                <TempChip temp="caliente">{m.temps.caliente}</TempChip>
              </div>
            </div>
            <span style={{ color: "var(--text-3)", display: "inline-flex" }}>
              <Icon icon={Copy} />
            </span>
          </div>
          <PanelSection
            title={m.panel.summaryTitle}
            style={{ padding: "14px 16px" }}
            action={
              <span className="tf-row caption" style={{ gap: 4, textTransform: "none", letterSpacing: 0, color: "var(--text-2)", whiteSpace: "nowrap" }}>
                <Icon icon={Sparkles} small />
                {m.panel.refresh}
              </span>
            }
          >
            <p className="tf-ai" style={{ margin: 0, fontSize: 13, lineHeight: "20px" }}>
              {m.panel.summary}
            </p>
            <NextStep label={m.panel.nextLabel}>{m.panel.next}</NextStep>
          </PanelSection>
          <PanelSection title={m.panel.tripTitle} style={{ padding: "14px 16px" }}>
            <DataList
              style={{ gridTemplateColumns: "84px 1fr", fontSize: 12, lineHeight: "18px" }}
              items={[
                { icon: Map, label: t.tour[0], value: t.tour[1] },
                { icon: Calendar, label: t.date[0], value: t.date[1] },
                { icon: Users, label: t.group[0], value: t.group[1] },
                { icon: MapPin, label: t.pickup[0], value: t.pickup[1] },
                { icon: Languages, label: t.language[0], value: t.language[1] },
                { icon: Banknote, label: t.quoted[0], value: t.quoted[1] },
              ]}
            />
            {/* Precio por persona x grupo, como en la ficha real */}
            <div style={{ display: "grid", gridTemplateColumns: "84px 1fr", fontSize: 12, lineHeight: "18px", columnGap: 12 }}>
              <span style={{ color: "var(--text-2)", paddingLeft: 22 }}>{t.total[0]}</span>
              <span>
                <span className="tf-amount">{t.total[1]}</span>
                <span className="caption tf-num" style={{ marginLeft: 6, color: "var(--text-3)" }}>
                  {t.total[2]}
                </span>
              </span>
            </div>
          </PanelSection>
          <PanelSection style={{ padding: "14px 16px", marginTop: "auto", alignItems: "stretch", gap: 8 }}>
            <ButtonPreview variant="success" icon={Check}>
              {m.panel.markBooked}
            </ButtonPreview>
            <span className="caption" style={{ color: "var(--text-3)", textAlign: "center" }}>
              {m.panel.updated}
            </span>
          </PanelSection>
        </div>
      </div>
    </div>
  );
}
