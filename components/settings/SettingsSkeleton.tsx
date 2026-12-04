import { Skeleton } from "@/components/ui/skeleton";
import LoadingRegion from "@/components/skeletons/LoadingRegion";
import { ButtonSkeleton, Line } from "@/components/skeletons/primitives";

// Piezas con las medidas de Field / .tf-section de Configuracion. Todo va
// dentro de SettingsShell (columna de contenido con gap de 16 px).

// .section-title (24 px)
function SectionTitle({ w }: { w: string }) {
  return <Line w={w} line="h-6" bar="h-4" />;
}

// Field: etiqueta 16 px, 6 px, campo de 36 px.
function FieldSkeleton({ label = "w-24" }: { label?: string }) {
  return (
    <div className="tf-field">
      <Line w={label} line="h-4" bar="h-3" />
      <Skeleton style={{ height: "var(--control-md)", borderRadius: "var(--radius-md)" }} />
    </div>
  );
}

// Fila de horario (.tf-hours-row): dia | abre | cierra.
function HoursRow({ label }: { label: string }) {
  return (
    <div className="tf-hours-row">
      <Line w={label} line="h-4" bar="h-3" className="pb-2.5" />
      <FieldSkeleton label="w-10" />
      <FieldSkeleton label="w-12" />
    </div>
  );
}

// Seccion con titulo + bajada (EmailPrefs, BillingPortal).
function SectionHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1">
      <SectionTitle w={title} />
      <Line w={sub} />
    </div>
  );
}

/** Contenido de /settings (General: organizacion + horario) mientras carga. */
export default function SettingsSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-4">
      <section aria-hidden className="tf-card tf-section">
        <SectionTitle w="w-28" />
        <FieldSkeleton label="w-32" />
        {/* Logo de la agencia */}
        <div>
          <Line w="w-12" line="h-4" bar="h-3" />
          <div className="mt-1.5 flex items-center gap-3">
            <Skeleton className="size-12 shrink-0" style={{ borderRadius: "var(--radius-lg)" }} />
            <div className="min-w-0">
              <ButtonSkeleton w="w-24" size="sm" />
              <Line w="w-56" line="mt-1.5 h-4" bar="h-2.5" />
            </div>
          </div>
        </div>
        <FieldSkeleton label="w-28" />
      </section>

      <section aria-hidden className="tf-card tf-section" style={{ gap: 4 }}>
        <SectionTitle w="w-40" />
        <Line w="w-80" className="mb-2" />
        <HoursRow label="w-24" />
        <HoursRow label="w-28" />
        <div className="flex items-center gap-2" style={{ paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Skeleton className="size-4 rounded-sm" />
          <Line w="w-44" />
        </div>
      </section>
    </LoadingRegion>
  );
}

/** /settings/emails mientras carga: misma tarjeta que EmailPrefs. */
export function EmailPrefsSkeleton() {
  return (
    <LoadingRegion>
      <section aria-hidden className="tf-card tf-section">
        <SectionHead title="w-20" sub="w-72" />
        <div className="flex items-start justify-between gap-4" style={{ paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <span className="flex flex-1 flex-col gap-0.5">
            <Line w="w-32" line="h-4" bar="h-3" />
            <Line w="w-full" />
          </span>
          <Skeleton className="h-6 w-10 shrink-0 rounded-full" />
        </div>
        <div style={{ paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Line w="w-3/4" line="h-4" bar="h-2.5" />
        </div>
      </section>
    </LoadingRegion>
  );
}

/** /settings/billing mientras carga: misma tarjeta que BillingPortal. */
export function BillingPortalSkeleton() {
  return (
    <LoadingRegion>
      <section aria-hidden className="tf-card tf-section">
        <SectionHead title="w-36" sub="w-80" />
        <div className="tf-g2" style={{ gap: 8 }}>
          {["w-32", "w-36", "w-40", "w-44"].map((w) => (
            <div key={w} className="flex h-5 items-center gap-2">
              <Skeleton className="size-4 rounded-full" />
              <Skeleton className={`h-3 ${w}`} />
            </div>
          ))}
        </div>
        <ButtonSkeleton w="w-52" className="tf-self-start" />
        <Line w="w-80" line="h-4" bar="h-2.5" />
      </section>
    </LoadingRegion>
  );
}
