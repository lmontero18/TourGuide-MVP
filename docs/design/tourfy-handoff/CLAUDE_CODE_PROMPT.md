# Prompt para Claude Code

Copia todo lo que está debajo de la línea y pégalo en Claude Code, abierto en la raíz del monorepo.

---

Vamos a implementar el rediseño completo del panel de Tourfy (la app interna que usan las agencias de tours: conversaciones de WhatsApp, leads, tours, métricas, plantillas, agentes y configuración). Login y Landing ya están hechos: **no los toques**.

## Material de diseño

Todo está en `docs/design/tourfy-handoff/`:

- `README.md`: resumen del paquete.
- `manifest.json`: las 21 pantallas con su sección, título, tamaño y una **ruta sugerida** (es una sugerencia; manda la estructura real del repo).
- `design-system/tokens.json`: fuente de verdad de colores (temas oscuro y claro), tipografía, espacios, radios, sombras y tamaños.
- `design-system/tokens.css`: los mismos tokens como variables CSS. Tema oscuro por defecto (`:root, [data-theme="dark"]`) y claro con `[data-theme="light"]`.
- `design-system/components.css`: estilos de referencia de cada componente (clases `tf-*`): botón, input/field, tabs y segmented, chips de etapa y temperatura, badges, burbujas de chat, card y lead card, columna kanban, tabla, KPI, embudo, alert, panel lateral, modal, sidebar, empty state, aviso de ventana de 24 h y el anillo de foco.
- `screens/*.html`: cada pantalla en HTML estático. Son **referencia visual exacta**, no código para copiar. Léelos para sacar estructura, jerarquía, copy, estados y medidas.
- `screenshots/*.png`: captura de cada pantalla. Úsalas para comparar tu resultado.

## Reglas

1. **Primero explora, no escribas código.** Revisa el monorepo: qué app es el panel, versión de Next.js (App Router o Pages), cómo se estila hoy (Tailwind, CSS Modules, shadcn/ui, etc.), dónde viven los componentes compartidos (¿hay un paquete `ui`?), cómo se obtienen los datos y qué rutas existen. Lee `CLAUDE.md` y la documentación del repo si las hay, y respeta sus convenciones.
2. **Entrégame un plan antes de implementar**, con:
   - Tabla pantalla del handoff → ruta/archivo real del repo (o "nueva" si no existe).
   - Dónde vas a poner los tokens y cómo los integras con el sistema de estilos actual (por ejemplo, variables CSS + `theme.extend` de Tailwind que apunte a `var(--…)`).
   - Lista de componentes base que vas a crear o reemplazar, y en qué paquete.
   - Riesgos o diferencias entre el diseño y lo que el backend realmente soporta.
   Espera mi visto bueno antes de seguir.
3. **Los tokens son la única fuente de color, tipografía, espacio y radio.** Nada de hex sueltos ni tamaños inventados. El tema claro y oscuro funcionan cambiando `data-theme` en el `<html>`; el oscuro es el predeterminado. El botón de sol/luna del sidebar alterna el tema y lo recuerda.
4. **Componentes primero, pantallas después.** Construye los componentes base en el paquete compartido (o donde el repo los tenga), con variantes tipadas en TypeScript, a partir de `components.css`: `Button` (primary, secondary, ghost, success, danger; sm/md/lg; icon), `Field`/`Input`/`Textarea`/`Select`, `Tabs` y `Segmented`, `Chip` (etapas: nuevo, cotizando, listo, reservado, perdido; temperaturas: frío, tibio, caliente; bot, negocio, neutral), `Badge`, `Avatar`, `Card`, `LeadCard`, `KanbanColumn`, `Table`, `Kpi`, `Funnel`, `Alert`, `SidePanel`, `Modal`, `Sidebar` + `NavItem`, `EmptyState`, `ChatBubble`/`Message`, `WindowNotice` (24 h). Si ya existe un equivalente (por ejemplo, shadcn), adáptalo al look en vez de duplicarlo.
5. **Íconos con `lucide-react`** (el diseño usa Lucide). **Fuentes Geist y Geist Mono** vía `next/font` o el paquete `geist`.
6. **No cambies lógica de negocio, APIs, base de datos ni auth.** Es un rediseño de UI: conecta las pantallas a los datos y acciones que ya existen. Si el diseño muestra algo que el backend no tiene (un dato, un filtro, una acción), no lo inventes: déjalo como TODO visible en el código y avísame en el resumen.
7. **El copy en español de las pantallas es el final.** Úsalo tal cual. Los nombres, teléfonos, montos y mensajes son datos de ejemplo: reemplázalos por datos reales.
8. **Accesibilidad:** botones y links reales, `label` en cada input, `aria-label` en botones solo-ícono, foco visible (el anillo de `components.css`), contraste según los tokens.
9. **Responsive:** el diseño es de escritorio (1440 px). Por debajo de ~820 px el sidebar se oculta y las grillas pasan a una columna, como indican las media queries de los HTML.

## Orden de trabajo (un commit por fase)

1. Tokens + tema (oscuro/claro) + fuentes + íconos.
2. Componentes base.
3. Layout: shell con sidebar (marca de la agencia, buscador ⌘K, secciones Trabajo/Negocio/Tu bot/Cuenta, usuario, tema, avisos y "Powered by Tourfy").
4. Pantallas, en este orden:
   - Conversaciones (01)
   - Leads: tablero + ficha abierta (02–03)
   - Tours y preguntas (04–08)
   - Métricas (09–11)
   - Plantillas (12–14)
   - Agentes (15)
   - Configuración (16–20)
   - Menú de avisos de la campana (21)

Después de cada pantalla, levanta el dev server y compárala con su PNG en `screenshots/`, en tema oscuro y claro. Corrige diferencias de espaciado, tamaños y colores antes de pasar a la siguiente. Corre lint, typecheck y tests al cerrar cada fase.

Al terminar cada fase, dame un resumen corto: qué hiciste, qué archivos tocaste, qué quedó como TODO y cualquier diferencia con el diseño.

Empieza por el paso 1 de las reglas: explora el repo y dame el plan.
