// System prompt que recibe el bot en cada mensaje: el prompt compilado de la
// agencia + las reglas que valen para todas (lib/bot/limits.ts, style.ts) + el
// contexto de este momento (ficha, saludo, hora, idioma, medios).
// Lo usan el webhook de WhatsApp y las pruebas del bot (scripts/bot-evals), asi
// las pruebas corren contra exactamente el mismo prompt que prod.
import { BOT_HANDOFF, BOT_HANDOFF_AVAILABILITY, BOT_LIMITS, BOT_LIMITS_AVAILABILITY, BOT_PICKUPS, BOT_PICKUPS_STARTER, botLimitsWithForm } from './limits'
import { languageReminder } from './language'
import { BOT_STYLE } from './style'

export interface SystemPromptInput {
  // organizations.prompt (compilado por lib/bot/compilePrompt.ts)
  orgPrompt: string | null
  // Flag `availabilityReply`
  availabilityReply: boolean
  // Flag `pickups`: 'pro' da la hora con la tool, 'starter' pasa con el equipo.
  pickups: 'pro' | 'starter' | null
  // Flag `bookingForm`: datos que pide la agencia para reservar
  bookingForm?: string | null
  leadNote?: string
  greetNote?: string
  // "jueves 10:30" en la timezone de la agencia
  nowFormatted: string
  // lib/bot/businessHours.ts → handoffTimeNote
  timeNote: string
  // Ultimo mensaje del cliente (para el recordatorio de idioma)
  content: string
  // El canal ya sabe el idioma (chat web): va en vez del recordatorio.
  languageNote?: string
  // "una imagen", "un sticker"... si el ultimo mensaje no es texto
  mediaNote?: string | null
  // Charla con el equipo mientras el bot estaba en pausa (lib/bot/pending.ts)
  chatNote?: string
  // Canal distinto de WhatsApp (chat web): que cambia ahi
  channelNote?: string
}

export function buildSystemPrompt(input: SystemPromptInput): string {
  const { mediaNote } = input
  // El recordatorio de idioma va al final a proposito: es lo ultimo que
  // lee el modelo y el prompt entero esta en español (gpt-5-mini mezclaba).
  // Nombra el idioma detectado: ver lib/bot/language.ts.
  return (
    `${input.orgPrompt ?? ''}\n\n` +
    // Va siempre, para todas las agencias: ver lib/bot/limits.ts.
    `${input.bookingForm?.trim() ? botLimitsWithForm(input.bookingForm) : input.availabilityReply ? BOT_LIMITS_AVAILABILITY : BOT_LIMITS}\n\n` +
    `${input.availabilityReply ? BOT_HANDOFF_AVAILABILITY : BOT_HANDOFF}\n\n` +
    // Recogidas: Pro da la hora con la tool; Starter pasa con el equipo
    // (CODE-205). El bot responde igual en los dos planes.
    (input.pickups ? `${input.pickups === 'pro' ? BOT_PICKUPS : BOT_PICKUPS_STARTER}\n\n` : '') +
    // Despues de las reglas a proposito: cambia algunas (pedir el correo).
    (input.channelNote ? `${input.channelNote}\n\n` : '') +
    (input.leadNote ? `${input.leadNote}\n\n` : '') +
    (input.greetNote ? `${input.greetNote}\n\n` : '') +
    (input.chatNote ? `${input.chatNote}\n\n` : '') +
    // Al final a proposito: el modelo copiaba el formato de ficha de los datos.
    `${BOT_STYLE}\n\n` +
    `Fecha y hora actual (zona horaria de la agencia): ${input.nowFormatted}.\n` +
    `${input.timeNote}\n` +
    (input.languageNote ?? languageReminder(input.content)) +
    // Medios (CODE-177): el bot recibe una nota entre corchetes. Que
    // responda como una persona; transferir solo si hace falta.
    (mediaNote
      ? `\nEl ultimo mensaje del cliente no es texto: es ${mediaNote} (lo ves como una nota entre corchetes). ` +
        `Responde como una persona del equipo de la agencia de tours: reacciona en UNA frase corta a lo que haya ` +
        `(a un sticker, con calidez; a una ubicacion, confirmando que la recibiste y relacionandola con los tours si aplica; ` +
        `si es un video o un documento que no puedes abrir, dilo con sencillez y pidele que te cuente por escrito que necesita) ` +
        `y vuelve enseguida a su viaje: pregunta que planes tiene o como lo ayudas con los tours. ` +
        // Visto en prod: ante la foto de un libro respondio "¿Que queres que haga con la imagen?".
        // Pedido de producto: si no tiene que ver con los tours ni con la
        // conversacion, no comentar el contenido; ofrecer ayuda con los
        // tours o pasarlo con alguien del equipo.
        `Si no tiene nada que ver con los tours ni con la conversacion, NO comentes ni describas lo que hay: ` +
        `pregunta si lo puedes ayudar con algo de los tours y ofrece pasarlo con alguien del equipo si es otra cosa ` +
        `(por ejemplo: "¿Te puedo ayudar con algo de los tours? Si es otra cosa, te paso con alguien del equipo para que te ayude."). ` +
        `Si responde que es otra cosa o insiste, usa transfer_to_human. ` +
        `No transfieras a un agente solo por esto: usa transfer_to_human ` +
        `si el cliente insiste en que alguien revise ese contenido o si lo que necesita requiere a una persona. ` +
        `Si es una imagen sin descripcion, di que no la ves bien y pregunta que te quiere mostrar. ` +
        // Pagos: una foto de un comprobante se falsifica facil. Solo el
        // equipo, mirando la cuenta, puede confirmar que el dinero llego.
        `IMPORTANTE: si parece un comprobante de pago, transferencia o deposito A LA AGENCIA (para una reserva o un tour), ` +
        `NUNCA confirmes que el pago llego ni des la reserva por confirmada. Agradece, di que el equipo va a verificar el pago ` +
        `y te confirma, y usa transfer_to_human. ` +
        // Visto en prod: un cobro de Uber se trato como pago a la agencia.
        `Si es un comprobante de otro comercio (Uber, un supermercado, un restaurante...), NO es un pago a la agencia: ` +
        `tratalo como algo que no tiene que ver con los tours. Nunca cambies la moneda de un monto (₡ no es $).`
      : '')
  )
}
