"use client";

import { useTranslations } from "next-intl";
import type { BusinessSection } from "@/types";
import { Plus, Trash2 } from "lucide-react";
import { Button, TextareaField } from "@/components/ui/tourfy";

interface BusinessGridProps {
  sections: BusinessSection[];
  onChange: (sections: BusinessSection[]) => void;
  // Agentes: ven las secciones pero no las cambian (CODE-200).
  readOnly?: boolean;
}

// Secciones de la agencia (politicas, pagos, horarios...) editables en el lugar.
export default function BusinessGrid({ sections, onChange, readOnly = false }: BusinessGridProps) {
  const t = useTranslations("dashboard.tours");
  const update = (id: string, patch: Partial<BusinessSection>) =>
    onChange(sections.map((s) => (s.id === id ? { ...s, ...patch, confidence: undefined } : s)));

  return (
    <>
      <p className="body" style={{ margin: 0, color: "var(--text-2)" }}>{t("businessHint")}</p>
      <div className="tf-g2" style={{ alignItems: "start" }}>
        {sections.map((section) => (
          <section key={section.id} className="tf-card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12, borderRadius: "var(--radius-xl)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <input
                value={section.title}
                onChange={(e) => update(section.id, { title: e.target.value })}
                readOnly={readOnly}
                placeholder={t("sectionTitlePlaceholder")}
                aria-label={t("sectionTitle")}
                className="item-title tf-title-edit"
              />
              {!readOnly && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  icon={Trash2}
                  onClick={() => onChange(sections.filter((s) => s.id !== section.id))}
                  aria-label={`${t("deleteSection")}: ${section.title}`}
                />
              )}
            </div>
            <TextareaField
              label={section.title || t("sectionContent")}
              hideLabel
              value={section.content}
              onChange={(e) => update(section.id, { content: e.target.value })}
              readOnly={readOnly}
              placeholder={t("sectionContentPlaceholder")}
              rows={4}
            />
          </section>
        ))}
        {!readOnly && (
          <Button
            icon={Plus}
            onClick={() => onChange([...sections, { id: crypto.randomUUID(), title: "", content: "", source: "manual" }])}
            style={{ minHeight: 112, borderStyle: "dashed" }}
          >
            {t("addSection")}
          </Button>
        )}
      </div>
    </>
  );
}
