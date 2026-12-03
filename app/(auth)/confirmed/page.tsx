import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";

export default async function ConfirmedPage() {
  const t = await getTranslations("auth.confirmed");

  return (
    <div style={{ textAlign: "center" }}>
      <div className="au-icon-badge au-icon-badge--success" aria-hidden>
        <Check className="tf-ic" style={{ width: 26, height: 26 }} />
      </div>

      <h1 className="au-title" style={{ marginTop: 24 }}>
        {t("title")}
      </h1>
      <p className="au-sub">
        {t("sub1")}
        <br />
        {t("sub2")}
      </p>

      <Link href="/login" className="tf-btn tf-btn--primary au-submit" style={{ marginTop: 32 }}>
        {t("cta")}
      </Link>
    </div>
  );
}
