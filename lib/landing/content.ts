import type { Locale } from "@/i18n/config";
import type { DemoChapter, DemoTexts } from "./demoScript";

// Contenido de la landing (app/[locale]/(marketing)/page.tsx). Todo el texto
// vive aca para poder editarlo sin tocar JSX.
//
// - Español: copiado tal cual del diseño (docs/design/tourfy-landing-handoff).
//   La landing usa "usted" a proposito: le habla al dueño de la agencia.
// - Ingles: BORRADOR para revisar.
// - Los textos entre corchetes ([X], [X minutos]...) son pendientes
//   de contenido: se muestran tal cual hasta completarlos.

export const WHATSAPP_NUMBER = "50687745540"; // +506 8774 5540
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

/** Link a WhatsApp con el mensaje ya escrito. */
export function whatsappLink(text?: string): string {
  return text ? `${WHATSAPP_URL}?text=${encodeURIComponent(text)}` : WHATSAPP_URL;
}

export const ECOTERRA_URL = "https://ecoterracostarica.com/es/";
export const LOGIN_PATH = "/login";
export const BLOG_PATH = "/blog";

export type Stage = "nuevo" | "cotizando" | "listo" | "reservado" | "perdido";
export type Temperature = "frio" | "tibio" | "caliente";

interface PriceRow {
  name: string;
  price: string;
}

interface MiniKanbanColumn {
  stage: Exclude<Stage, "perdido">;
  label: string;
  cards: { title: string; meta: string }[];
}

export interface Plan {
  id: "starter" | "pro";
  name: string;
  description: string;
  price: string;
  period: string;
  features: string[];
  cta: string;
  /** Mensaje que se precarga en WhatsApp al tocar el boton del plan */
  whatsappText: string;
  highlighted: boolean;
}

export interface LandingContent {
  meta: { title: string; description: string };
  whatsappText: { contact: string; demo: string };
  announcement: { tag: string; text: string; link: string };
  nav: {
    skip: string;
    label: string;
    menuLabel: string;
    openMenu: string;
    closeMenu: string;
    home: string;
    features: string;
    how: string;
    pricing: string;
    faq: string;
    blog: string;
    login: string;
    contact: string;
    /** Idioma actual, en el boton del header */
    languageShort: string;
    /** Nombre del otro idioma, en el menu movil */
    otherLanguage: string;
    switchLanguage: string;
    themeToLight: string;
    themeToDark: string;
  };
  hero: {
    sectionLabel: string;
    badge: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
  };
  /** Demo animada del hero. El guion esta en lib/landing/demoScript.ts; los
      textos del panel salen de messages/ (los mismos de la app). */
  demo: {
    label: string;
    tabsLabel: string;
    play: string;
    pause: string;
    sample: string;
    chapters: Record<DemoChapter, { tab: string; caption: string }>;
    agency: { initials: string; name: string; city: string };
    user: string;
    panel: { hot: string; tripTitle: string; missing: string; tour: string; date: string; group: string; pickup: string; quoted: string };
    texts: DemoTexts;
  };
  logos: { sectionLabel: string; title: string; ecoterraLabel: string; ecoterraTitle: string };
  features: {
    overline: string;
    title: string;
    prices: { title: string; body: string; ratesLabel: string; rates: PriceRow[]; question: string; answer: string; bot: string; handoff: string };
    handoff: { title: string; body: string; initials: string; toastTitle: string; toastDetail: string; toastAction: string; flow: [string, string, string] };
    speed: { title: string; body: string; queryLabel: string; replyLabel: string; time: string; kpi: string; kpiNote: string };
    media: { title: string; body: string; audioLength: string; hotel: string; pickup: string; file: string; fileTag: string };
    followUp: { title: string; body: string; templateTitle: string; templateBody: string; read: string };
    pipeline: { title: string; body: string; columns: MiniKanbanColumn[] };
  };
  testimonials: {
    sectionLabel: string;
    overline: string;
    title: string;
    items: { quote: string; name: string; role: string }[];
  };
  how: {
    overline: string;
    title: string;
    body: string;
    step1: { title: string; body: string; rates: PriceRow[] };
    step2: { title: string; body: string; numberLabel: string; number: string; online: string; team: string; teamInitials: string[] };
    step3: { title: string; body: string; initials: string; toast: string; action: string };
    tags: string[];
  };
  stats: {
    sectionLabel: string;
    overline: string;
    title: string;
    /** `live`: el valor sale de la base (lib/landing/stats.ts); `value` queda de respaldo */
    items: { value: string; label: string; live?: "botMessages"; source?: { text: string; url: string } }[];
  };
  origin: { sectionLabel: string; overline: string; title: string; body: string; imageAltNight: string; imageAltDay: string };
  pricing: {
    overline: string;
    title: string;
    roi: { items: { label: string; value: string }[]; note: string };
    plans: Plan[];
    promises: { value: string; label: string; note: string }[];
    roadmapTitle: string;
    roadmap: string[];
    footnote: string;
  };
  faq: { overline: string; title: string; items: { question: string; answer: string }[] };
  cta: { sectionLabel: string; title: string; body: string; button: string; checks: string[] };
  footer: {
    tagline: string;
    status: string;
    product: string;
    contact: string;
    legal: string;
    whatsapp: string;
    email: string;
    terms: string;
    privacy: string;
    dataDeletion: string;
    copyright: string;
  };
}

