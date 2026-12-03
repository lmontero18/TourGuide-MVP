# Prompt para Claude Code

Copiá todo lo que está debajo de la línea y pegalo en Claude Code, abierto en la raíz del repo de Next.js, con esta carpeta `tourfy-landing-handoff/` ya copiada dentro del repo (por ejemplo en `docs/design/tourfy-landing-handoff/`).

---

Necesito que implementes la nueva landing de Tourfy en este proyecto de Next.js, fiel al diseño que está en `docs/design/tourfy-landing-handoff/` (ajustá la ruta si la copié en otro lado).

## Qué hay en el paquete

- `design/landing-oscuro.html` y `design/landing-claro.html`: **la referencia exacta** del diseño, en tema oscuro y claro. Es HTML estático con estilos inline y un bloque `<style>` con las clases `lp-*` (layout, animaciones y responsive). Abrilos en el navegador para verlos; son la fuente de verdad para textos, orden, espaciados y comportamiento.
- `design/ds/tourfy/tokens.css`: tokens del design system (colores por tema con `[data-theme="dark"|"light"]`, tipografía, espaciado, radios, sombras).
- `design/ds/tourfy/tokens.json`: los mismos tokens en JSON.
- `design/ds/tourfy/components/bundle.css`: componentes del design system con prefijo `tf-` (botones, chips, inputs, nav, chat, panel, kanban, etc.).
- `design/assets/`: imágenes finales (versión noche para tema oscuro, versión día para tema claro) y el logo de Ecoterra como máscara PNG.
- `screenshots/`: capturas de página completa en desktop (1440 px) y celular (390 px) de los dos temas. Las capturas usan una fuente de respaldo; la fuente real es Geist.
- `README.md`: notas de diseño, secciones y pendientes.
- `design-system/`: **el design system completo de Tourfy**, que es la fuente de verdad para la landing y para toda la app:
  - `design-system/README.md`: principios, uso del color, tipografía, espaciado, radios, estados, iconografía (Lucide), cómo escribir y marca. **Leelo completo antes que nada.**
  - `design-system/components/<Componente>/README.md`: guía de uso de cada uno de los 17 componentes (Button, Input, Tabs, StageChip, TempChip, Badge, ChatBubble, LeadCard, KanbanColumn, TableRow, KpiCard, FunnelBar, Alert, SidePanel, Modal, Sidebar, EmptyState).
  - `design-system/components/<Componente>/preview.html`: markup de ejemplo con todos los estados. Son fragmentos (no abren solos); los íconos vienen como `<i data-lucide="nombre">`, que en React se reemplaza por `lucide-react`.
  - `design-system/tokens.css`, `tokens.json` y `components/bundle.css`: idénticos a los de `design/ds/tourfy/`.

## Antes de escribir código

1. Revisá cómo está armado este repo: versión de Next.js (App Router o Pages), dónde vive hoy la landing y dónde la app, cómo se manejan estilos (Tailwind, CSS Modules, styled, etc.), si ya hay tokens/tema, cómo se cargan fuentes y si hay un sistema de componentes (shadcn u otro).
2. Leé `design-system/README.md` y las guías de los componentes que vas a usar, después `README.md` del paquete y los dos HTML completos.
3. Proponeme un plan corto (estructura de carpetas, componentes por sección, cómo vas a integrar los tokens y el tema claro/oscuro) y esperá mi OK antes de implementar.

## Cómo implementarlo

