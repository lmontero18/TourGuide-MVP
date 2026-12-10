// ¿El bot le dijo al cliente que alguien del equipo lo atiende? Si lo dijo y no
// uso transfer_to_human, nadie del equipo se entera y el cliente queda
// esperando (Agencia Test 10/12: "alguien del equipo te la confirma en breve"
// sin traspaso). save-bot-reply usa esto para pasar la conversacion igual: la
// regla del prompt (lib/bot/limits.ts) baja la falla pero no la elimina, los
// modelos la saltan a veces (pnpm eval:bot).
//
// Cuenta solo lo que es una promesa, no una oferta: "¿te paso con el equipo?",
// "Shall I connect you with the team?" o "si quieres, te paso con el equipo"
// esperan la respuesta del cliente y no pasan.

// \b de JS no entiende acentos ("pasé", "équipe"): este si.
const B = String.raw`(?:(?<=[\p{L}\p{N}_])(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_])(?=[\p{L}\p{N}_]))`
const re = (r: RegExp) => new RegExp(r.source.replaceAll(String.raw`\b`, B), 'iu')

const PROMISES: RegExp[] = [
  // es: "ya te paso con alguien del equipo", "lo paso con el equipo", "ya pasé la solicitud al equipo", "he pasado tu mensaje al equipo"
  /\b(paso|pase|pasé|pasado|pasando|pasamos|aviso|avisé|avisando|avisado)\b[^.?!\n]{0,60}\b(equipo|agente|asesor|asesora|compañer[oa]s?|colega)\b/,
  // es: "alguien del equipo te la confirma", "un agente te contacta", "el equipo les va a escribir"
  /\b(equipo|agente|asesora?|compañer[oa]|alguien)\b[^.?!\n]{0,50}\b(te|le|les|los|las|lo|la)\s+(la\s+|lo\s+|las\s+|los\s+)?(confirma|confirman|responde|responden|contesta|contestan|escribe|escriben|contacta|contactan|envía|envia|envían|envian|manda|mandan|atiende|atienden|ayuda|ayudan|va a|van a|vamos a|comunica|comunican|pasa|pasan)\b/,
  // es: "te la confirma alguien del equipo", "te responde el equipo en breve", "la tiene que confirmar el equipo"
  /\b(confirma|confirman|confirmar|responde|responden|responder|contesta|contestan|contestar|escribe|escriben|escribir|atiende|atienden|atender)\b[^.?!\n]{0,30}\b(alguien|el equipo|un agente|una persona|un asesor|una asesora|un compañero|una compañera)\b/,
  // es: "te responden en breve" (el sujeto es el equipo)
  /\b(te|le|les)\s+(responden|contestan|escriben|confirman|atienden)\s+(en breve|pronto|enseguida|mañana|hoy|desde|apenas|en cuanto|en unos)/,
  // es: "en cuanto el equipo confirme la hora te aviso" (el bot no puede volver a escribir solo)
  /\b(cuando|en cuanto|apenas|ni bien)\s+(el equipo|alguien|un agente)\s+(confirme|responda|conteste|revise|me (diga|confirme))\b/,
  // en: "I'll pass this to the team", "I've let the team know", "I'm connecting you with an agent"
  /\b(pass|passing|passed|hand|handing|handed|forward|forwarding|forwarded|connect|connecting|connected|transfer|transferring|transferred|let|letting)\b[^.?!\n]{0,60}\b(team|agent|colleague|someone)\b/,
  // en: "someone from the team will reply", "an agent will contact you", "the team will get back to you"
  /\b(team|agent|colleague|someone)\b[^.?!\n]{0,40}(\bwill\b|'ll\b|’ll\b|\bare going to\b|\bis going to\b)/,
  // pt: "passo para a equipe", "já avisei a equipe", "a equipe vai te responder"
  /\b(passo|passei|encaminho|encaminhei|transfiro|transferi|avisei|aviso)\b[^.?!\n]{0,40}\b(equipe|atendente|agente)\b/,
  /\b(equipe|atendente|alguém)\b[^.?!\n]{0,40}\b(vai|irá|vão|manda|mandam|envia|enviam|responde|respondem|confirma|confirmam)\b/,
  // fr: "je transmets à l'équipe", "l'équipe va vous répondre", "l'équipe vous envoie"
  /\b(transmets|transmis|passe|transfère)\b[^.?!\n]{0,40}\b(équipe|equipe|collègue|conseiller)\b/,
  /\b(équipe|equipe|collègue|conseiller|quelqu'un)\b[^.?!\n]{0,40}\b(va|vont|vous (répond|contact|confirm|envoi|écri))/,
  // de: "ich gebe das an das Team weiter", "jemand meldet sich", "das Team schickt euch"
  /\b(weiter|weitergeleitet|leite|verbinde)\b[^.?!\n]{0,40}\b(team|kollege|kollegin)\b|\b(team|kollege|kollegin|jemand)\b[^.?!\n]{0,40}\b(meldet|melden|antwortet|antworten|bestätigt|bestätigen|kontaktiert|schickt|schicken|sendet|weiter)\b/,
  // it: "vi passo al team", "il team vi risponde"
  /\b(passo|giro|inoltro)\b[^.?!\n]{0,40}\b(team|collega|squadra)\b|\b(team|collega|squadra|qualcuno)\b[^.?!\n]{0,40}\b(risponde|rispondono|conferma|contatta|ti|vi)\b/,
  // nl: "ik verbind je door met een collega", "iemand van het team neemt contact op"
  /\b(verbind|doorverbind|doorgestuurd|stuur)\b[^.?!\n]{0,40}\b(collega|team)\b|\b(team|collega|iemand)\b[^.?!\n]{0,40}\b(neemt|reageert|stuurt|bevestigt|antwoordt)\b/,
].map(re)

// Oraciones condicionales: "si quieres, te paso", "if you want, I can connect you".
const OFFER = re(/^\s*(si\b|if\b|se\b(?! (lo|la|los|las) )|wenn\b|falls\b|se vuoi|s'il|si vous)/)
// "te puedo pasar con el equipo", "I can connect you": ofrece, no promete. ("so they can check" si es promesa.)
const CAN = re(/\b(puedo|podemos|podría|podríamos)\s+(pasar|conectar|comunicar|transferir)|\b(I|we)\s+(can|could)\s+(connect|pass|transfer|put|forward|hand)|\b(posso|podemos)\s+(passar|transferir)|\bkann\b[^.?!\n]{0,20}\b(verbinden|weiterleiten)|\bpeux\b[^.?!\n]{0,20}\b(transf|pass)/)

export function promisesTeam(reply: string): boolean {
  // Por oracion, con su signo: las preguntas son ofertas, no promesas.
  const sentences = reply.match(/[^.?!\n]+[.?!]*/g) ?? []
  return sentences.some((raw) => {
    const sentence = raw.trim()
    if (!sentence || sentence.endsWith('?') || /^[¿]/.test(sentence)) return false
    // "Si quieres, te paso..." / "If you'd like, I can connect you..."
    if (OFFER.test(sentence)) return false
    // "I can connect you" / "te puedo pasar": ofrece, no promete
    if (CAN.test(sentence)) return false
    return PROMISES.some((re) => re.test(sentence))
  })
}