const es: LandingContent = {
  meta: {
    title: "Tourfy | Sus tours se venden solos a las 2 de la mañana",
    description:
      "Tourfy contesta su WhatsApp en menos de 1 minuto, en el idioma del turista, con sus tours y sus precios reales. Cuando el cliente está listo para reservar, se lo pasa a su equipo.",
  },
  whatsappText: {
    contact: "Hola, quiero saber más de Tourfy.",
    demo: "Hola, quiero ver Tourfy funcionando con mis tours.",
  },
  announcement: {
    tag: "Sin contrato",
    text: "Lo dejamos contestando su WhatsApp en una sola llamada.",
    link: "Empezar",
  },
  nav: {
    skip: "Saltar al contenido",
    label: "Principal",
    menuLabel: "Menú",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    home: "Tourfy, inicio",
    features: "Características",
    how: "Cómo funciona",
    pricing: "Precios",
    faq: "Preguntas frecuentes",
    blog: "Blog",
    login: "Entrar",
    contact: "Escribirnos",
    languageShort: "ES",
    otherLanguage: "English",
    switchLanguage: "Ver el sitio en inglés",
    themeToLight: "Cambiar a tema claro",
    themeToDark: "Cambiar a tema oscuro",
  },
  hero: {
    sectionLabel: "Inicio",
    badge: "Costa Rica",
    eyebrow: "Para agencias y operadoras de tours que venden por WhatsApp",
    title: "Sus tours se venden solos a las 2 de la mañana.",
    subtitle:
      "Tourfy contesta su WhatsApp en menos de 1 minuto, en el idioma del turista, con sus tours y sus precios reales. Cuando el cliente está listo para reservar, se lo pasa a su equipo.",
    primaryCta: "Verlo funcionando con sus tours",
    secondaryCta: "Ver cómo funciona",
  },
  demo: {
    label: "Demostración del panel de Tourfy: llegan cuatro consultas a la vez y el bot las contesta todas; el equipo toma a la clienta que quiere pagar, marca la reserva y la venta aparece en Métricas.",
    tabsLabel: "Partes de la demostración",
    play: "Reproducir la demostración",
    pause: "Pausar la demostración",
    sample: "Datos de ejemplo",
    chapters: {
      bot: { tab: "Bot", caption: "11:47 p. m. Cuatro turistas escriben a la vez y el bot les contesta a todos en menos de 1 minuto." },
      inbox: { tab: "Bandeja", caption: "7:02 a. m. Su equipo ve solo a la clienta que ya quiere pagar." },
      booked: { tab: "Reservado", caption: "La venta se marca en el mismo chat, mientras el bot atiende a los que siguen llegando." },
      metrics: { tab: "Métricas", caption: "Usted ve cuánto vendió, cuántas consultas llegaron y qué tours piden más." },
    },
    agency: { initials: "AA", name: "Agencia Arenal", city: "La Fortuna" },
    user: "Daniela Solano",
    panel: { hot: "Caliente", tripTitle: "Datos del viaje", missing: "Falta", tour: "Tour", date: "Fecha", group: "Grupo", pickup: "Recogida", quoted: "Cotizado" },
    texts: {
      people: {
        sofia: { name: "Sofía Ramírez", phone: "+525555550148" },
        lucas: { name: "Lucas Martín", phone: "+34600000142" },
        ana: { name: "Ana Beltrán", phone: "+573000000142" },
        diego: { name: "Diego Torres", phone: "+5491100000142" },
        emma: { name: "Elena Castro", phone: "+50680000142" },
        tomas: { name: "Tomás Rojas", phone: "+56900000142" },
      },
      past: [
        ["María González", "+50680000143", "¡Listo, muchas gracias!"],
        ["Pedro Salas", "+525555550149", "Gracias, lo consulto con mi esposa"],
      ],
      say: {
        sofiaAsks: "¡Hola! ¿Cuánto cuesta el tour al Volcán Arenal para 4 personas este sábado?",
        sofiaQuote: "¡Hola! La caminata al Volcán Arenal cuesta $65 por adulto, con recogida en el hotel. Para 4 son $260. ¿En qué hotel se hospedan?",
        sofiaBooks: "En Lomas del Volcán. ¡Queremos reservar! ¿Cómo pagamos?",
        sofiaHandoff: "¡Excelente elección! Le paso con nuestro equipo. A primera hora le envían el link de pago.",
        sofiaPaid: "¡Listo, ya pagué! Nos vemos el sábado 🌋",
        agentHello: "¡Buenos días, Sofía! Soy Daniela. Le acabo de enviar el link de pago de los 4 espacios.",
        agentThanks: "¡Confirmado! Pasamos por ustedes el sábado a las 7:30 a. m.",
        lucasAsks: "Buenas, ¿qué precio tienen los puentes colgantes para 2, mañana?",
        lucasQuote: "¡Hola! Los puentes colgantes cuestan $74 por adulto, $148 para 2. ¿En qué hotel se hospedan?",
        anaAsks: "Hola, ¿cuánto vale el tour a la catarata?",
        anaQuote: "¡Hola! La Catarata La Fortuna cuesta $63 por persona. ¿Para qué día y cuántas personas?",
        diegoAsks: "Hola, ¿recogen en el Hotel Arenal Kioro?",
        diegoReply: "¡Hola! Sí, pasamos por el Hotel Arenal Kioro. ¿Qué tour le interesa y para cuántas personas?",
        emmaAsks: "¡Hola! ¿La caminata nocturna sirve para un niño de 6 años?",
        emmaReply: "¡Hola! Sí, a los niños les encanta. Empieza a las 5:45 p. m. ¿Para cuántas personas sería?",
        tomasAsks: "¿Tienen espacio para 3 mañana temprano?",
        tomasReply: "¡Hola, Tomás! ¿Qué tour le interesa: el volcán, los puentes colgantes o la catarata?",
      },
      night: ["11:47 p. m.", "11:48 p. m.", "11:49 p. m."],
      morning: ["7:02 a. m.", "7:05 a. m.", "7:06 a. m."],
      tours: { volcano: "Volcán Arenal", bridges: "Puentes colgantes", waterfall: "Catarata La Fortuna", nightWalk: "Caminata nocturna" },
      saturday: "Sábado",
      tomorrow: "Mañana",
      adults4: "4 adultos",
      adults2: "2 adultos",
    },
  },
  logos: {
    sectionLabel: "Agencias que confían en Tourfy",
    title: "Agencias de tours que confían en Tourfy",
    ecoterraLabel: "Ecoterra Costa Rica (abre su sitio web)",
    ecoterraTitle: "Ecoterra Costa Rica",
  },
  features: {
    overline: "Características",
    title: "Hace lo que haría su mejor vendedor, sin horario ni días libres.",
    prices: {
      title: "Nunca inventa un precio",
      body: "Solo cotiza con sus tours, tarifas y políticas. Si no sabe algo, se lo pasa a su equipo.",
      ratesLabel: "Sus tarifas",
      rates: [
        { name: "Volcán Arenal", price: "$61" },
        { name: "Puentes colgantes", price: "$74" },
        { name: "Catarata La Fortuna", price: "$63" },
      ],
      question: "Do you have a helicopter tour?",
      answer: "Let me check with our team and get right back to you.",
      bot: "Bot",
      handoff: "Pasado a su equipo",
    },
    handoff: {
      title: "Le pasa el cliente cuando ya quiere pagar",
      body: "Le llega una alerta y toma el chat con un clic. Cuando termina, se lo devuelve al bot.",
      initials: "SR",
      toastTitle: "Sofía Ramírez quiere pagar",
      toastDetail: "Volcán Arenal · 4 adultos · $260",
      toastAction: "Tomar chat",
      flow: ["Bot atendiendo", "Usted toma el chat", "Vuelve al bot"],
    },
    speed: {
      title: "Contesta en menos de 1 minuto, en el idioma del turista",
      body: "Inglés, español, francés, alemán. Con el tono de su agencia.",
      queryLabel: "Consulta del turista",
      replyLabel: "Respuesta de Tourfy",
      time: "11:47 p. m.",
      kpi: "< 1 min",
      kpiNote: "a cualquier hora",
    },
    media: {
      title: "Entiende audios, fotos y ubicaciones",
      body: "Transcribe notas de voz, lee capturas y manda los comprobantes de pago a su equipo para confirmar.",
      audioLength: "0:14",
      hotel: "Hotel Lomas del Volcán",
      pickup: "Recogida 7:30 a. m.",
      file: "comprobante.jpg",
      fileTag: "A su equipo",
    },
    followUp: {
      title: "Recupera al cliente que dejó de responder",
      body: "Recordatorios y seguimientos con plantillas aprobadas por Meta, incluso después de 24 horas.",
      templateTitle: "Seguimiento de su cotización",
      templateBody: "Hi Mark! Still thinking about Río Celeste? We have 4 spots left for Saturday.",
      read: "Leído",
    },
    pipeline: {
      title: "Sabe quién preguntó, por qué tour y para cuándo",
      body: "Cada conversación queda con tour, fecha, grupo y cotización. Usted marca la venta y el monto.",
      columns: [
        { stage: "nuevo", label: "Nuevo", cards: [{ title: "Catarata La Fortuna", meta: "Falta fecha" }] },
        { stage: "cotizando", label: "Cotizando", cards: [{ title: "Río Celeste", meta: "2 · sáb" }, { title: "Canopy", meta: "4 · dom" }] },
        { stage: "listo", label: "Listo para cerrar", cards: [{ title: "Volcán Arenal", meta: "$260" }, { title: "Rafting", meta: "$340" }] },
        { stage: "reservado", label: "Reservado", cards: [{ title: "Caminata nocturna", meta: "$168" }] },
      ],
    },
  },
  testimonials: {
    sectionLabel: "Prueba social",
    overline: "Agencias que ya lo usan",
    title: "Lo que dicen las agencias que venden con Tourfy.",
    items: [
      { quote: "1 de cada 3 consultas las perdíamos fuera de horario.", name: "Paul Valenciano", role: "CEO · Ecoterra Costa Rica" },
      { quote: "Ahora recuperamos esas consultas, hasta cuando estamos cerrados.", name: "Paul Valenciano", role: "CEO · Ecoterra Costa Rica" },
      { quote: "Si no tuviéramos Tourfy, no sabríamos lo que estábamos perdiendo.", name: "Paul Valenciano", role: "CEO · Ecoterra Costa Rica" },
    ],
  },
  how: {
    overline: "Cómo funciona",
    title: "Funcionando después de una sola llamada.",
    body: "En una videollamada de 40 minutos cargamos sus tours, conectamos su WhatsApp y lo dejamos funcionando. Usted no tiene que aprender nada nuevo.",
    step1: {
      title: "Nos manda su web o su lista de precios en PDF",
      body: "Tourfy lee sus tours, horarios, políticas y preguntas frecuentes, y usted revisa todo antes de activarlo.",
      rates: [
        { name: "Volcán Arenal", price: "$61" },
        { name: "Puentes colgantes", price: "$74" },
        { name: "Catarata La Fortuna", price: "$63" },
      ],
    },
    step2: {
      title: "Conectamos su WhatsApp",
      body: "Con el mismo número que ya usa en WhatsApp Business. Su equipo sigue viendo y respondiendo todos los chats.",
      numberLabel: "Su número de WhatsApp",
      number: "+506 8XXX XXXX",
      online: "En línea",
      team: "Su equipo ve y responde todos los chats",
      teamInitials: ["AM", "JC", "LR"],
    },
    step3: {
      title: "Usted solo cierra ventas",
      body: "Le llega una alerta cuando un cliente quiere reservar. El resto lo contesta Tourfy.",
      initials: "SR",
      toast: "Sofía quiere reservar · $260",
      action: "Tomar",
    },
    tags: ["Sin programar", "Lo configuramos nosotros", "Mantenimiento incluido"],
  },
  stats: {
    sectionLabel: "Números",
    overline: "Números",
    title: "Hecho para que ninguna consulta se quede sin respuesta.",
    items: [
      { value: "< 1 min", label: "Primera respuesta, a cualquier hora" },
      { value: "24/7", label: "Sin días libres ni feriados" },
      {
        value: "7 veces",
        label: "Más probable que una consulta avance si se responde en la primera hora",
        source: { text: "Fuente: Harvard Business Review, 1,25 millones de consultas", url: "https://hbr.org/2011/03/the-short-life-of-online-sales-leads" },
      },
      { value: "396", label: "Mensajes de turistas contestados por Tourfy", live: "botMessages" },
    ],
  },
  origin: {
    sectionLabel: "Por qué existe Tourfy",
    overline: "Por qué existe Tourfy",
    title: "Crecimos dentro de una agencia de tours en La Fortuna.",
    body: "Vimos cuántas reservas se perdían porque nadie contestaba el WhatsApp a las 10 de la noche. Tourfy es lo que nos hubiera gustado tener.",
    imageAltNight: "Agencia de tours cerrada de noche en La Fortuna, con un celular lleno de mensajes sin responder",
    imageAltDay: "Agencia de tours en La Fortuna, con un celular lleno de mensajes sin responder",
  },
  pricing: {
    overline: "Precios",
    title: "Una sola reserva extra al mes ya paga Tourfy.",
    roi: {
      items: [
        { label: "Tour promedio", value: "$60" },
        { label: "Grupo", value: "× 3" },
        { label: "Una reserva", value: "= $180" },
      ],
      note: "Con una sola reserva que hoy se pierde de noche, el plan Starter ya se paga solo.",
    },
    plans: [
      {
        id: "starter",
        name: "Starter",
        description: "Para agencias que quieren dejar de perder consultas.",
        price: "$80",
        period: "USD al mes",
        features: [
          "Sin límite de mensajes del bot*",
          "Responde en el idioma del turista y entiende audios y fotos",
          "Cargamos sus tours y precios",
          "Chat en vivo con usuarios ilimitados",
          "Alertas cuando un cliente quiere reservar",
          "Métricas del bot y del equipo",
        ],
        cta: "Empezar con Starter",
        whatsappText: "Hola, quiero empezar con el plan Starter de Tourfy.",
        highlighted: false,
      },
      {
        id: "pro",
        name: "Pro",
        description: "Para operadoras con equipo de ventas que quieren medir quién vende qué.",
        price: "$125",
        period: "USD al mes",
        features: [
          "Todo lo de Starter",
          "Tablero de leads y ventas por persona",
          "Hora de recogida en el hotel",
          "Resumen diario y mensual por correo",
          "Su logo en el panel y exportación CSV",
          "Soporte prioritario por WhatsApp",
        ],
        cta: "Empezar con Pro",
        whatsappText: "Hola, quiero empezar con el plan Pro de Tourfy.",
        highlighted: true,
      },
    ],
    promises: [
      { value: "0", label: "Contratos", note: "Paga mes a mes y cancela cuando quiera." },
      { value: "1 llamada", label: "Para dejarlo funcionando", note: "Lo configuramos nosotros con usted." },
    ],
    roadmapTitle: "En camino para Pro",
    roadmap: ["Seguimientos automáticos", "Respuestas rápidas", "Notas internas", "Links de pago", "Campañas de plantillas"],
    footnote: "*Meta cobra aparte las plantillas y los mensajes por encima de su capa gratuita. Lo explicamos en las preguntas frecuentes.",
  },
  faq: {
    overline: "Preguntas frecuentes",
    title: "Lo que nos preguntan antes de empezar.",
    items: [
      { question: "¿Y si el bot le dice algo incorrecto a un cliente?", answer: "Solo responde con sus tours, precios y políticas. Si no sabe algo, se lo pasa a su equipo." },
      { question: "¿Pierdo el control de mi WhatsApp?", answer: "No. Su equipo ve todos los chats y toma cualquiera con un clic." },
      { question: "¿Tengo que cambiar de número?", answer: "No. Conectamos el número que ya usa en la app de WhatsApp Business y puede seguir contestando desde el celular." },
      { question: "¿Cuánto pago a Meta aparte?", answer: "Meta da 1.000 respuestas gratis al mes por número. Las plantillas y las respuestas por encima de eso las cobra Meta directo a la agencia, según el país del turista. Por ejemplo, 3.600 respuestas en un mes a números de Estados Unidos cuestan unos $9." },
      { question: "¿En qué idiomas responde?", answer: "En el idioma en que le escriba el cliente." },
      { question: "¿Hay contrato?", answer: "No. Paga mes a mes y cancela cuando quiera." },
      { question: "¿Cuánto tarda en estar funcionando?", answer: "Una llamada de 40 minutos." },
    ],
  },
  cta: {
    sectionLabel: "Empezar con Tourfy",
    title: "Su próximo cliente le está escribiendo ahora mismo.",
    body: "Cada consulta sin responder es una reserva que se va a otra agencia. Lo dejamos funcionando en una sola llamada.",
    button: "Escribirnos por WhatsApp",
    checks: ["Lo configuramos nosotros", "Sin contrato"],
  },
  footer: {
    tagline: "IA de WhatsApp para agencias de tours. Hecho en Costa Rica, por gente que creció dentro de una agencia de tours.",
    status: "Todos los sistemas operativos",
    product: "Producto",
    contact: "Contacto",
    legal: "Legal",
    whatsapp: "WhatsApp",
    email: "naia@naiaautomate.com",
    terms: "Términos",
    privacy: "Privacidad",
    dataDeletion: "Eliminación de datos",
    copyright: "© 2026 Tourfy · NOMADAI LLC",
  },
};

