"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { whatsappLink } from "@/lib/landing/content";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const t = useTranslations("auth.login");
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  // A donde volver despues del login (ej. el link del correo a una conversacion).
  const next = searchParams.get("next");

  useEffect(() => {
    if (error) {
      toast.error(decodeURIComponent(error));
      router.replace(next ? `/login?next=${encodeURIComponent(next)}` : "/login", { scroll: false });
    }
  }, [error, next, router]);

  return (
    <div>
      <h1 className="au-title">{t("title")}</h1>
      <p className="au-sub">{t("sub")}</p>

      <form className="au-form" action={login}>
        {next && <input type="hidden" name="next" value={next} />}

        <div className="tf-field">
          <label htmlFor="email" className="tf-field-label">
            {t("email")}
          </label>
          <div className="tf-input">
            <Mail className="tf-ic" aria-hidden />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
            />
          </div>
        </div>

        <div className="tf-field">
          <div className="au-label-row">
            <label htmlFor="password" className="tf-field-label">
              {t("password")}
            </label>
            <Link href="/forgot-password" className="au-link">
              {t("forgot")}
            </Link>
          </div>
          <div className="tf-input">
            <Lock className="tf-ic" aria-hidden />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
            />
            <button
              type="button"
              className="au-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="tf-ic" /> : <Eye className="tf-ic" />}
            </button>
          </div>
        </div>

        <SubmitButton label={t("submit")} />
      </form>

      {/* Beta cerrada: no hay registro publico, las cuentas se crean despues de la demo */}
      <p className="au-meta">
        {t("noAgency")}{" "}
        <a href={whatsappLink(t("demoText"))} target="_blank" rel="noopener noreferrer" className="au-link-strong">
          {t("demo")}
        </a>
        <small>{t("invited")}</small>
      </p>
    </div>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-busy={pending}
      className={`tf-btn tf-btn--primary au-submit${pending ? " is-loading" : ""}`}
    >
      {label}
      <ArrowRight className="tf-ic" aria-hidden />
    </button>
  );
}
