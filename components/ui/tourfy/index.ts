// Componentes del design system de Tourfy (docs/design/tourfy-handoff/design-system).
// Las clases tf-* viven en styles/tourfy/components.css (igual al handoff) y
// styles/tourfy/app.css (lo que el panel suma: pagina, switch, menu...).
export { TourfyTheme } from "./TourfyTheme";
export { Icon } from "./Icon";
export { Button, ButtonLink, ButtonPreview, buttonClassName } from "./Button";
export type { ButtonVariant, ButtonSize } from "./Button";
export { StageChip, TempChip, Chip, TEMP_ICON } from "./Chip";
export type { StageKey, TempKey } from "./Chip";
export { Badge, Delta, Tag } from "./Badge";
export { Avatar } from "./Avatar";
export { Message, SystemMessage } from "./ChatBubble";
export { Field, TextareaField, SelectField, SearchInput, SearchPreview } from "./Input";
export { SidebarBrand, NavGroup, NavLabel, NavItem, Powered } from "./Sidebar";
export { PanelSection, DataList, NextStep } from "./SidePanel";
export type { DataItem } from "./SidePanel";
export { Tabs, Segmented } from "./Tabs";
export type { TabItem, SegmentedOption } from "./Tabs";
export { Card } from "./Card";
export { PageHeader } from "./PageHeader";
export { Kpi } from "./Kpi";
export { RollingNumber } from "./RollingNumber";
export { Funnel } from "./Funnel";
export type { FunnelStep } from "./Funnel";
export { Alert } from "./Alert";
export { EmptyState } from "./EmptyState";
export { WindowNotice } from "./WindowNotice";
export { Modal } from "./Modal";
export { Switch } from "./Switch";
export { TimePicker } from "./TimePicker";
export { Table, Tr } from "./Table";
export { LeadCard } from "./LeadCard";
export { KanbanColumn } from "./KanbanColumn";
export { Toaster } from "./Toaster";
