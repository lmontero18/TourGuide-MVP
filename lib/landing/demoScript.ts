// Guion de la demo animada del hero (components/landing/HeroDemo.tsx).
//
// Es una lista de pasos con su momento (ms). La pantalla de cualquier instante
// sale de aplicar los pasos en orden desde cero (demoStateAt): por eso se puede
// pausar, repetir y saltar a una parte sin guardar nada mas.
//
// Los datos son inventados. Todo va en el idioma del sitio, tambien los chats
// (pedido de Luis, 1/1/2027: mezclar idiomas confundia). Textos en content.ts.

export const DEMO_CHAPTERS = ["bot", "inbox", "booked", "metrics"] as const;
export type DemoChapter = (typeof DEMO_CHAPTERS)[number];

export type DemoStage = "new" | "contacted" | "qualified" | "converted";
export type DemoField = "tour" | "date" | "group" | "pickup" | "language" | "quoted" | "name" | "country" | "summary" | "next";

export type DemoPerson = "sofia" | "lucas" | "ana" | "diego" | "emma" | "tomas";

/** Lo que cambia con el idioma del sitio: clientes, mensajes, ficha y horas. */
export interface DemoTexts {
  people: Record<DemoPerson, { name: string; phone: string }>;
  /** Chats de antes: [nombre, telefono, ultimo mensaje] */
  past: [[string, string, string], [string, string, string]];
  /** Lo que la IA anota en la ficha de los chats que se abren */
  notes: Record<"sofia" | "lucas", { country: string; quote: string; summary: string; next: string }> & { sofiaReady: { summary: string; next: string } };
  language: string;
  say: Record<"sofiaAsks" | "sofiaQuote" | "sofiaBooks" | "sofiaHandoff" | "sofiaPaid" | "agentHello" | "agentThanks" | "lucasAsks" | "lucasQuote" | "anaAsks" | "anaQuote" | "diegoAsks" | "diegoReply" | "emmaAsks" | "emmaReply" | "tomasAsks" | "tomasReply", string>;
  /** Hora de noche segun el minuto, con el formato del panel: "23:47" */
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
  /** Chat ya cerrado por el equipo */
  resolved?: boolean;
  /** Precio por persona y cuantas personas: la ficha muestra el total */
  perPerson?: [number, number];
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
  /** Metricas: bajo hasta el final de la pantalla */
  scrolled: boolean;
  /** Elemento (data-demo) al que va el cursor, y cuantos clics lleva */
  cursor: { target: string | null; clicks: number };
}

export interface DemoStep {
  at: number;
  run: (s: DemoState) => void;
}

// Los que escriben desde el chat de la pagina web; el resto, por WhatsApp
const FROM_WEB: DemoPerson[] = ["ana", "tomas"];

const chat = (s: DemoState, id: string) => s.chats.find((c) => c.id === id)!;

function initialState(t: DemoTexts): DemoState {
  const past = (id: string, [name, phone, preview]: [string, string, string], stage: DemoStage, tour: string, amount?: number): DemoChat => ({
    id, name, phone, channel: "whatsapp", messages: [], preview, old: true, unread: 0, stage, amount, botActive: true, resolved: stage === "converted", fields: { tour },
  });
  const s: DemoState = {
    chapter: "bot",
    view: "inbox",
    pane: "list",
    tab: "all",
    open: "sofia",
    morning: false,
    chats: [
      past("past0", t.past[0], "converted", t.tours.bridges, 148),
      past("past1", t.past[1], "contacted", t.tours.waterfall),
    ],
    draft: "",
    booking: null,
    scrolled: false,
    cursor: { target: null, clicks: 0 },
  };
  arrive("sofia", t.say.sofiaAsks, 0)(s, t);
  return s;
}

type Mutation = (s: DemoState, t: DemoTexts) => void;

const timeAt = (s: DemoState, t: DemoTexts, minute: number) => (s.morning ? t.morning : t.night)[minute];

function say(id: DemoPerson, from: DemoMessage["from"], text: string, minute: number): Mutation {
  return (s, t) => {
    const c = chat(s, id);
    c.messages.push({ id: `${id}-${c.messages.length}`, from, text, time: timeAt(s, t, minute), morning: s.morning });
    // Lo que contesta el bot no queda como nuevo, igual que en la bandeja
    // (ni lo que llega al chat que el equipo tiene abierto).
    c.unread = from === "client" && !(c.mine && s.open === id) ? c.unread + 1 : 0;
    if (from === "client") s.chats = [c, ...s.chats.filter((x) => x !== c)];
  };
}

// Consulta nueva: entra arriba de la bandeja.
function arrive(id: DemoPerson, text: string, minute: number): Mutation {
  return (s, t) => {
    s.chats.unshift({ id, ...t.people[id], channel: FROM_WEB.includes(id) ? "web" : "whatsapp", messages: [], unread: 0, stage: "new", botActive: true, fields: {} });
    say(id, "client", text, minute)(s, t);
  };
}