// BORRADOR en ingles — pendiente de revision. Los mensajes del turista y del
// bot ya estaban en ingles en el diseño y quedan iguales.
const en: LandingContent = {
  meta: {
    title: "Tourfy | Your tours sell themselves at 2 a.m.",
    description:
      "Tourfy answers your WhatsApp in under 1 minute, in the traveler's language, with your real tours and prices. When the customer is ready to book, it hands them to your team.",
  },
  whatsappText: {
    contact: "Hi, I'd like to know more about Tourfy.",
    demo: "Hi, I'd like to see Tourfy working with my tours.",
  },
  announcement: {
    tag: "No contract",
    text: "We'll have it answering your WhatsApp after a single call.",
    link: "Get started",
  },
  nav: {
    skip: "Skip to content",
    label: "Main",
    menuLabel: "Menu",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    home: "Tourfy, home",
    features: "Features",
    how: "How it works",
    pricing: "Pricing",
    faq: "FAQ",
    blog: "Blog",
    login: "Log in",
    contact: "Message us",
    languageShort: "EN",
    otherLanguage: "Español",
    switchLanguage: "View the site in Spanish",
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
  },
  hero: {
    sectionLabel: "Home",
    badge: "Costa Rica",
    eyebrow: "For tour agencies and operators that sell on WhatsApp",
    title: "Your tours sell themselves at 2 a.m.",
    subtitle:
      "Tourfy answers your WhatsApp in under 1 minute, in the traveler's language, with your real tours and prices. When the customer is ready to book, it hands them to your team.",
    primaryCta: "See it working with your tours",
    secondaryCta: "See how it works",
  },
  demo: {
    label: "Demo of the Tourfy panel: four inquiries arrive at once and the bot answers them all; the team takes over the customer who wants to pay, marks the booking, and the sale shows up in Metrics.",
    tabsLabel: "Parts of the demo",
    play: "Play the demo",
    pause: "Pause the demo",
    sample: "Sample data",
    chapters: {
      bot: { tab: "Bot", caption: "11:47 p.m. Four travelers write at once and the bot answers all of them in under 1 minute." },
      inbox: { tab: "Inbox", caption: "7:02 a.m. Your team sees only the customer who is ready to pay." },
      booked: { tab: "Booked", caption: "The sale is marked right in the chat, while the bot handles the ones still arriving." },
      metrics: { tab: "Metrics", caption: "You see how much you sold, how many inquiries came in and which tours people ask for." },
    },
    agency: { initials: "AA", name: "Agencia Arenal", city: "La Fortuna" },
    user: "Daniela Solano",
    panel: { hot: "Hot", tripTitle: "Trip details", missing: "Missing", tour: "Tour", date: "Date", group: "Group", pickup: "Pickup", quoted: "Quoted" },
    texts: {
      people: {
        sofia: { name: "Sophie Miller", phone: "+15125550148" },
        lucas: { name: "Luke Martin", phone: "+353209130142" },
        ana: { name: "Anna Webb", phone: "+12125550142" },
        diego: { name: "Daniel Torres", phone: "+13055550142" },
        emma: { name: "Emma Byrne", phone: "+353209130143" },
        tomas: { name: "Tom Becker", phone: "+14155550142" },
      },
      past: [
        ["Mary Collins", "+16175550142", "All set, thank you so much!"],
        ["Peter Lind", "+12065550142", "Thanks, I'll check with my wife"],
      ],
      say: {
        sofiaAsks: "Hi! How much is the Arenal volcano tour for 4 people this Saturday?",
        sofiaQuote: "Hi! The Arenal Volcano Hike is $65 per adult with hotel pickup, so $260 for 4. Which hotel are you staying at?",
        sofiaBooks: "Lomas del Volcán. We want to book! How do we pay?",
        sofiaHandoff: "Great choice! I'm passing you to our team. First thing in the morning they'll send you the payment link.",
        sofiaPaid: "Done, just paid! See you on Saturday 🌋",
        agentHello: "Good morning Sophie! I'm Daniela. I just sent you the payment link for the 4 spots.",
        agentThanks: "Confirmed! We'll pick you up on Saturday at 7:30 a.m.",
        lucasAsks: "Hello, how much are the hanging bridges for 2, tomorrow?",
        lucasQuote: "Hi! The hanging bridges are $74 per adult, $148 for 2. Which hotel are you staying at?",
        anaAsks: "Hi, how much is the waterfall tour?",
        anaQuote: "Hi! La Fortuna Waterfall is $63 per person. For which day and how many people?",
        diegoAsks: "Hi, do you pick up at Hotel Arenal Kioro?",
        diegoReply: "Hi! Yes, we pick up at Hotel Arenal Kioro. Which tour are you interested in, and for how many people?",
        emmaAsks: "Hi! Is the night walk ok for a 6 year old?",
        emmaReply: "Hi! Yes, kids love it. It starts at 5:45 p.m. For how many people?",
        tomasAsks: "Do you have space for 3 tomorrow morning?",
        tomasReply: "Hi Tom! Which tour are you interested in: the volcano, the hanging bridges or the waterfall?",
      },
      night: ["11:47 p.m.", "11:48 p.m.", "11:49 p.m."],
      morning: ["7:02 a.m.", "7:05 a.m.", "7:06 a.m."],
      tours: { volcano: "Arenal Volcano", bridges: "Hanging bridges", waterfall: "La Fortuna Waterfall", nightWalk: "Night walk" },
      saturday: "Saturday",
      tomorrow: "Tomorrow",
      adults4: "4 adults",
      adults2: "2 adults",
    },
  },
  logos: {
    sectionLabel: "Agencies that trust Tourfy",
    title: "Tour agencies that trust Tourfy",
    ecoterraLabel: "Ecoterra Costa Rica (opens their website)",
    ecoterraTitle: "Ecoterra Costa Rica",
  },
  features: {
    overline: "Features",
    title: "It does what your best salesperson would, with no hours or days off.",
    prices: {
      title: "Never makes up a price",
      body: "It only quotes with your tours, rates and policies. If it doesn't know something, it hands it to your team.",
      ratesLabel: "Your rates",
      rates: [
        { name: "Arenal Volcano", price: "$61" },
        { name: "Hanging bridges", price: "$74" },
        { name: "La Fortuna Waterfall", price: "$63" },
      ],
      question: "Do you have a helicopter tour?",
      answer: "Let me check with our team and get right back to you.",
      bot: "Bot",
      handoff: "Handed to your team",
    },
    handoff: {
      title: "Hands you the customer when they're ready to pay",
      body: "You get an alert and take the chat with one click. When you're done, you hand it back to the bot.",
      initials: "SR",
      toastTitle: "Sofía Ramírez wants to pay",
      toastDetail: "Arenal Volcano · 4 adults · $260",
      toastAction: "Take chat",
      flow: ["Bot handling", "You take the chat", "Back to the bot"],
    },
    speed: {
      title: "Replies in under 1 minute, in the traveler's language",
      body: "English, Spanish, French, German. In your agency's tone.",
      queryLabel: "Traveler's question",
      replyLabel: "Tourfy's reply",
      time: "11:47 p.m.",
      kpi: "< 1 min",
      kpiNote: "at any hour",
    },
    media: {
      title: "Understands voice notes, photos and locations",
      body: "Transcribes voice notes, reads screenshots and sends payment receipts to your team to confirm.",
      audioLength: "0:14",
      hotel: "Hotel Lomas del Volcán",
      pickup: "Pickup 7:30 a.m.",
      file: "receipt.jpg",
      fileTag: "To your team",
    },
    followUp: {
      title: "Wins back the customer who stopped replying",
      body: "Reminders and follow-ups with Meta-approved templates, even after 24 hours.",
      templateTitle: "Following up on your quote",
      templateBody: "Hi Mark! Still thinking about Río Celeste? We have 4 spots left for Saturday.",
      read: "Read",
    },
    pipeline: {
      title: "Knows who asked, about which tour and for when",
      body: "Every conversation is saved with tour, date, group and quote. You mark the sale and the amount.",
      columns: [
        { stage: "nuevo", label: "New", cards: [{ title: "La Fortuna Waterfall", meta: "Date missing" }] },
        { stage: "cotizando", label: "Quoting", cards: [{ title: "Río Celeste", meta: "2 · Sat" }, { title: "Canopy", meta: "4 · Sun" }] },
        { stage: "listo", label: "Ready to close", cards: [{ title: "Arenal Volcano", meta: "$260" }, { title: "Rafting", meta: "$340" }] },
        { stage: "reservado", label: "Booked", cards: [{ title: "Night walk", meta: "$168" }] },
      ],
    },
  },
  testimonials: {
    sectionLabel: "Social proof",
    overline: "Agencies already using it",
    title: "What agencies selling with Tourfy say.",
    items: [
      { quote: "We were losing 1 in 3 inquiries after hours.", name: "Paul Valenciano", role: "CEO · Ecoterra Costa Rica" },
      { quote: "Now we win those inquiries back, even when we're closed.", name: "Paul Valenciano", role: "CEO · Ecoterra Costa Rica" },
      { quote: "Without Tourfy, we wouldn't know what we were losing.", name: "Paul Valenciano", role: "CEO · Ecoterra Costa Rica" },
    ],
  },
  how: {
    overline: "How it works",
    title: "Up and running after a single call.",
    body: "On a 40-minute video call we load your tours, connect your WhatsApp and leave it running. You don't have to learn anything new.",
    step1: {
      title: "Send us your website or your price list as a PDF",
      body: "Tourfy reads your tours, schedules, policies and FAQs, and you review everything before turning it on.",
      rates: [
        { name: "Arenal Volcano", price: "$61" },
        { name: "Hanging bridges", price: "$74" },
        { name: "La Fortuna Waterfall", price: "$63" },
      ],
    },
    step2: {
      title: "We connect your WhatsApp",
      body: "With the same number you already use on WhatsApp Business. Your team keeps seeing and answering every chat.",
      numberLabel: "Your WhatsApp number",
      number: "+506 8XXX XXXX",
      online: "Online",
      team: "Your team sees and answers every chat",
      teamInitials: ["AM", "JC", "LR"],
    },
    step3: {
      title: "You just close sales",
      body: "You get an alert when a customer wants to book. Tourfy answers the rest.",
      initials: "SR",
      toast: "Sofía wants to book · $260",
      action: "Take",
    },
    tags: ["No coding", "We set it up", "Maintenance included"],
  },
  stats: {
    sectionLabel: "Numbers",
    overline: "Numbers",
    title: "Built so no inquiry goes unanswered.",
    items: [
      { value: "< 1 min", label: "First reply, at any hour" },
      { value: "24/7", label: "No days off, no holidays" },
      {
        value: "7 times",
        label: "More likely to move an inquiry forward when you reply within the first hour",
        source: { text: "Source: Harvard Business Review, 1.25 million inquiries", url: "https://hbr.org/2011/03/the-short-life-of-online-sales-leads" },
      },
      { value: "396", label: "Traveler messages answered by Tourfy", live: "botMessages" },
    ],
  },
  origin: {
    sectionLabel: "Why Tourfy exists",
    overline: "Why Tourfy exists",
    title: "We grew up inside a tour agency in La Fortuna.",
    body: "We saw how many bookings were lost because nobody answered WhatsApp at 10 p.m. Tourfy is what we wish we'd had.",
    imageAltNight: "Tour agency closed at night in La Fortuna, with a phone full of unanswered messages",
    imageAltDay: "Tour agency in La Fortuna, with a phone full of unanswered messages",
  },
  pricing: {
    overline: "Pricing",
    title: "One extra booking a month pays for Tourfy.",
    roi: {
      items: [
        { label: "Average tour", value: "$60" },
        { label: "Group", value: "× 3" },
        { label: "One booking", value: "= $180" },
      ],
      note: "With a single booking you lose at night today, the Starter plan pays for itself.",
    },
    plans: [
      {
        id: "starter",
        name: "Starter",
        description: "For agencies that want to stop losing inquiries.",
        price: "$80",
        period: "USD per month",
        features: [
          "Unlimited bot messages*",
          "Replies in the traveler's language and understands voice notes and photos",
          "We load your tours and prices",
          "Live chat with unlimited users",
          "Alerts when a customer wants to book",
          "Bot and team metrics",
        ],
        cta: "Start with Starter",
        whatsappText: "Hi, I'd like to start with Tourfy's Starter plan.",
        highlighted: false,
      },
      {
        id: "pro",
        name: "Pro",
        description: "For operators with a sales team who want to measure who sells what.",
        price: "$125",
        period: "USD per month",
        features: [
          "Everything in Starter",
          "Leads board and sales per person",
          "Hotel pickup time",
          "Daily and monthly email summary",
          "Your logo in the dashboard and CSV export",
          "Priority support on WhatsApp",
        ],
        cta: "Start with Pro",
        whatsappText: "Hi, I'd like to start with Tourfy's Pro plan.",
        highlighted: true,
      },
    ],
    promises: [
      { value: "0", label: "Contracts", note: "Pay month to month and cancel anytime." },
      { value: "1 call", label: "To get it running", note: "We set it up with you." },
    ],
    roadmapTitle: "Coming to Pro",
    roadmap: ["Automatic follow-ups", "Quick replies", "Internal notes", "Payment links", "Template campaigns"],
    footnote: "*Meta charges separately for templates and for messages above its free tier. We explain it in the FAQ.",
  },
  faq: {
    overline: "FAQ",
    title: "What people ask us before getting started.",
    items: [
      { question: "What if the bot tells a customer something wrong?", answer: "It only answers with your tours, prices and policies. If it doesn't know something, it hands it to your team." },
      { question: "Do I lose control of my WhatsApp?", answer: "No. Your team sees every chat and can take any of them with one click." },
      { question: "Do I have to change my number?", answer: "No. We connect the number you already use on the WhatsApp Business app, and you can keep replying from your phone." },
      { question: "How much do I pay Meta on top?", answer: "Meta gives 1,000 free replies per month per number. Templates and replies above that are billed by Meta directly to the agency, based on the traveler's country. For example, 3,600 replies in a month to US numbers cost about $9." },
      { question: "Which languages does it reply in?", answer: "In whatever language the customer writes in." },
      { question: "Is there a contract?", answer: "No. You pay month to month and cancel anytime." },
      { question: "How long until it's running?", answer: "One 40-minute call." },
    ],
  },
  cta: {
    sectionLabel: "Get started with Tourfy",
    title: "Your next customer is messaging you right now.",
    body: "Every unanswered inquiry is a booking that goes to another agency. We get it running in a single call.",
    button: "Message us on WhatsApp",
    checks: ["We set it up", "No contract"],
  },
  footer: {
    tagline: "WhatsApp AI for tour agencies. Made in Costa Rica, by people who grew up inside a tour agency.",
    status: "All systems operational",
    product: "Product",
    contact: "Contact",
    legal: "Legal",
    whatsapp: "WhatsApp",
    email: "naia@naiaautomate.com",
    terms: "Terms",
    privacy: "Privacy",
    dataDeletion: "Data deletion",
    copyright: "© 2026 Tourfy · NOMADAI LLC",
  },
};

const CONTENT: Record<Locale, LandingContent> = { es, en };

export function getLandingContent(locale: Locale): LandingContent {
  return CONTENT[locale] ?? es;
}
