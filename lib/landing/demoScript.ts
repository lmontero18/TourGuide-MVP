// Guion de la demo animada del hero (components/landing/HeroDemo.tsx).
//
// Es una lista de pasos con su momento (ms). La pantalla de cualquier instante
// sale de aplicar los pasos en orden desde cero (demoStateAt): por eso se puede
// pausar, repetir y saltar a una parte sin guardar nada mas.
//
// Los datos son inventados. Los clientes y el bot hablan en el idioma del
// cliente, igual en las dos versiones del sitio.

export const DEMO_CHAPTERS = ["bot", "inbox", "booked", "metrics"] as const;
export type DemoChapter = (typeof DEMO_CHAPTERS)[number];

export type DemoStage = "new" | "contacted" | "qualified" | "converted";
export type DemoField = "tour" | "date" | "group" | "pickup" | "quoted";

/** Lo que cambia con el idioma del sitio: datos de la ficha y horas. */
export interface DemoTexts {
  /** Hora de noche segun el minuto: "11:47 p. m." */
  night: string[];
  morning: string[];
  tours: { volcano: string; bridges: string; waterfall: string; nightWalk: string };
  saturday: string;
  tomorrow: string;
  adults4: string;
  adults2: string;
}

export interface DemoMessage {
  id: string;
  from: "client" | "bot" | "agent";
  text: string;
  time: string;
  /** Llego a la mañana siguiente: va debajo del separador "Hoy" */
  morning: boolean;
}

export interface DemoChat {
  id: string;
  name: string;
  phone: string;
  channel: "whatsapp" | "web";
  messages: DemoMessage[];
  /** Fila sin mensajes cargados (chats de antes) */
  preview?: string;
  old?: boolean;
  unread: number;
  stage: DemoStage;
  amount?: number;
  hot?: boolean;
  botActive: boolean;
  mine?: boolean;
  /** El bot esta escribiendo */
  typing?: boolean;
  fields: Partial<Record<DemoField, string>>;
}

export interface DemoState {
  chapter: DemoChapter;
  view: "inbox" | "metrics";
  /** En el celular la bandeja y el chat no entran juntos */
  pane: "list" | "chat";
  tab: "toAnswer" | "all";
  open: string;
  morning: boolean;
  /** Mas reciente primero, como la bandeja real */
  chats: DemoChat[];
  draft: string;
  booking: null | "ask" | "amount";
  /** Elemento (data-demo) al que va el cursor, y cuantos clics lleva */
  cursor: { target: string | null; clicks: number };
}

export interface DemoStep {
  at: number;
  run: (s: DemoState) => void;
}

const PEOPLE = {
  sofia: { name: "Sofía Ramírez", phone: "+15125550148", channel: "whatsapp" },
  lucas: { name: "Lucas Martin", phone: "+33639980142", channel: "whatsapp" },
  anna: { name: "Anna Weber", phone: "+4915550100142", channel: "web" },
  diego: { name: "Diego Torres", phone: "+34600000142", channel: "whatsapp" },
  emma: { name: "Emma Byrne", phone: "+353209130142", channel: "whatsapp" },
  tom: { name: "Tom Becker", phone: "+14155550142", channel: "web" },
} as const;
type PersonId = keyof typeof PEOPLE;

const chat = (s: DemoState, id: string) => s.chats.find((c) => c.id === id)!;

function initialState(t: DemoTexts): DemoState {
  const past = (id: string, name: string, phone: string, preview: string, stage: DemoStage, amount?: number): DemoChat => ({
    id, name, phone, channel: "whatsapp", messages: [], preview, old: true, unread: 0, stage, amount, botActive: stage !== "converted", mine: stage === "converted", fields: {},
  });
  const s: DemoState = {
    chapter: "bot",
    view: "inbox",
    pane: "list",
    tab: "all",
    open: "sofia",
    morning: false,
    chats: [
      past("maria", "María González", "+50688880142", "¡Listo, muchas gracias!", "converted", 148),
      past("peter", "Peter Lind", "+46700000142", "Thanks, I'll check with my wife", "contacted"),
    ],
    draft: "",
    booking: null,
    cursor: { target: null, clicks: 0 },
  };
  arrive("sofia", "Hi! How much is the Arenal volcano tour for 4 people this Saturday?", 0)(s, t);
  return s;
}

type Mutation = (s: DemoState, t: DemoTexts) => void;

const timeAt = (s: DemoState, t: DemoTexts, minute: number) => (s.morning ? t.morning : t.night)[minute];

