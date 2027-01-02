// Novedades de Tourfy que ve cada agencia en el panel 🎁 (TopBar). La mas
// nueva va primero. Al sacar una funcion que el cliente nota, agregar la
// entrada en el mismo PR. `adminOnly`: solo la ven los admins (ej. Tours).
// `feature`: solo la ven las orgs que tienen ese flag (una funcion en beta no
// se anuncia a todas las agencias).
import type { FeatureKey } from '@/lib/features'

export interface ChangelogEntry {
  id: string
  date: string // ISO con hora: se compara contra users.changelog_seen_at
  href?: string
  adminOnly?: boolean
  feature?: FeatureKey
  es: { title: string; body: string }
  en: { title: string; body: string }
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    id: 'customers',
    date: '2027-01-02T04:30:00Z',
    href: '/customers',
    feature: 'customers',
    es: {
      title: 'Todos tus clientes en un solo lugar',
      body: 'En Clientes está cada persona que te ha escrito, con sus viajes y las notas de tu equipo. Búscala por nombre, teléfono o por algo que anotaron. El cliente no ve las notas.',
    },
    en: {
      title: 'All your customers in one place',
      body: 'Customers shows everyone who has written to you, with their trips and your team\'s notes. Search by name, phone or something you wrote down. Customers never see the notes.',
    },
  },
  {
    id: 'booking-form',
    date: '2027-01-02T04:05:00Z',
    href: '/settings/bot',
    adminOnly: true,
    es: {
      title: 'El bot pide los datos para reservar',
      body: 'Escribe en Configuración, Bot, qué necesitas para reservar: fecha, personas, correo. El bot se lo pide al cliente y pasa el chat a tu equipo cuando está completo. El nombre, correo y país quedan guardados en su ficha.',
    },
    en: {
      title: 'The bot asks for booking details',
      body: 'In Settings, Bot, write what you need to book: date, people, email. The bot asks the customer and hands the chat to your team once it has everything. Name, email and country are saved on their card.',
    },
  },
  {
    id: 'answer-on-return',
    date: '2027-01-02T04:04:00Z',
    href: '/conversations',
    es: {
      title: 'El bot contesta lo pendiente',
      body: 'Cuando le devuelves un chat al bot, contesta lo que el cliente había dejado sin respuesta. Antes esperaba al siguiente mensaje.',
    },
    en: {
      title: 'The bot answers what was pending',
      body: 'When you return a chat to the bot, it answers what the customer was still waiting on. Before, it waited for the next message.',
    },
  },
  {
    id: 'web-chat-test',
    date: '2027-01-02T01:30:00Z',
    href: '/settings/web-chat',
    adminOnly: true,
    feature: 'webChat',
    es: {
      title: 'Prueba tu bot antes de ponerlo en tu página',
      body: 'En Chat web puedes escribirle a tu bot como si fueras un cliente, sin que se guarde nada. También puedes subir ahí el logo que sale arriba del chat.',
    },
    en: {
      title: 'Test your bot before it goes on your website',
      body: 'In Website chat you can write to your bot as if you were a customer, and nothing is saved. You can also upload the logo shown at the top of the chat there.',
    },
  },
  {
    id: 'web-chat',
    date: '2027-01-02T00:35:00Z',
    href: '/settings/web-chat',
    adminOnly: true,
    feature: 'webChat',
    es: {
      title: 'Tu bot también contesta en tu página web',
      body: 'Pega un código una sola vez y tus visitantes hablan con tu bot sin salir de tu página. Cada chat entra a tu bandeja marcado como "Página web". Si ya la cerraron, tu respuesta les llega por correo.',
    },
    en: {
      title: 'Your bot now answers on your website too',
      body: 'Paste a code once and visitors talk to your bot without leaving your website. Every chat lands in your inbox marked "Website". If they already closed it, your reply goes to their email.',
    },
  },
  {
    id: 'tidy-inbox',
    date: '2027-01-02T00:30:00Z',
    href: '/conversations',
    feature: 'tidyInbox',
    es: {
      title: 'Una bandeja más ordenada',
      body: 'Cada chat muestra cuántos mensajes tienes sin leer, las etiquetas ocupan una sola línea y el buscador mira en todos los chats. Si usas el chat de tu página web, eliges el canal junto al título.',
    },
    en: {
      title: 'A tidier inbox',
      body: 'Each chat shows how many unread messages you have, tags fit on one line and search looks through every chat. If you use the chat on your website, pick the channel next to the title.',
    },
  },
  {
    id: 'attendant-per-chat',
    date: '2027-01-02T00:00:00Z',
    href: '/settings/agents',
    adminOnly: true,
    feature: 'attendantLock',
    es: {
      title: 'Mide a cada persona aunque compartan un correo',
      body: 'En Agentes marca qué cuentas usan varias personas. Ahí cada quien toca su nombre antes de contestar un chat o marcar una venta, y Métricas muestra una fila por persona.',
    },
    en: {
      title: 'Measure each person even on a shared login',
      body: 'In Agents, mark which accounts several people use. There, everyone taps their name before answering a chat or marking a sale, and Metrics shows one row per person.',
    },
  },
  {
    id: 'booking-prompt',
    date: '2027-01-01T23:45:00Z',
    href: '/conversations',
    feature: 'bookingPrompt',
    es: {
      title: 'Marca la reserva sin salir del chat',
      body: '"Marcar reservado" ahora está arriba del chat. Y cuando el cliente dice que ya pagó, manda un comprobante o tu equipo confirma, Tourfy te pregunta si ya reservó, con el monto cotizado listo.',
    },
    en: {
      title: 'Mark the booking without leaving the chat',
      body: '"Mark as booked" is now at the top of the chat. And when the customer says they paid, sends a receipt or your team confirms, Tourfy asks if they booked, with the quoted amount ready.',
    },
  },
  {
    id: 'catalog-orders',
    date: '2026-12-31T23:30:00Z',
    href: '/conversations',
    feature: 'catalogOrders',
    es: {
      title: 'Pedidos del catálogo con sus productos',
      body: 'Cuando un cliente te manda un pedido desde tu catálogo de WhatsApp, el chat muestra cada producto con cantidad, precio y total. La primera vez dices qué tour es y Tourfy lo recuerda.',
    },
    en: {
      title: 'Catalog orders with their products',
      body: 'When a customer sends an order from your WhatsApp catalog, the chat shows each product with quantity, price and total. The first time you say which tour it is, and Tourfy remembers it.',
    },
  },
  {
    id: 'stickers',
    date: '2026-12-31T23:15:00Z',
    href: '/conversations',
    es: {
      title: 'Stickers en el chat',
      body: 'Los stickers de tus clientes se ven como en WhatsApp, también los que se mueven. Con el botón Stickers, al lado del clip, mandas los tuyos: guarda uno que te manden o sube una imagen.',
    },
    en: {
      title: 'Stickers in the chat',
      body: 'Stickers from your customers look like they do on WhatsApp, including animated ones. Send your own with the Stickers button next to the paperclip: save one you receive or upload an image.',
    },
  },
  {
    id: 'message-reactions',
    date: '2026-12-31T19:00:00Z',
    href: '/conversations',
    feature: 'messageReactions',
    es: {
      title: 'Reacciona a los mensajes',
      body: 'Pasa el mouse sobre un mensaje, toca la carita y elige un emoji: al cliente le llega en WhatsApp. Las reacciones de tus clientes ahora se ven pegadas al mensaje.',
    },
    en: {
      title: 'React to messages',
      body: 'Hover over a message, tap the smiley and pick an emoji: your customer gets it on WhatsApp. Reactions from your customers now show right on the message.',
    },
  },
  {
    id: 'pickups-by-hour',
    date: '2026-12-31T19:00:00Z',
    href: '/tours',
    adminOnly: true,
    feature: 'pickupsByHour',
    es: {
      title: 'Varios tours en el mismo horario de recogida',
      body: 'Si tu Excel de recogidas tiene una columna por hora de salida, ahora marcas qué tours salen en cada una. Un tour puede ir solo en los horarios en que opera.',
    },
    en: {
      title: 'Several tours at the same pickup time',
      body: 'If your pickup spreadsheet has one column per departure time, you can now check which tours leave at each one. A tour can go only in the times it runs.',
    },
  },
  {
    id: 'quick-replies',
    date: '2026-12-31T18:00:00Z',
    href: '/templates',
    feature: 'quickReplies',
    es: {
      title: 'Respuestas rápidas en el chat',
      body: 'Guarda los textos que tu equipo manda todos los días. En el chat escribe / o toca el rayo, busca y elige: se agrega a tu mensaje y lo puedes cambiar antes de enviar. Se crean en Plantillas.',
    },
    en: {
      title: 'Quick replies in the chat',
      body: 'Save the texts your team sends every day. In the chat, type / or tap the lightning bolt, search and pick one: it is added to your message and you can edit it before sending. Create them in Templates.',
    },
  },
  {
    id: 'file-preview',
    date: '2026-12-31T17:15:00Z',
    href: '/conversations',
    es: {
      title: 'Mira el archivo antes de enviarlo',
      body: 'Al adjuntar un PDF o una foto en el chat, la ves en grande antes de mandarla y puedes agregarle un comentario. Ahora también puedes enviar Word y Excel.',
    },
    en: {
      title: 'See the file before you send it',
      body: 'When you attach a PDF or photo in the chat, you see it full size before sending and can add a comment. You can now send Word and Excel files too.',
    },
  },
  {
    id: 'mark-unread',
    date: '2026-12-31T16:00:00Z',
    href: '/conversations',
    feature: 'markUnread',
    es: {
      title: 'Marca un chat como no leído',
      body: 'Abre el menú de los tres puntos del chat y toca "Marcar como no leído". Vuelve a salir con el círculo resaltado hasta que lo abras otra vez. Solo cambia para ti, no para el resto del equipo.',
    },
    en: {
      title: 'Mark a chat as unread',
      body: 'Open the three-dot menu in the chat and tap "Mark as unread". It shows with the highlighted circle again until you open it. It only changes for you, not for the rest of the team.',
    },
  },
  {
    id: 'chat-documents',
    date: '2026-12-31T15:50:00Z',
    href: '/conversations',
    es: {
      title: 'Abre Word y Excel desde el chat',
      body: 'Los documentos que te mandan por WhatsApp (Word, Excel, PowerPoint y más) ahora se pueden descargar desde la conversación. Antes solo se abrían los PDF.',
    },
    en: {
      title: 'Open Word and Excel files from the chat',
      body: 'Documents you get on WhatsApp (Word, Excel, PowerPoint and more) can now be downloaded from the conversation. Before, only PDFs could be opened.',
    },
  },
  {
    id: 'inbox-newest-first',
    date: '2026-12-30T23:00:00Z',
    href: '/conversations',
    es: {
      title: 'Lo más nuevo, arriba',
      body: 'En "Por responder", el chat con el mensaje más reciente ahora sale primero. Además, lo que ya contestó el bot no aparece como mensaje nuevo: solo lo que le toca a tu equipo.',
    },
    en: {
      title: 'Newest chats on top',
      body: 'In "To answer", the chat with the most recent message now comes first. Also, chats the bot already answered no longer show as new messages: only the ones your team needs to answer do.',
    },
  },
  {
    id: 'chat-audio',
    date: '2026-12-11T06:00:00Z',
    href: '/conversations',
    feature: 'chatAudio',
    es: {
      title: 'Escucha los audios en el chat',
      body: 'Las notas de voz de tus clientes y las que mandas desde el celular ahora se pueden escuchar en la conversación. En las del cliente, la transcripción sigue debajo.',
    },
    en: {
      title: 'Listen to voice notes in the chat',
      body: 'Voice notes from your customers and the ones you send from your phone can now be played in the conversation. For customer notes, the transcript stays below.',
    },
  },
  {
    id: 'known-contacts',
    date: '2026-12-10T23:59:00Z',
    href: '/conversations/business',
    es: {
      title: 'El bot no le contesta a tu familia ni a tus proveedores',
      body: 'Si alguien ya te escribía a este número antes de conectar Tourfy, la primera vez que vuelve a escribir revisamos esas conversaciones. Si es familia, un amigo o un proveedor, el bot no le contesta y la conversación pasa a Conversaciones de negocios. Si nos equivocamos, cámbialo desde la conversación.',
    },
    en: {
      title: "The bot doesn't reply to your family or suppliers",
      body: 'If someone already messaged this number before you connected Tourfy, we review those chats the first time they write again. If it is family, a friend or a supplier, the bot doesn\'t reply and the chat moves to Business conversations. If we got it wrong, change it from the conversation.',
    },
  },
  {
    id: 'partners-as-customers',
    date: '2026-12-08T18:00:00Z',
    href: '/settings/bot',
    adminOnly: true,
    feature: 'partnersAsCustomers',
    es: {
      title: 'Hoteles y agencias como clientes',
      body: 'Si vendes por medio de recepciones de hotel u otras agencias, activa "Hoteles y agencias que me mandan clientes" en Configuración → Bot. El bot les contesta y cada reserva que piden queda como lead.',
    },
    en: {
      title: 'Hotels and agencies as customers',
      body: 'If you sell through hotel front desks or other agencies, turn on "Hotels and agencies that send me customers" in Settings → Bot. The bot replies to them and every booking they ask for becomes a lead.',
    },
  },
  {
    id: 'client-country',
    date: '2026-12-06T00:00:00Z',
    href: '/metrics',
    adminOnly: true,
    es: {
      title: 'De dónde son tus clientes',
      body: 'Cada cliente muestra la bandera de su país según su número de WhatsApp, y en Métricas → Negocio ves de qué países te escriben y cuáles reservan más.',
    },
    en: {
      title: 'Where your customers are from',
      body: 'Each customer shows their country flag from their WhatsApp number, and Metrics → Business shows which countries write to you and which book the most.',
    },
  },
  {
    id: 'two-currencies',
    date: '2026-12-05T22:00:00Z',
    href: '/settings/bot#monedas',
    adminOnly: true,
    es: {
      title: 'Precios en colones y dólares',
      body: 'En Configuración → Bot elige tu moneda principal y una segunda. Cada precio del tour lleva los dos montos y el bot da el de tu moneda principal, o el otro si el cliente lo pide.',
    },
    en: {
      title: 'Prices in two currencies',
      body: 'In Settings → Bot pick your main currency and a second one. Every tour price holds both amounts and the bot quotes your main one, or the other if the customer asks.',
    },
  },
  {
    id: 'tour-prices-ux',
    date: '2026-12-05T18:00:00Z',
    href: '/tours',
    adminOnly: true,
    es: {
      title: 'Precios de tours más fáciles',
      body: 'Botón "Agregar precio", columnas con nombre y aviso cuando a un precio le falta el monto. Ahora 30.000 se lee como treinta mil.',
    },
    en: {
      title: 'Easier tour prices',
      body: 'An "Add price" button, labeled columns and a warning when a price has no amount. 30,000 now reads as thirty thousand.',
    },
  },
  {
    id: 'metrics-v2',
    date: '2026-12-05T00:00:00Z',
    href: '/metrics',
    adminOnly: true,
    feature: 'metricsV2',
    es: {
      title: 'Métricas más claras',
      body: 'Embudo de ventas, tours con cuántas consultas terminaron en reserva, quién vendió más en tu equipo y cuánto te cuesta WhatsApp este mes, todo de un vistazo.',
    },
    en: {
      title: 'Clearer metrics',
      body: 'Sales funnel, which tours turn inquiries into bookings, who on your team sold the most and what WhatsApp costs you this month, all at a glance.',
    },
  },
  {
    id: 'hours-by-day',
    date: '2026-12-04T23:00:00Z',
    href: '/settings',
    adminOnly: true,
    feature: 'hoursByDay',
    es: {
      title: 'Un horario para cada día',
      body: '¿Abren el sábado pero no el domingo? En Configuración ahora pones el horario de cada día de la semana. El bot y las métricas de fuera de horario lo usan.',
    },
    en: {
      title: 'Hours for each day',
      body: 'Open on Saturday but not Sunday? In Settings you can now set hours for each day of the week. The bot and the after-hours metrics use them.',
    },
  },
  {
    id: 'bot-greeting',
    date: '2026-12-04T22:00:00Z',
    href: '/settings/bot',
    adminOnly: true,
    feature: 'botGreeting',
    es: {
      title: 'Tu saludo, con tus palabras',
      body: 'En Configuración → Bot escribe cómo saluda el bot la primera vez que alguien te escribe. Y si un cliente vuelve después de un mes, el bot le da la bienvenida de vuelta.',
    },
    en: {
      title: 'Your greeting, in your words',
      body: 'In Settings → Bot, write how the bot greets someone the first time they message you. And when a customer comes back after a month, the bot welcomes them back.',
    },
  },
  {
    id: 'after-hours-only',
    date: '2026-12-04T21:00:00Z',
    href: '/settings',
    adminOnly: true,
    feature: 'afterHoursOnly',
    es: {
      title: 'El bot, solo fuera de horario',
      body: 'Si prefieres que tu equipo atienda en horario de oficina, activa "El bot contesta solo fuera de horario" en Configuración → Horario de atención. En horario los chats te esperan a ti; de noche y cuando cierras, el bot contesta.',
    },
    en: {
      title: 'The bot, only after hours',
      body: 'If you prefer your team to handle chats during office hours, turn on "The bot only replies after hours" in Settings → Business hours. During hours chats wait for you; at night and when you are closed, the bot replies.',
    },
  },
  {
    id: 'business-contacts',
    date: '2026-11-12T01:40:00Z',
    href: '/conversations',
    es: {
      title: 'Agencias y proveedores, aparte',
      body: 'Cuando te escribe una agencia, un proveedor o un socio, Tourfy lo detecta: el bot deja de responderle para siempre y su chat pasa a la pestaña Negocios, así "Por responder" queda solo con clientes. Si se equivoca, corrígelo desde el menú ⋮ del chat.',
    },
    en: {
      title: 'Agencies and suppliers, kept apart',
      body: 'When an agency, supplier or partner messages you, Tourfy detects it: the bot stops replying to them for good and their chat moves to the Business tab, so "To answer" only has customers. If it gets it wrong, fix it from the ⋮ menu in the chat.',
    },
  },
  {
    id: 'team-metrics',
    date: '2026-11-07T18:00:00Z',
    href: '/metrics',
    adminOnly: true,
    es: {
      title: 'Cómo le va a cada persona del equipo',
      body: 'En Métricas, la pestaña Equipo muestra cuántas conversaciones atendió cada persona, cuánto tarda en responder y quién tiene clientes esperando.',
    },
    en: {
      title: 'How each team member is doing',
      body: 'In Metrics, the Team tab shows how many conversations each person handled, how fast they reply and who has customers waiting.',
    },
  },
  {
    id: 'org-branding',
    date: '2026-10-30T16:00:00Z',
    href: '/settings',
    adminOnly: true,
    es: {
      title: 'Tu logo arriba del menú',
      body: 'Ahora el menú muestra el nombre de tu agencia. Sube tu logo en Configuración → Organización y todo tu equipo lo verá.',
    },
    en: {
      title: 'Your logo at the top of the menu',
      body: 'The menu now shows your agency name. Upload your logo in Settings → Organization and your whole team will see it.',
    },
  },
  {
    id: 'sticky-agent',
    date: '2026-10-28T02:30:00Z',
    href: '/conversations',
    es: {
      title: 'Si el cliente vuelve a escribir, sigue contigo',
      body: 'Si atendiste a un cliente en las últimas 24 horas y vuelve a escribir después de resolver la conversación, vuelve a ti y no al bot. Te llega un aviso urgente para que no se quede esperando.',
    },
    en: {
      title: 'If the customer writes again, it stays with you',
      body: 'If you helped a customer in the last 24 hours and they write again after you resolved the conversation, it comes back to you, not the bot. You get an urgent notice so they are not left waiting.',
    },
  },
  {
    id: 'sale-confetti',
    date: '2026-10-27T21:00:00Z',
    href: '/leads',
    es: {
      title: 'Cada venta se celebra 🎉',
      body: 'Cuando marcas una oportunidad como Reservado, Tourfy lo celebra con confeti. Marca cada venta con su monto: así ves cuánto vende tu equipo por WhatsApp.',
    },
    en: {
      title: 'Every sale gets celebrated 🎉',
      body: 'When you mark an opportunity as Booked, Tourfy celebrates with confetti. Mark every sale with its amount so you can see how much your team sells on WhatsApp.',
    },
  },
  {
    id: 'inbox-v2',
    date: '2026-10-27T04:00:00Z',
    href: '/conversations',
    es: {
      title: 'Nueva bandeja: ves quién espera respuesta',
      body: 'La pestaña "Por responder" junta a los clientes que esperan al equipo, con cuánto llevan esperando. Cada chat muestra el tour, la etapa y un resumen de qué está pasando.',
    },
    en: {
      title: 'New inbox: see who is waiting for an answer',
      body: 'The "To answer" tab gathers the clients waiting for your team and how long they have waited. Each chat shows the tour, the stage and a summary of what is going on.',
    },
  },
  {
    id: 'lead-panel',
    date: '2026-10-27T04:00:00Z',
    href: '/conversations',
    es: {
      title: 'La ficha del cliente, siempre a la vista',
      body: 'Al lado del chat ves la ficha del cliente: etapa, monto, fecha, grupo, precio cotizado con el total y el próximo paso. Todo se edita con un clic.',
    },
    en: {
      title: 'The customer card, always in view',
      body: 'Next to the chat you see the customer card: stage, amount, date, group, quoted price with the total and the next step. Click anything to edit it.',
    },
  },
  {
    id: 'dark-mode',
    date: '2026-10-27T04:00:00Z',
    href: '/conversations',
    es: {
      title: 'Modo oscuro',
      body: 'Con el botón de la luna, arriba a la derecha, cambias Tourfy a oscuro. Se recuerda en este navegador.',
    },
    en: {
      title: 'Dark mode',
      body: 'Use the moon button at the top right to switch Tourfy to dark. Your choice is remembered in this browser.',
    },
  },
  {
    id: 'pickups',
    date: '2026-10-22T16:00:00Z',
    href: '/tours',
    adminOnly: true,
    es: {
      title: 'Horas de recogida en el bot',
      body: 'En Tours › Recogidas cargas a qué hora pasas por cada zona u hotel en cada tour, o importas tu tabla. El bot le dice al cliente a qué hora lo recogen y en qué hoteles recogen.',
    },
    en: {
      title: 'Pickup times in the bot',
      body: 'In Tours › Pickups you set what time you pick up at each zone or hotel for each tour, or import your table. The bot tells the client their pickup time and which hotels you pick up from.',
    },
  },
  {
    id: 'lead-sale-amount',
    date: '2026-10-19T22:30:00Z',
    href: '/leads',
    es: {
      title: 'Ve cuánto vendiste con Tourfy',
      body: 'Al marcar una oportunidad como Reservado te preguntamos el monto, ya llenado con lo que se cotizó en el chat. Así la tarjeta de Ingresos muestra lo que vendiste este mes.',
    },
    en: {
      title: 'See how much you sold with Tourfy',
      body: 'When you mark an opportunity as Booked we ask for the amount, prefilled with what was quoted in the chat. That way the Revenue card shows what you sold this month.',
    },
  },
  {
    id: 'chat-day-dividers',
    date: '2026-10-19T15:00:00Z',
    href: '/conversations',
    es: {
      title: 'Ves en qué día llegó cada mensaje',
      body: 'En las conversaciones largas, el chat separa los mensajes por día: "Hoy", "Ayer" o la fecha, como en WhatsApp.',
    },
    en: {
      title: 'See which day each message arrived',
      body: 'In long conversations, the chat splits messages by day: "Today", "Yesterday" or the date, like WhatsApp.',
    },
  },
  {
    id: 'team-general-alerts',
    date: '2026-10-15T02:10:00Z',
    href: '/settings/notifications',
    adminOnly: true,
    es: {
      title: 'Elegí quién recibe los avisos generales',
      body: 'En Configuración → Avisos del equipo decidís quién recibe el aviso y el correo cuando el bot pide que alguien atienda a un cliente. Quien lo tenga apagado igual recibe lo suyo: las conversaciones que le asignan y los mensajes de sus clientes.',
    },
    en: {
      title: 'Choose who gets general alerts',
      body: 'In Settings → Team notifications you decide who gets the alert and email when the bot asks for someone to help a customer. People with it off still get their own: conversations assigned to them and messages from their customers.',
    },
  },
  {
    id: 'chat-attachments',
    date: '2026-10-14T22:50:00Z',
    href: '/conversations',
    es: {
      title: 'Mandá fotos y PDFs desde el chat',
      body: 'Con el clip 📎 (o arrastrando o pegando) podés mandarle al cliente varias fotos o PDFs a la vez: itinerarios, fotos del tour, comprobantes.',
    },
    en: {
      title: 'Send photos and PDFs from the chat',
      body: 'With the 📎 clip (or by dragging or pasting) you can send the customer several photos or PDFs at once: itineraries, tour photos, receipts.',
    },
  },
  {
    id: 'reactions-emoji',
    date: '2026-10-14T22:30:00Z',
    href: '/conversations',
    es: {
      title: 'Ves con qué emoji reaccionó el cliente',
      body: 'Cuando un cliente reacciona a un mensaje en WhatsApp, en el chat ves el emoji (👍, ❤️, 😮…) en vez de "(reaction)".',
    },
    en: {
      title: 'See which emoji the customer reacted with',
      body: 'When a customer reacts to a message on WhatsApp, the chat shows the emoji (👍, ❤️, 😮…) instead of "(reaction)".',
    },
  },
  {
    id: 'chat-input-grows',
    date: '2026-10-14T22:15:00Z',
    href: '/conversations',
    es: {
      title: 'Más espacio para escribir',
      body: 'El cuadro de respuesta del chat ahora crece mientras escribís, para que puedas ver y revisar mensajes largos antes de enviarlos.',
    },
    en: {
      title: 'More room to write',
      body: 'The chat reply box now grows as you type, so you can see and review long messages before sending them.',
    },
  },
  {
    id: 'whatsapp-coexistence',
    date: '2026-10-09T22:00:00Z',
    href: '/settings/whatsapp',
    adminOnly: true,
    es: {
      title: 'Seguí usando WhatsApp en tu celular',
      body: 'Podés conectar el número que ya usás en la app WhatsApp Business sin dejarla. Lo que respondés desde el celular aparece en Tourfy y el bot se pausa en esa conversación.',
    },
    en: {
      title: 'Keep using WhatsApp on your phone',
      body: 'Connect the number you already use in the WhatsApp Business app without leaving it. What you reply from your phone shows up in Tourfy and the bot pauses in that conversation.',
    },
  },
  {
    id: 'mobile',
    date: '2026-10-09T18:00:00Z',
    href: '/conversations',
    es: {
      title: 'Tourfy en el celular',
      body: 'El panel ahora se adapta al teléfono: menú abajo, la lista de conversaciones a pantalla completa y el chat como en WhatsApp, con botón para volver.',
    },
    en: {
      title: 'Tourfy on your phone',
      body: 'The dashboard now fits your phone: menu at the bottom, the conversation list full screen and the chat like WhatsApp, with a back button.',
    },
  },
  {
    id: 'assign-agent',
    date: '2026-10-09T15:00:00Z',
    href: '/conversations',
    es: {
      title: 'Asignar conversaciones a tu equipo',
      body: 'En cada chat, "Asignar a…" pasa la conversación a otra persona del equipo. A quien se la asignan le llega un aviso en la app y un correo.',
    },
    en: {
      title: 'Assign conversations to your team',
      body: 'In each chat, "Assign to…" hands the conversation to someone else on the team. They get an in-app notification and an email.',
    },
  },
  {
    id: 'tours-review-first',
    date: '2026-10-08T22:50:00Z',
    href: '/tours',
    adminOnly: true,
    es: {
      title: 'Tours por revisar, arriba',
      body: 'Los tours sin precio, sin detalles o leídos con poca certeza aparecen primero con un aviso, hasta que los completes. Un tour sin precio el bot no lo puede cotizar.',
    },
    en: {
      title: 'Tours to review, on top',
      body: "Tours without a price, without details or read with low confidence show up first with a notice until you complete them. The bot can't quote a tour without a price.",
    },
  },
  {
    id: 'tours-reimport',
    date: '2026-10-08T22:40:00Z',
    href: '/tours',
    adminOnly: true,
    es: {
      title: 'Volver a importar tours',
      body: 'Si agregas un tour a tu web o cambias un precio, toca "Volver a importar" en Tours: traemos solo lo nuevo, sin duplicar, y nunca borramos nada.',
    },
    en: {
      title: 'Import tours again',
      body: 'If you add a tour to your website or change a price, tap "Import again" in Tours: we bring only what is new, without duplicates, and never delete anything.',
    },
  },
  {
    id: 'settings-tabs',
    date: '2026-10-07T23:00:00Z',
    href: '/settings',
    adminOnly: true,
    es: {
      title: 'Configuración ordenada en pestañas',
      body: 'General, WhatsApp, Correos y Facturación, cada una en su pestaña. En Facturación descargas tus facturas y cambias la tarjeta.',
    },
    en: {
      title: 'Settings organized in tabs',
      body: 'General, WhatsApp, Emails and Billing, each in its own tab. In Billing you download invoices and change your card.',
    },
  },
  {
    id: 'email-alerts',
    date: '2026-10-07T18:00:00Z',
    href: '/settings/emails',
    es: {
      title: 'Avisos por correo',
      body: 'Te escribimos si un cliente espera más de 5 minutos sin que nadie lo tome, si el bot no pudo responder, y cada mañana a las 8:00 un resumen del día anterior.',
    },
    en: {
      title: 'Email alerts',
      body: "We email you if a customer waits more than 5 minutes without anyone taking over, if the bot couldn't reply, and every morning at 8:00 with a summary of the day before.",
    },
  },
]

export function latestDate(entries: ChangelogEntry[]): string | null {
  return entries.reduce<string | null>((max, e) => (!max || e.date > max ? e.date : max), null)
}

const NEW_FOR_DAYS = 14

// Etiqueta "Nuevo" sobre la funcion misma durante sus primeras 2 semanas.
export function isNewFeature(id: string): boolean {
  const entry = CHANGELOG.find((e) => e.id === id)
  return !!entry && Date.now() - new Date(entry.date).getTime() < NEW_FOR_DAYS * 24 * 60 * 60 * 1000
}
