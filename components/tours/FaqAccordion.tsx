"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { FaqDraft } from "./TourCards";
import { Plus } from "lucide-react";
import { Button, Field, SearchInput, Tag, TextareaField } from "@/components/ui/tourfy";

interface FaqAccordionProps {
  faqs: FaqDraft[];
  onChange: (faqs: FaqDraft[]) => void;
  // Agentes: abren y leen las preguntas pero no las cambian (CODE-200).
  readOnly?: boolean;
}

// Preguntas frecuentes en acordeon: se abre una y se edita ahi mismo.
export default function FaqAccordion({ faqs, onChange, readOnly = false }: FaqAccordionProps) {
  const t = useTranslations("dashboard.tours");
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? faqs.filter((f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)) : faqs;
  const update = (id: string, patch: Partial<FaqDraft>) => onChange(faqs.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const add = () => {
    const id = crypto.randomUUID();
    onChange([...faqs, { id, question: "", answer: "" }]);
    setOpenId(id);
  };

  return (
    <>
      <div className="tf-toolbar" style={{ justifyContent: "space-between" }}>
        <SearchInput label={t("faqSearch")} placeholder={t("faqSearch")} value={query} onChange={(e) => setQuery(e.target.value)} style={{ maxWidth: 420 }} />
        {!readOnly && (
          <Button variant="primary" icon={Plus} onClick={add}>
            {t("addFaq")}
          </Button>
        )}
      </div>
      <div className="tf-card" style={{ borderRadius: "var(--radius-xl)", overflow: "hidden" }}>
        {shown.length === 0 && (
          <p className="body" style={{ margin: 0, padding: "16px 20px", color: "var(--text-2)" }}>{faqs.length === 0 ? t("emptyFaqs") : t("noMatch")}</p>
        )}
        {shown.map((faq, i) => {
          const open = openId === faq.id;
          const incomplete = !faq.question.trim() || !faq.answer.trim();
          return (
            <div key={faq.id} style={{ padding: "16px 20px", borderTop: i ? "1px solid var(--border)" : undefined }}>
              {open ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <Field
                    label={t("faqQuestion")}
                    value={faq.question}
                    onChange={(e) => update(faq.id, { question: e.target.value })}
                    readOnly={readOnly}
                    placeholder={t("faqQuestionPlaceholder")}
                    autoFocus={!readOnly && !faq.question}
                  />
                  <TextareaField
                    label={t("faqAnswer")}
                    value={faq.answer}
                    onChange={(e) => update(faq.id, { answer: e.target.value })}
                    readOnly={readOnly}
                    placeholder={t("faqAnswerPlaceholder")}
                    rows={3}
                    help={readOnly ? undefined : t("faqHint")}
                  />
                  <div className="tf-row" style={{ justifyContent: "space-between" }}>
                    {!readOnly ? (
                      <Button variant="danger" size="sm" onClick={() => onChange(faqs.filter((f) => f.id !== faq.id))}>
                        {t("deleteFaq")}
                      </Button>
                    ) : <span />}
                    <Button size="sm" onClick={() => setOpenId(null)}>
                      {t("done")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="tf-row" style={{ gap: 8 }}>
                      <span className="item-title">{faq.question || t("untitledFaq")}</span>
                      {incomplete && <Tag>{t("incomplete")}</Tag>}
                    </span>
                    {faq.answer && <span className="body" style={{ color: "var(--text-2)" }}>{faq.answer}</span>}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setOpenId(faq.id)} aria-expanded={false} aria-label={`${readOnly ? t("view") : t("edit")}: ${faq.question || t("untitledFaq")}`}>
                    {readOnly ? t("view") : t("edit")}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
