"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/tourfy";
import { useOrganization } from "@/hooks/useOrganization";
import { MAX_PRODUCT_NAME, orderTotal, type OrderData } from "@/lib/whatsapp/order";

interface OrderCardProps {
  order: OrderData;
  // Guarda que tour es un codigo; false si no se pudo (el aviso lo da quien llama).
  onName: (code: string, name: string) => Promise<boolean>;
}

function money(amount: number, currency: string | null, locale: string): string {
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
  return currency ? `${currency} ${number}` : number;
}

// Los tours se piden solo al abrir este campo. Se puede escribir otro nombre:
// en el catalogo hay productos que no estan en la lista de tours.
function NameForm({ initial, onSave, onCancel }: { initial: string; onSave: (name: string) => Promise<boolean>; onCancel: () => void }) {
  const t = useTranslations("dashboard.chat.order");
  const { data: org } = useOrganization();
  const listId = useId();
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const tours = Array.isArray(org?.tours) ? org.tours : [];

  return (
    <form
      className="tf-order-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim() || saving) return;
        setSaving(true);
        if (await onSave(name.trim())) onCancel();
        else setSaving(false);
      }}
    >
      <div className="tf-input">
        <input
          autoFocus
          list={listId}
          value={name}
          maxLength={MAX_PRODUCT_NAME}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onCancel()}
          placeholder={t("placeholder")}
          aria-label={t("which")}
        />
        <datalist id={listId}>
          {tours.map((tour) => <option key={tour.id} value={tour.name} />)}
        </datalist>
      </div>
      <div className="tf-row">
        <Button type="submit" variant="primary" size="sm" disabled={!name.trim() || saving}>{t(saving ? "saving" : "save")}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>{t("cancel")}</Button>
      </div>
    </form>
  );
}

// Pedido del catalogo: cada producto con cantidad, precio y total.
export default function OrderCard({ order, onName }: OrderCardProps) {
  const t = useTranslations("dashboard.chat.order");
  const locale = useLocale();
  const [editing, setEditing] = useState<number | null>(null);
  const total = orderTotal(order);

  return (
    <div className="tf-order">
      <div className="tf-contact-card-label">{t("title")}</div>
      {order.items.map((item, i) => (
        <div key={i} className="tf-order-row">
          <span className="tf-doc-card-icon" aria-hidden>
            <ShoppingBag size={16} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="tf-order-line">
              <span className="tf-order-name">{item.name ?? t("unnamed")}</span>
              {item.price !== null && <span className="tf-order-price tf-num">{money(item.price * item.qty, item.currency, locale)}</span>}
            </div>
            <div className="tf-order-line">
              <span className="tf-doc-card-detail tf-num">
                {item.price === null ? t("qty", { count: item.qty }) : `${item.qty} × ${money(item.price, item.currency, locale)}`}
              </span>
              {item.name && item.code && editing !== i && (
                <button type="button" className="tf-order-edit" onClick={() => setEditing(i)} aria-label={t("change", { name: item.name })} title={t("changeShort")}>
                  <Pencil size={12} />
                </button>
              )}
            </div>
            {item.code && editing === i ? (
              <NameForm initial={item.name ?? ""} onSave={(name) => onName(item.code!, name)} onCancel={() => setEditing(null)} />
            ) : (
              !item.name && item.code && (
                <Button size="sm" onClick={() => setEditing(i)} style={{ marginTop: 6 }}>{t("which")}</Button>
              )
            )}
          </div>
        </div>
      ))}
      {total && (
        <div className="tf-order-total">
          <span>{t("total")}</span>
          <b className="tf-num">{money(total.amount, total.currency, locale)}</b>
        </div>
      )}
      {order.text && <p className="tf-order-note">{order.text}</p>}
    </div>
  );
}
