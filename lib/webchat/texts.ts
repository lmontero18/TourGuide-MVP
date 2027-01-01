// Textos del chat de la pagina. No van en messages/: el idioma es el del
// visitante, no el del panel, y Configuracion los muestra en los dos.
import type { WebLang } from './config'

export interface WebTexts {
  title: string // nombre accesible del chat
  subtitle: string
  other: string
  placeholder: string
  send: string
  close: string
  typing: string
  you: string
  team: string
  waiting: string
  waitingNoEmail: string
  failed: string
  limited: string
  offline: string
  privacy: string
  tourMessage: (tour: string) => string
}

export const WEB_TEXTS: Record<WebLang, WebTexts> = {
  es: {
    title: 'Chat con la agencia',
    subtitle: 'Te contestamos aquí mismo',
    other: 'Tengo otra pregunta',
    placeholder: 'Escribe tu mensaje',
    send: 'Enviar',
    close: 'Cerrar el chat',
    typing: 'Escribiendo…',
    you: 'Tú',
    team: 'Equipo',
    waiting: 'Te contesta una persona del equipo. Si cierras la página, te escribe al correo que nos dejaste.',
    waitingNoEmail: 'Te contesta una persona del equipo. Si vas a cerrar la página, déjanos tu correo aquí para responderte.',
    failed: 'No se envió. Tocar para reintentar',
    limited: 'Hay muchos mensajes ahora mismo. Espera un minuto e inténtalo de nuevo.',
    offline: 'Sin conexión. Intentando de nuevo…',
    privacy: 'Privacidad',
    tourMessage: (tour) => `Quiero información de ${tour}.`,
  },
  en: {
    title: 'Chat with the agency',
    subtitle: 'We reply right here',
    other: 'I have another question',
    placeholder: 'Type your message',
    send: 'Send',
    close: 'Close chat',
    typing: 'Typing…',
    you: 'You',
    team: 'Team',
    waiting: 'Someone on the team will reply. If you close this page, they’ll write to the email you left.',
    waitingNoEmail: 'Someone on the team will reply. If you’re closing this page, leave your email here so they can answer you.',
    failed: 'Not sent. Tap to try again',
    limited: 'There are too many messages right now. Wait a minute and try again.',
    offline: 'No connection. Trying again…',
    privacy: 'Privacy',
    tourMessage: (tour) => `I would like information about ${tour}.`,
  },
}