const point = (target: string | null): Mutation => (s) => {
  s.cursor.target = target;
};
// El clic y lo que provoca pasan juntos
const click = (then: Mutation): Mutation => (s, t) => {
  s.cursor.clicks += 1;
  then(s, t);
};
const all = (...ms: Mutation[]): Mutation => (s, t) => ms.forEach((m) => m(s, t));
const open = (id: DemoPerson): Mutation => (s) => {
  s.open = id;
  s.pane = "chat";
};
const learn = (id: DemoPerson, stage: DemoStage, fields: (t: DemoTexts) => DemoChat["fields"]): Mutation => (s, t) => {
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

  // ── 1. Bot: cuatro consultas casi al mismo tiempo ──
  at(0, () => {});
  at(900, arrive("lucas", t.say.lucasAsks, 0));
  at(1500, arrive("ana", t.say.anaAsks, 0));
  at(2100, arrive("diego", t.say.diegoAsks, 0));
  at(3000, all(
    say("sofia", "bot", t.say.sofiaQuote, 0),
    learn("sofia", "contacted", (x) => ({ tour: x.tours.volcano, date: x.saturday, group: x.adults4, quoted: x.notes.sofia.quote, country: x.notes.sofia.country, language: x.language, summary: x.notes.sofia.summary, next: x.notes.sofia.next })),
    (s) => { chat(s, "sofia").perPerson = [65, 4]; },
  ));
  at(4000, all(
    say("lucas", "bot", t.say.lucasQuote, 0),
    learn("lucas", "contacted", (x) => ({ tour: x.tours.bridges, date: x.tomorrow, group: x.adults2, quoted: x.notes.lucas.quote, country: x.notes.lucas.country, language: x.language, summary: x.notes.lucas.summary, next: x.notes.lucas.next })),
    (s) => { chat(s, "lucas").perPerson = [74, 2]; },
  ));
  at(4600, all(
    say("ana", "bot", t.say.anaQuote, 0),
    learn("ana", "contacted", (x) => ({ tour: x.tours.waterfall })),
  ));
  at(5200, all(
    say("diego", "bot", t.say.diegoReply, 0),
    learn("diego", "new", () => ({ pickup: "Hotel Arenal Kioro" })),
  ));
  at(5900, point("row-lucas"));
  at(6800, click(open("lucas")));
  at(9000, say("sofia", "client", t.say.sofiaBooks, 2));
  at(9500, point("row-sofia"));
  at(10400, click(open("sofia")));
  at(12000, all(
    say("sofia", "bot", t.say.sofiaHandoff, 2),
    learn("sofia", "qualified", (x) => ({ pickup: "Lomas del Volcán", name: x.people.sofia.name, ...x.notes.sofiaReady })),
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
  const hello = t.say.agentHello;
  let end = write(20700, hello);
  at(end + 200, point("send"));
  at(end + 1000, click(all(say("sofia", "agent", hello, 0), (s) => { s.draft = ""; })));
  at(end + 2200, all(point("tab-all"), (s) => { s.pane = "list"; }));
  at(end + 3100, click((s) => { s.tab = "all"; }));

  // ── 3. Reservado: la venta se marca en el chat; el bot sigue con los demas ──
  const b = end + 4300;
  at(b, all(
    (s) => { s.chapter = "booked"; },
    arrive("emma", t.say.emmaAsks, 1),
  ));
  at(b + 500, arrive("tomas", t.say.tomasAsks, 1));
  at(b + 1200, all(say("sofia", "client", t.say.sofiaPaid, 2), (s) => { s.booking = "ask"; }));
  at(b + 2100, all(
    say("emma", "bot", t.say.emmaReply, 1),
    learn("emma", "contacted", (x) => ({ tour: x.tours.nightWalk })),
  ));
  at(b + 2600, (s) => { s.pane = "chat"; });
  at(b + 3100, say("tomas", "bot", t.say.tomasReply, 1));
  at(b + 3300, point("book"));
  // Queda Reservado con el primer toque; el monto se pide despues
  at(b + 4400, click((s) => {
    s.booking = "amount";
    chat(s, "sofia").stage = "converted";
    chat(s, "sofia").hot = false;
  }));
  at(b + 5300, point("save"));
  at(b + 6200, click((s) => {
    const c = chat(s, "sofia");
    s.booking = null;
    c.amount = 260;
  }));
  at(b + 6900, point("composer"));
  const thanks = t.say.agentThanks;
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
  at(m + 3600, (s) => { s.scrolled = true; });
  // Ultimo paso: deja ver los numeros antes de volver a empezar
  at(m + 9500, () => {});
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
