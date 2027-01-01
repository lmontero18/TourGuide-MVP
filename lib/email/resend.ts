import 'server-only'

// Envio de correos transaccionales por la API de Resend (mismo dominio que
// el SMTP de Supabase Auth: no-reply@tourfy.app). Sin RESEND_API_KEY no
// manda nada y devuelve false: quien llama decide el fallback.
// Adjunto: content en base64.
export interface EmailAttachment {
  filename: string
  content: string
}

const DEFAULT_FROM = 'Tourfy <no-reply@tourfy.app>'

function sender(name?: string): string {
  const from = process.env.EMAIL_FROM || DEFAULT_FROM
  const clean = name?.replace(/["<>\\\r\n]/g, ' ').trim()
  if (!clean) return from
  const address = /<([^>]+)>/.exec(from)?.[1] ?? from
  return `"${clean}" <${address}>`
}

export async function sendEmail(input: {
  to: string
  subject: string
  text: string
  html?: string
  replyTo?: string
  // Nombre del remitente (la agencia). La direccion es siempre la de EMAIL_FROM.
  fromName?: string
  attachments?: EmailAttachment[]
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  if (!key) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: sender(input.fromName),
      to: [input.to],
      subject: input.subject,
      text: input.text,
      ...(input.html ? { html: input.html } : {}),
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      ...(input.attachments?.length ? { attachments: input.attachments } : {}),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  return res.ok
}