function say(id: PersonId, from: DemoMessage["from"], text: string, minute: number): Mutation {
  return (s, t) => {
    const c = chat(s, id);
    c.messages.push({ id: `${id}-${c.messages.length}`, from, text, time: timeAt(s, t, minute), morning: s.morning });
    c.typing = false;
    // Lo que contesta el bot no queda como nuevo, igual que en la bandeja
    // (ni lo que llega al chat que el equipo tiene abierto).
    c.unread = from === "client" && !(c.mine && s.open === id) ? c.unread + 1 : 0;
    if (from === "client") s.chats = [c, ...s.chats.filter((x) => x !== c)];
  };
}

// Consulta nueva: entra arriba de la bandeja.
function arrive(id: PersonId, text: string, minute: number): Mutation {
  return (s, t) => {
    s.chats.unshift({ id, ...PEOPLE[id], messages: [], unread: 0, stage: "new", botActive: true, fields: {} });
    say(id, "client", text, minute)(s, t);
  };
}

const typing = (id: PersonId): Mutation => (s) => {
  chat(s, id).typing = true;
};
const point = (target: string | null): Mutation => (s) => {
  s.cursor.target = target;
};
// El clic y lo que provoca pasan juntos
const click = (then: Mutation): Mutation => (s, t) => {
  s.cursor.clicks += 1;
  then(s, t);
};
const all = (...ms: Mutation[]): Mutation => (s, t) => ms.forEach((m) => m(s, t));
const open = (id: PersonId): Mutation => (s) => {
  s.open = id;
  s.pane = "chat";
};
const learn = (id: PersonId, stage: DemoStage, fields: (t: DemoTexts) => DemoChat["fields"]): Mutation => (s, t) => {
  const c = chat(s, id);
  c.stage = stage;
  Object.assign(c.fields, fields(t));
};

const TYPE_MS = 90;
const CHARS_PER_TICK = 3;

