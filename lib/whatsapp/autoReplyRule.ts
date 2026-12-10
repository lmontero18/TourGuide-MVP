// Reglas puras para reconocer las respuestas automaticas de la app WhatsApp
// Business (mensaje de bienvenida, de ausencia) entre los mensajes que salen
// del celular de la agencia. Sin dependencias de servidor: se testean en
// tests/autoReply.test.mjs.
//
// Datos de Cocos Tours (historial importado, dic 2026):
// - Bienvenida automatica: 1.783 envios, sale a los ~2 s del mensaje del
//   cliente (90% en menos de 7 s), siempre con el mismo texto, y en el 93% de
//   los casos es lo primero que sale del celular en la charla (o tras 1+ dia).
// - Textos que el dueño pega a mano (itinerarios, links): 1.232 envios
//   repetidos; solo el 5% sale a menos de 10 s del mensaje del cliente, y en
//   medio de una charla que el dueño ya esta atendiendo.
// Automatico = texto repetido en otras conversaciones + pegado al mensaje del
// cliente + sin mensajes del celular en la ultima hora de esa charla.

// El eco sale hasta 10 s despues del mensaje del cliente...
export const AUTO_REPLY_AFTER_MS = 10_000
// ...o el mensaje del cliente se guarda hasta 30 s despues del eco: Meta a
// veces entrega el eco primero, y un audio se guarda recien transcrito (visto
// en Cocos el 10/12: 11 s).
export const AUTO_REPLY_BEFORE_MS = 30_000
// Otras conversaciones de la org donde salio el mismo texto.
export const AUTO_REPLY_MIN_REPEATS = 2
// Un "Hola" o "Ok" se repite solo; no es una respuesta automatica.
export const AUTO_REPLY_MIN_LENGTH = 20
// Si el celular ya escribio en la charla en este lapso, alguien la atiende.
export const AUTO_REPLY_QUIET_MS = 60 * 60_000

// ¿El texto puede ser una respuesta automatica? (largo minimo)
export function autoReplyCandidate(content: string): boolean {
  return content.trim().length >= AUTO_REPLY_MIN_LENGTH
}

// ¿Algun mensaje del cliente cae dentro de la ventana del eco?
export function nearCustomerMessage(echoAtMs: number, customerAtMs: number[]): boolean {
  return customerAtMs.some((at) => at - echoAtMs <= AUTO_REPLY_BEFORE_MS && echoAtMs - at <= AUTO_REPLY_AFTER_MS)
}

// ¿La charla venia sin mensajes del celular? (agentAtMs: mensajes de agente
// anteriores al eco, de esa misma conversacion)
export function quietBefore(echoAtMs: number, agentAtMs: number[]): boolean {
  return !agentAtMs.some((at) => at < echoAtMs && echoAtMs - at <= AUTO_REPLY_QUIET_MS)
}
