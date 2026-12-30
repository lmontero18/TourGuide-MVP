"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Eye, EyeOff, Lock } from "lucide-react";
import { setPassword } from "./actions";

// Destino de los links de invitación y de recuperación de contraseña
// (/auth/confirm?type=invite|recovery&next=/set-password).
export default function SetPasswordPage() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  );
}

function SetPasswordForm() {
  const [showPassword, setShowPassword] = useState(false);
  const t = useTranslations("auth.setPassword");
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  useEffect(() => {
    if (error) {
      toast.error(decodeURIComponent(error));
      router.replace("/set-password", { scroll: false });
    }
  }, [error, router]);

  return (
    <div>
      <h1 className="au-title">{t("title")}</h1>
      <p className="au-sub">{t("sub")}</p>

      <form className="au-form" action={setPassword}>
        <div className="tf-field">
          <label htmlFor="password" className="tf-field-label">
            {t("password")}
          </label>
          <div className="tf-input">
            <Lock className="tf-ic" aria-hidden />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              placeholder="••••••••"
            />
            <button
              type="button"
              className="au-eye"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={t("toggle")}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="tf-ic" /> : <Eye className="tf-ic" />}
            </button>
          </div>
          <p className="au-help">{t("rules")}</p>
        </div>

        <div className="tf-field">
          <label htmlFor="confirm" className="tf-field-label">
            {t("confirm")}
          </label>
          <div className="tf-input">
            <Lock className="tf-ic" aria-hidden />
            <input
              id="confirm"
              name="confirm"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </div>
        </div>

        <SubmitButton label={t("submit")} />
      </form>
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
    </button>
  );
}