export function buildDemoSteps(t: DemoTexts): DemoStep[] {
  const steps: DemoStep[] = [];
  const at = (ms: number, m: Mutation) => steps.push({ at: ms, run: (s) => m(s, t) });
  // Escribe letra por letra en la caja del chat. Devuelve cuando termina.
  const write = (from: number, text: string) => {
    const ticks = Math.ceil(text.length / CHARS_PER_TICK);
    for (let i = 1; i <= ticks; i++) at(from + i * TYPE_MS, (s) => { s.draft = text.slice(0, i * CHARS_PER_TICK); });
    return from + ticks * TYPE_MS;
  };

  // ── 1. Bot: cuatro consultas casi al mismo tiempo, cada una en su idioma ──
  at(0, () => {});
  at(900, all(arrive("lucas", "Bonjour ! C'est combien les ponts suspendus pour 2, demain ?", 0), typing("sofia")));
  at(1500, arrive("anna", "Hallo! Was kostet die Tour zum Wasserfall?", 0));
  at(2100, all(arrive("diego", "Hola, ¿recogen en el Hotel Arenal Kioro?", 0), typing("lucas")));
  at(2700, typing("anna"));
  at(3000, all(
    say("sofia", "bot", "Hi! The Arenal Volcano Hike is $65 per adult with hotel pickup, so $260 for 4. Which hotel are you staying at?", 0),
    learn("sofia", "contacted", (x) => ({ tour: x.tours.volcano, date: x.saturday, group: x.adults4, quoted: "$260" })),
  ));
  at(3300, typing("diego"));
  at(4000, all(
    say("lucas", "bot", "Bonjour ! Les ponts suspendus sont à 74 $ par adulte, soit 148 $ pour 2. Dans quel hôtel êtes-vous ?", 0),
    learn("lucas", "contacted", (x) => ({ tour: x.tours.bridges, date: x.tomorrow, group: x.adults2, quoted: "$148" })),
  ));
  at(4600, all(
    say("anna", "bot", "Hallo! Der Wasserfall La Fortuna kostet 63 $ pro Person. Für welchen Tag und wie viele Personen?", 0),
    learn("anna", "contacted", (x) => ({ tour: x.tours.waterfall })),
  ));
  at(5200, all(
    say("diego", "bot", "¡Hola! Sí, pasamos por el Hotel Arenal Kioro. ¿Qué tour le interesa y para cuántas personas?", 0),
    learn("diego", "new", () => ({ pickup: "Hotel Arenal Kioro" })),
  ));
  at(5900, point("row-lucas"));
  at(6800, click(open("lucas")));
  at(9000, say("sofia", "client", "Lomas del Volcán. We want to book! How do we pay?", 2));
  at(9500, point("row-sofia"));
  at(10400, all(click(open("sofia")), typing("sofia")));
  at(12000, all(
    say("sofia", "bot", "Great choice! I'm passing you to our team. First thing in the morning they'll send you the payment link.", 2),
    learn("sofia", "qualified", () => ({ pickup: "Lomas del Volcán" })),
    (s) => {
      const c = chat(s, "sofia");
      c.botActive = false;
      c.hot = true;
      c.unread = 1;
    },
  ));

  // ── 2. Bandeja: a la mañana, el equipo ve solo lo que le toca ──
  at(15000, (s) => {
    s.chapter = "inbox";
    s.morning = true;
    s.pane = "list";
    s.cursor.target = "tab-toAnswer";
  });
  at(16200, click((s) => { s.tab = "toAnswer"; }));
  at(16900, point("row-sofia"));
  at(17800, click((s) => {
    s.open = "sofia";
    s.pane = "chat";
    chat(s, "sofia").unread = 0;
  }));
  at(18500, point("take"));
  at(19400, click((s) => { chat(s, "sofia").mine = true; }));
  at(20000, point("composer"));
  const hello = "Good morning Sofía! I'm Daniela. I just sent you the payment link for the 4 spots.";
  let end = write(20700, hello);
  at(end + 200, point("send"));
  at(end + 1000, click(all(say("sofia", "agent", hello, 0), (s) => { s.draft = ""; })));
  at(end + 2200, all(point("tab-all"), (s) => { s.pane = "list"; }));
  at(end + 3100, click((s) => { s.tab = "all"; }));

  // ── 3. Reservado: la venta se marca en el chat; el bot sigue con los demas ──
  const b = end + 4300;
  at(b, all(
    (s) => { s.chapter = "booked"; },
    arrive("emma", "Hi! Is the night walk ok for a 6 year old?", 1),
  ));
  at(b + 500, all(arrive("tom", "Do you have space for 3 tomorrow morning?", 1), typing("emma")));
  at(b + 1200, all(say("sofia", "client", "Done, just paid! See you on Saturday 🌋", 2), (s) => { s.booking = "ask"; }));
  at(b + 1700, typing("tom"));
  at(b + 2100, all(
    say("emma", "bot", "Hi! Yes, the night walk is great for kids. It starts at 5:45 p.m. For how many people?", 1),
    learn("emma", "contacted", (x) => ({ tour: x.tours.nightWalk })),
  ));
  at(b + 2600, (s) => { s.pane = "chat"; });
  at(b + 3100, say("tom", "bot", "Hi Tom! Which tour are you interested in: the volcano, the hanging bridges or the waterfall?", 1));
  at(b + 3300, point("book"));
  at(b + 4400, click((s) => { s.booking = "amount"; }));
  at(b + 5300, point("save"));
  at(b + 6200, click((s) => {
    const c = chat(s, "sofia");
    s.booking = null;
    c.stage = "converted";
    c.amount = 260;
    c.hot = false;
  }));
  at(b + 6900, point("composer"));
  const thanks = "Confirmed! We'll pick you up on Saturday at 7:30 a.m.";
  end = write(b + 7500, thanks);
  at(end + 150, point("send"));
  at(end + 900, click(all(say("sofia", "agent", thanks, 2), (s) => { s.draft = ""; })));
  at(end + 2200, point("nav-metrics"));

  // ── 4. Metricas: la venta ya esta sumada ──
  const m = end + 3200;
  at(m, click((s) => {
    s.chapter = "metrics";
    s.view = "metrics";
  }));
  at(m + 900, point(null));
  // Ultimo paso: deja ver los numeros antes de volver a empezar
  at(m + 7500, () => {});
  return steps;
}

/** La pantalla despues de aplicar los pasos 0..index. */
export function demoStateAt(steps: DemoStep[], index: number, t: DemoTexts): DemoState {
  const s = initialState(t);
  for (let i = 0; i <= index && i < steps.length; i++) steps[i].run(s);
  return s;
}

/** Primer paso de cada parte, y el ultimo (para quien no quiere movimiento). */
export function demoChapterRange(steps: DemoStep[], chapter: DemoChapter, t: DemoTexts): { first: number; last: number } {
  const s = initialState(t);
  let first = -1;
  let last = 0;
  steps.forEach((step, i) => {
    step.run(s);
    if (s.chapter !== chapter) return;
    if (first < 0) first = i;
    last = i;
  });
  return { first: Math.max(0, first), last };
}
