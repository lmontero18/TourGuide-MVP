const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0'

interface WhatsAppApiResponse {
  messaging_product: string
  contacts?: { wa_id: string }[]
  messages?: { id: string }[]
}

async function callGraphApi(
  phoneNumberId: string,
  accessToken: string,
  body: Record<string, unknown>
): Promise<WhatsAppApiResponse> {
  const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const error = await res.json()
    throw new Error(`WhatsApp API error: ${JSON.stringify(error)}`)
  }

  return res.json()
}

export async function sendTextMessage(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  body: string
) {
  return callGraphApi(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body },
  })
}

export interface WhatsAppButton {
  id: string
  title: string
}

export async function sendButtonMessage(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  body: string,
  buttons: WhatsAppButton[]
) {
  return callGraphApi(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: body },
      action: {
        buttons: buttons.map((b) => ({
          type: 'reply',
          reply: { id: b.id, title: b.title },
        })),
      },
    },
  })
}

export async function sendTemplateMessage(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  templateName: string,
  languageCode: string,
  params: string[]
) {
  return callGraphApi(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode },
      components: params.length > 0
        ? [
            {
              type: 'body',
              parameters: params.map((p) => ({ type: 'text', text: p })),
            },
          ]
        : undefined,
    },
  })
}

export async function sendMediaMessage(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  type: 'image' | 'document' | 'video',
  url: string,
  caption?: string,
  filename?: string
) {
  return callGraphApi(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    to,
    type,
    [type]: {
      link: url,
      ...(caption && { caption }),
      // Solo documentos: el nombre con el que el cliente ve el archivo.
      ...(type === 'document' && filename && { filename }),
    },
  })
}

// Sticker: WebP de 512x512, hasta 100 KB (500 KB animado). No lleva texto.
export async function sendStickerMessage(phoneNumberId: string, accessToken: string, to: string, url: string) {
  return callGraphApi(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    to,
    type: 'sticker',
    sticker: { link: url },
  })
}

// Reaccion a un mensaje del chat (hasta 30 dias). emoji '' = quitarla.
export async function sendReactionMessage(phoneNumberId: string, accessToken: string, to: string, messageId: string, emoji: string) {
  return callGraphApi(phoneNumberId, accessToken, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'reaction',
    reaction: { message_id: messageId, emoji },
  })
}

// Registra el numero en la Cloud API (requerido para numeros nuevos onboarded por
// Embedded Signup antes de poder enviar/recibir). Establece el PIN de two-step.
// Idempotente: si el numero ya esta registrado, Meta devuelve un error que ignoramos.
export async function registerPhoneNumber(
  phoneNumberId: string,
  accessToken: string,
  pin: string
) {
  const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/register`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messaging_product: 'whatsapp', pin }),
  })

  if (res.ok) return

  const error = (await res.json().catch(() => ({}))) as {
    error?: { code?: number; error_subcode?: number; message?: string }
  }

  // "already registered" → no-op. Meta usa code 100 / subcode 2388004 (o mensajes con
  // "already registered"). Cualquier otro error si se propaga.
  const subcode = error.error?.error_subcode
  const message = error.error?.message ?? ''
  if (subcode === 2388004 || /already\s+registered/i.test(message)) return

  throw new Error(`WhatsApp register error: ${JSON.stringify(error)}`)
}

// Coexistencia (numero que sigue en la app WhatsApp Business): pide a Meta que
// mande por webhook los contactos ('smb_app_state_sync') o el historial
// ('history') del celular. Solo se puede pedir UNA vez por onboarding y dentro
// de las 24h siguientes. Devuelve el request_id (Meta lo pide para soporte).
export async function requestSmbAppDataSync(
  phoneNumberId: string,
  accessToken: string,
  syncType: 'smb_app_state_sync' | 'history'
): Promise<string | null> {
  const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/smb_app_data`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messaging_product: 'whatsapp', sync_type: syncType }),
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(`WhatsApp smb_app_data error: ${JSON.stringify(error)}`)
  }

  const data = (await res.json().catch(() => ({}))) as { request_id?: string }
  return data.request_id ?? null
}

export async function markAsRead(
  phoneNumberId: string,
  accessToken: string,
  messageId: string
) {
  const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    }),
  })

  if (!res.ok) {
    const error = await res.json()
    throw new Error(`WhatsApp API error: ${JSON.stringify(error)}`)
  }
}
