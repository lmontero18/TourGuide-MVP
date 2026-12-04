import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import LoadingRegion from "./LoadingRegion";
import { ButtonSkeleton, Line } from "./primitives";

const inner = { border: "1px solid var(--border)", background: "var(--surface-1)" } as const;

/**
 * Contenido de /settings/whatsapp mientras carga. Asume el caso comun (numero
 * conectado + tarjeta de facturacion), que es donde el salto se notaria mas.
 */
export default function WhatsAppSettingsSkeleton() {
  const t = useTranslations("dashboard.settings.whatsapp");
  return (
    <LoadingRegion label={t("loading")} className="flex flex-col gap-4">
      {/* Numero conectado: titulo + aviso verde con el numero y Desconectar */}
      <section aria-hidden className="tf-card tf-section">
        <Line w="w-40" line="h-6" bar="h-4" />
        <div className="tf-alert tf-alert--success" style={{ alignItems: "center", justifyContent: "space-between" }}>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center">
              <Skeleton className="size-5 rounded-full" />
            </div>
            <div>
              <Line w="w-24" bar="h-3.5" />
              <Line w="w-32" bar="h-3" />
            </div>
          </div>
          <ButtonSkeleton w="w-24" size="sm" />
        </div>
      </section>

      {/* Facturacion de WhatsApp (BillingCard) */}
      <section aria-hidden className="tf-card tf-section" style={{ gap: 0 }}>
        <Line w="w-40" bar="h-3.5" />
        <Line w="w-72" line="mt-1 mb-4 h-4" bar="h-2.5" />
        <div className="rounded-xl p-4" style={inner}>
          <Line w="w-40" bar="h-3.5" />
          <Line w="w-64" line="mt-0.5 h-4" bar="h-2.5" />
        </div>
        <Line w="w-32" line="mt-4 h-4" bar="h-2.5" />
        <div className="mt-1.5 space-y-1 pl-4">
          {["w-3/4", "w-2/3"].map((w, i) => (
            <Line key={i} w={w} line="h-4" bar="h-2.5" />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ButtonSkeleton w="w-44" />
          <ButtonSkeleton w="w-36" />
        </div>
      </section>
    </LoadingRegion>
  );
}
