"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { requestPasswordReset } from "./actions";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();
  const t = useTranslations("auth.forgot");

  if (sent) {
    return (
      <div style={{ textAlign: "center" }}>
        <div className="au-icon-badge au-icon-badge--info" aria-hidden>
          <MailCheck className="tf-ic" style={{ width: 24, height: 24 }} />
        </div>
        <h1 className="au-title" style={{ marginTop: 20 }}>
          {t("sentTitle")}
        </h1>
        <p className="au-sub">{t("sentSub")}</p>

        <p style={{ marginTop: 24 }}>
          <button type="button" className="au-text-btn" onClick={() => setSent(false)}>
            {t("resend")}
          </button>
        </p>

        <p style={{ marginTop: 32 }}>
          <Link href="/login" className="au-back" style={{ marginBottom: 0 }}>
            <ArrowLeft className="tf-ic-sm" aria-hidden />
            {t("back")}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <Link href="/login" className="au-back">
        <ArrowLeft className="tf-ic-sm" aria-hidden />
        {t("back")}
      </Link>

      <h1 className="au-title">{t("title")}</h1>
      <p className="au-sub">{t("sub")}</p>

      <form
        className="au-form"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await requestPasswordReset(email);
            if (res.ok) setSent(true);
            else toast.error(t("tooMany", { minutes: res.retryAfter }));
          });
        }}
      >
        <div className="tf-field">
          <label htmlFor="email" className="tf-field-label">
            {t("email")}
          </label>
          <div className="tf-input">
            <Mail className="tf-ic" aria-hidden />
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
            />
          </div>
        </div>

        <button
          type="submit"
          aria-busy={pending}
          className={`tf-btn tf-btn--primary au-submit${pending ? " is-loading" : ""}`}
        >
          {t("submit")}
        </button>
      </form>
    </div>
  );
}
