import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { PublicShell } from "@/components/landing/PublicShell";
import type { Locale } from "@/i18n/config";

import {
  CONTACT_EMAIL,
  PRIVACY_UPDATED,
  LEGAL_ADDRESS,
  LEGAL_NAME,
  formatLegalDate,
} from "@/lib/legal";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata, webPageJsonLd } from "@/lib/seo";

const UPDATED_EN = formatLegalDate(PRIVACY_UPDATED, "en");
const UPDATED_ES = formatLegalDate(PRIVACY_UPDATED, "es");

const PAGE_TEXT = {
  es: {
    title: "Política de privacidad · Tourfy",
    description: "Cómo Tourfy recopila, usa y protege los datos.",
  },
  en: {
    title: "Privacy Policy · Tourfy",
    description: "How Tourfy collects, uses and protects data.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLocale();
  return pageMetadata({
    ...(lang === "es" ? PAGE_TEXT.es : PAGE_TEXT.en),
    path: "/privacy",
    lang,
  });
}

const H1 = "bl-h1 bl-h1--post";

export default async function PrivacyPage() {
  const locale = await getLocale();
  const isEs = locale === "es";
  const text = isEs ? PAGE_TEXT.es : PAGE_TEXT.en;
  const jsonLd = webPageJsonLd({
    name: text.title,
    description: text.description,
    path: "/privacy",
    lang: locale,
    dateModified: PRIVACY_UPDATED,
  });

  return (
    <PublicShell locale={locale as Locale}>
      <JsonLd data={jsonLd} />
      <article style={{ paddingTop: 64, paddingBottom: 96 }}>
        <div className="bl-read bl-prose">
        {isEs ? <PrivacyEs /> : <PrivacyEn />}
        </div>
      </article>
    </PublicShell>
  );
}

function PrivacyEn() {
  return (
    <>
      <h1 className={H1}>Privacy Policy</h1>
      <p className="caption" style={{ marginTop: 12, color: "var(--text-3)" }}>Last updated: {UPDATED_EN}</p>

      <p style={{ marginTop: 24 }}>
        {LEGAL_NAME} (&ldquo;Tourfy&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) provides a
        multi-tenant platform that lets tourism agencies operate WhatsApp bots, manage conversations
        and measure results. This policy explains what data we collect, how we use it, and the rights
        you have. It applies to our website, dashboard and APIs.
      </p>

      <h2>1. Who is responsible</h2>
      <p>
        For account and billing data, {LEGAL_NAME} is the data controller. For end-customer
        conversations that flow through an agency&rsquo;s WhatsApp number, the agency is the
        controller and Tourfy acts as a processor on its behalf.
      </p>

      <h2>2. Data we collect</h2>
      <ul>
        <li><strong>Account data:</strong> name, email, organization, role.</li>
        <li><strong>Business content:</strong> tours, prices, FAQs and bot configuration you provide
          or import (from your website or price lists).</li>
        <li><strong>WhatsApp data:</strong> when you connect a WhatsApp Business number, we process
          messages, phone numbers, WhatsApp profile names and message metadata of the people who
          contact that number, in order to deliver the conversation and bot features.</li>
        <li><strong>Usage data:</strong> logs, device/browser information and metrics needed to run
          and secure the service.</li>
        <li><strong>Billing data:</strong> subscription status (payment details are handled by our
          payment processor).</li>
      </ul>

      <h2>3. How we use data</h2>
      <ul>
        <li>To provide the bot, live chat, dashboard and metrics.</li>
        <li>To send and receive WhatsApp messages through the Meta WhatsApp Cloud API.</li>
        <li>To generate your bot&rsquo;s knowledge from the content you import.</li>
        <li>To secure, maintain, debug and improve the service.</li>
        <li>To comply with legal obligations.</li>
      </ul>

      <h2>4. Service providers</h2>
      <p>We share data only with providers that help us run the service:</p>
      <ul>
        <li><strong>Meta Platforms</strong> — WhatsApp Business / Cloud API messaging.</li>
        <li><strong>Supabase</strong> — database, authentication and storage.</li>
        <li><strong>OpenAI</strong> — generating the assistant&rsquo;s replies and extracting tours/FAQs from the content you import.</li>
        <li><strong>Vercel</strong> — application hosting.</li>
        <li><strong>Hostinger</strong> — hosting of the bot engine (n8n).</li>
        <li><strong>Upstash</strong> — temporary message buffering and rate limiting.</li>
        <li><strong>Resend</strong> — transactional email (notifications and summaries).</li>
        <li><strong>Sentry</strong> — error monitoring.</li>
        <li><strong>Stripe</strong> — subscription billing.</li>
      </ul>
      <p>We do not sell your personal data.</p>

      <h2>5. Data retention</h2>
      <p>
        We keep data while your account is active and as needed to provide the service. When you or
        your agency delete content, or close the account, we delete or anonymize the associated data
        within a reasonable period, unless we must retain it to meet legal obligations.
      </p>

      <h2>6. Your rights & data deletion</h2>
      <p>
        You can access, correct or delete your data. To request deletion of your data, follow the
        instructions on our{" "}
        <Link href="/en/data-deletion">Data Deletion</Link> page, or contact us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>7. Security</h2>
      <p>
        We apply technical and organizational measures (encrypted transport, row-level access
        controls and least-privilege credentials) to protect your data. No method of transmission or
        storage is 100% secure.
      </p>

      <h2>8. Changes</h2>
      <p>
        We may update this policy. We will post the new version here and update the date above.
      </p>

      <h2>9. Contact</h2>
      <p>
        {LEGAL_NAME} · {LEGAL_ADDRESS}. Questions about this policy:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </>
  );
}

function PrivacyEs() {
  return (
    <>
      <h1 className={H1}>Política de privacidad</h1>
      <p className="caption" style={{ marginTop: 12, color: "var(--text-3)" }}>Última actualización: {UPDATED_ES}</p>

      <p style={{ marginTop: 24 }}>
        {LEGAL_NAME} (&ldquo;Tourfy&rdquo;, &ldquo;nosotros&rdquo;) ofrece una plataforma
        multiempresa que permite a agencias de turismo operar bots de WhatsApp, gestionar
        conversaciones y medir resultados. Esta política explica qué datos recopilamos, cómo los
        usamos y qué derechos tienes. Aplica a nuestro sitio web, panel y APIs.
      </p>

      <h2>1. Quién es responsable</h2>
      <p>
        Para los datos de cuenta y facturación, {LEGAL_NAME} es el responsable del tratamiento. Para
        las conversaciones de clientes finales que pasan por el número de WhatsApp de una agencia, la
        agencia es la responsable y Tourfy actúa como encargado del tratamiento en su nombre.
      </p>

      <h2>2. Datos que recopilamos</h2>
      <ul>
        <li><strong>Datos de cuenta:</strong> nombre, email, organización, rol.</li>
        <li><strong>Contenido del negocio:</strong> tours, precios, FAQs y configuración del bot que
          cargas o importas (desde tu sitio web o tarifarios).</li>
        <li><strong>Datos de WhatsApp:</strong> cuando conectas un número de WhatsApp Business,
          procesamos los mensajes, números de teléfono, nombres de perfil de WhatsApp y metadatos de
          los mensajes de las personas que escriben a ese número, para poder brindar la conversación
          y las funciones del bot.</li>
        <li><strong>Datos de uso:</strong> registros, información del dispositivo/navegador y métricas
          necesarias para operar y proteger el servicio.</li>
        <li><strong>Datos de facturación:</strong> estado de la suscripción (los datos de pago los
          maneja nuestro procesador de pagos).</li>
      </ul>

      <h2>3. Cómo usamos los datos</h2>
      <ul>
        <li>Para brindar el bot, el chat en vivo, el panel y las métricas.</li>
        <li>Para enviar y recibir mensajes de WhatsApp mediante la API de WhatsApp Cloud de Meta.</li>
        <li>Para generar el conocimiento de tu bot a partir del contenido que importas.</li>
        <li>Para asegurar, mantener, depurar y mejorar el servicio.</li>
        <li>Para cumplir obligaciones legales.</li>
      </ul>

      <h2>4. Proveedores de servicio</h2>
      <p>Compartimos datos solo con proveedores que nos ayudan a operar el servicio:</p>
      <ul>
        <li><strong>Meta Platforms</strong> — mensajería de WhatsApp Business / Cloud API.</li>
        <li><strong>Supabase</strong> — base de datos, autenticación y almacenamiento.</li>
        <li><strong>OpenAI</strong> — generación de las respuestas del asistente y extracción de tours/FAQs del contenido que importas.</li>
        <li><strong>Vercel</strong> — hosting de la aplicación.</li>
        <li><strong>Hostinger</strong> — hosting del motor del bot (n8n).</li>
        <li><strong>Upstash</strong> — almacenamiento temporal de mensajes y límites contra abuso.</li>
        <li><strong>Resend</strong> — envío de correos (avisos y resúmenes).</li>
        <li><strong>Sentry</strong> — monitoreo de errores.</li>
        <li><strong>Stripe</strong> — facturación de suscripciones.</li>
      </ul>
      <p>No vendemos tus datos personales.</p>

      <h2>5. Conservación de datos</h2>
      <p>
        Conservamos los datos mientras tu cuenta esté activa y lo necesario para brindar el servicio.
        Cuando tú o tu agencia eliminan contenido, o cierran la cuenta, eliminamos o anonimizamos los
        datos asociados en un plazo razonable, salvo que debamos conservarlos por obligaciones legales.
      </p>

      <h2>6. Tus derechos y eliminación de datos</h2>
      <p>
        Puedes acceder, corregir o eliminar tus datos. Para solicitar la eliminación, sigue las
        instrucciones de nuestra página de{" "}
        <Link href="/data-deletion">Eliminación de datos</Link>, o escríbenos a{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>7. Seguridad</h2>
      <p>
        Aplicamos medidas técnicas y organizativas (transporte cifrado, control de acceso a nivel de
        fila y credenciales de mínimo privilegio) para proteger tus datos. Ningún método de
        transmisión o almacenamiento es 100% seguro.
      </p>

      <h2>8. Cambios</h2>
      <p>
        Podemos actualizar esta política. Publicaremos la nueva versión aquí y actualizaremos la fecha
        de arriba.
      </p>

      <h2>9. Contacto</h2>
      <p>
        {LEGAL_NAME} · {LEGAL_ADDRESS}. Consultas sobre esta política:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </>
  );
}