- **Reemplazá la landing actual** por esta. No toques las rutas de la app (dashboard, login, etc.) salvo que haga falta para el link "Entrar".
- **Componentes del design system como base compartida:** creá los componentes del design system (Button, Input, Badge, StageChip, TempChip, ChatBubble, etc.) en una carpeta común (p. ej. `components/ui/tourfy/`), siguiendo sus guías y estados, para que los use la landing (por ejemplo en el mockup del hero) **y** después la app. No dupliques un componente que ya exista en el repo: si hay uno equivalente, adaptalo al design system.
- **Reglas del design system que no se negocian:** el color nunca decora (solo etapas, temperatura, semánticos y avisos, siempre con palabra o ícono); capas por luminosidad (`bg` < `surface-1` < … < `surface-4`) con bordes de 1 px, sombra solo para lo que flota; Geist para todo y Geist Mono para teléfonos y atajos; montos como *$4.280*; íconos Lucide de línea 1.5 px; sin emojis en la interfaz; ningún vacío sin explicación.
- **Tono de los textos:** el design system pide tuteo para la **interfaz de la app**. La **landing usa "usted"** a propósito (le habla al dueño de la agencia): no la conviertas a tuteo. Lo que construyas dentro de la app, en tuteo.
- **Design system primero:** importá `tokens.css` de forma global (o mapeá los tokens a la config de estilos que use el repo, p. ej. `theme.extend` de Tailwind con variables CSS). No hardcodees colores: usá siempre las variables (`--bg`, `--surface-1…4`, `--text`, `--text-2`, `--text-3`, `--accent`, `--border`, `--stage-*`, `--temp-*`, etc.). Las clases `tf-*` de `bundle.css` se pueden importar tal cual o pasar a componentes, pero el resultado visual tiene que ser idéntico.
- **Tema:** el diseño cambia con `data-theme="dark"` / `data-theme="light"` en un contenedor raíz. Conectalo con el sistema de tema que ya tenga la app (o `prefers-color-scheme` + toggle si no hay). Las imágenes cambian por tema: `*-noche.jpg` en oscuro, `*-dia.jpg` en claro.
- **Componentes:** una sección = un componente (Header + menú móvil, Hero con mockup del dashboard, Logos de clientes, Características (bento), Testimonios, Cómo funciona, Números, Por qué existe Tourfy, Precios, FAQ, CTA final, Footer). El contenido (textos, planes, FAQ, testimonios) en un archivo de datos tipado para poder editarlo sin tocar JSX.
- **Imágenes:** copiá `design/assets/*` a `public/landing/` y usá `next/image` con `sizes` correctos. Las imágenes de fondo (hero y CTA) van con `fill` + `object-fit: cover` y la máscara/degradado que tienen en el HTML.
- **Fuentes:** Geist y Geist Mono con `next/font` (o el paquete `geist`), no con el `<link>` de Google Fonts del HTML.
- **Responsive:** respetá los breakpoints del HTML: `1180px` (se esconde el menú y aparece el botón ☰), `1100px` (mockup del hero sin panel derecho), `900px` y `640px` (celular). Todo el contenido de sección va centrado. El menú móvil puede quedar con `<details>/<summary>` como en el HTML o como componente cliente, pero tiene que cerrar al tocar un link y ser usable con teclado.
- **Animaciones:** entrada del hero (`lp-in`, `lp-rise`, `lp-zoom`), aparición al hacer scroll (`lp-reveal` con `IntersectionObserver` y retraso escalonado), burbujas del chat del mockup, el "Tourfy" gigante del footer que sube al llegar y el FAQ. Todo tiene que respetar `prefers-reduced-motion`. Usá un solo hook/componente cliente para el reveal; el resto, Server Components.
- **Accesibilidad:** mantené la semántica del HTML (`header`, `nav`, `section` con `aria-label`, `details` en FAQ, `alt` de imágenes, `aria-hidden` en decorativos). Contraste según tokens.
- **SEO:** metadata de la página (title, description, Open Graph) en español, a partir del hero.
- **Links:** "Escribirnos" y los botones de WhatsApp a una constante `WHATSAPP_URL`; "Entrar" a la ruta de login de la app; Blog a `/blog` (o la que exista); logo de Ecoterra a `https://ecoterracostarica.com/es/` en pestaña nueva.

## Lo que NO hay que cambiar

- Textos, precios (Starter $80, Pro $125), orden de secciones y jerarquía visual.
- Los placeholders entre corchetes (`[X]`, `[X minutos]`, `[correo]`, `[Logo cliente]`, etc.): dejalos visibles tal cual, centralizados en el archivo de datos, para que yo los complete.

## Cómo verificar

1. Corré el proyecto y compará contra `screenshots/` en 1440 px y 390 px, tema oscuro y claro. Si tenés Playwright disponible, sacá capturas y comparalas.
2. Revisá 1180, 1024, 768 y 390 px: nada se encima, nada se sale horizontalmente, todo centrado.
3. `next build` sin errores ni warnings de imágenes, y Lighthouse de la landing con accesibilidad ≥ 95.
4. Al terminar, dame un resumen de archivos creados, decisiones que tomaste y qué quedó pendiente.
