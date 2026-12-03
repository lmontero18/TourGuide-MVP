import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { PublicShell } from "@/components/landing/PublicShell";
import type { Locale } from "@/i18n/config";

import {
  CONTACT_EMAIL,
  DATA_DELETION_UPDATED,
  LEGAL_ADDRESS,
  LEGAL_NAME,
  formatLegalDate,
} from "@/lib/legal";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";

const UPDATED_EN = formatLegalDate(DATA_DELETION_UPDATED, "en");
const UPDATED_ES = formatLegalDate(DATA_DELETION_UPDATED, "es");

const PAGE_TEXT = {
  es: {
    title: "Eliminación de datos · Tourfy",
    description: "Cómo solicitar la eliminación de tus datos en Tourfy.",
  },
  en: {
    title: "Data Deletion · Tourfy",
    description: "How to request deletion of your data from Tourfy.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLocale();
  return pageMetadata({
    ...(lang === "es" ? PAGE_TEXT.es : PAGE_TEXT.en),
    path: "/data-deletion",
    lang,
  });
}

const H1 = "bl-h1 bl-h1--post";

export default async function DataDeletionPage() {
  const locale = await getLocale();
  const isEs = locale === "es";
  const text = isEs ? PAGE_TEXT.es : PAGE_TEXT.en;
  const jsonLd = webPageJsonLd({
    name: text.title,
    description: text.description,
    path: "/data-deletion",
    lang: locale,
    dateModified: DATA_DELETION_UPDATED,
  });

  return (
    <PublicShell locale={locale as Locale}>
      <JsonLd data={jsonLd} />
      <article style={{ paddingTop: 64, paddingBottom: 96 }}>
        <div className="bl-read bl-prose">
        {isEs ? <DeletionEs /> : <DeletionEn />}
        </div>
      </article>
    </PublicShell>
  );
}

function DeletionEn() {
  return (
    <>
      <h1 className={H1}>Data Deletion</h1>
      <p className="caption" style={{ marginTop: 12, color: "var(--text-3)" }}>Last updated: {UPDATED_EN}</p>

      <p style={{ marginTop: 24 }}>
        This page explains how to delete the data Tourfy, a service of {LEGAL_NAME} ({LEGAL_ADDRESS}),
        holds about you or your organization, including data processed through the WhatsApp Business /
        Cloud API.
      </p>

      <h2>Disconnect your WhatsApp number</h2>
      <p>
        To stop processing WhatsApp data immediately, an admin can disconnect the number from{" "}
        <strong>Settings → WhatsApp → Disconnect</strong>. This unsubscribes our app from your
        WhatsApp Business Account so we stop receiving messages.
      </p>

      <h2>Request full deletion</h2>
      <p>To request deletion of your account and associated data:</p>
      <ol>
        <li>
          Email us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the email
          address associated with your account.
        </li>
        <li>Use the subject line <strong>&ldquo;Data deletion request&rdquo;</strong>.</li>
        <li>Tell us your organization name (and phone number if it relates to WhatsApp data).</li>
      </ol>

      <h2>What we delete</h2>
      <ul>
        <li>Your account profile and organization settings.</li>
        <li>Tours, prices, FAQs and bot configuration.</li>
        <li>Contacts, conversations and messages, including WhatsApp data.</li>
        <li>The WhatsApp connection record for your organization.</li>
      </ul>

      <h2>Timeframe</h2>
      <p>
        We confirm and complete deletion requests within <strong>30 days</strong>. Some records may
        be retained longer only where required to meet legal or accounting obligations, after which
        they are deleted or anonymized.
      </p>

      <h2>Contact</h2>
      <p>
        Questions:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. See also our{" "}
        <Link href="/en/privacy">Privacy Policy</Link>.
      </p>
    </>
  );
}

function DeletionEs() {
  return (
    <>
      <h1 className={H1}>Eliminación de datos</h1>
      <p className="caption" style={{ marginTop: 12, color: "var(--text-3)" }}>Última actualización: {UPDATED_ES}</p>

      <p style={{ marginTop: 24 }}>
        Esta página explica cómo eliminar los datos que Tourfy, un servicio de {LEGAL_NAME} ({LEGAL_ADDRESS}),
        tiene sobre ti o tu organización, incluidos los datos procesados a través de la API de WhatsApp
        Business / Cloud.
      </p>

      <h2>Desconectar tu número de WhatsApp</h2>
      <p>
        Para dejar de procesar datos de WhatsApp de inmediato, un administrador puede desconectar el
        número desde <strong>Configuración → WhatsApp → Desconectar</strong>. Esto cancela la
        suscripción de nuestra app a tu cuenta de WhatsApp Business y dejamos de recibir mensajes.
      </p>

      <h2>Solicitar la eliminación completa</h2>
      <p>Para solicitar la eliminación de tu cuenta y los datos asociados:</p>
      <ol>
        <li>
          Escríbenos a{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> desde el email
          asociado a tu cuenta.
        </li>
        <li>Usá el asunto <strong>&ldquo;Solicitud de eliminación de datos&rdquo;</strong>.</li>
        <li>Indicanos el nombre de tu organización (y el número si se relaciona con datos de WhatsApp).</li>
      </ol>

      <h2>Qué eliminamos</h2>
      <ul>
        <li>Tu perfil de cuenta y la configuración de la organización.</li>
        <li>Tours, precios, FAQs y configuración del bot.</li>
        <li>Contactos, conversaciones y mensajes, incluidos los datos de WhatsApp.</li>
        <li>El registro de conexión de WhatsApp de tu organización.</li>
      </ul>

      <h2>Plazos</h2>
      <p>
        Confirmamos y completamos las solicitudes de eliminación en un plazo de <strong>30 días</strong>.
        Algunos registros pueden conservarse más tiempo solo cuando sea necesario para cumplir
        obligaciones legales o contables, tras lo cual se eliminan o anonimizan.
      </p>

      <h2>Contacto</h2>
      <p>
        Consultas:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Mira también nuestra{" "}
        <Link href="/privacy">Política de privacidad</Link>.
      </p>
    </>
  );
}
