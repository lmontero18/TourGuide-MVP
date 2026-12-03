Tourfy es la herramienta de trabajo de una agencia de tours: una bandeja de WhatsApp con un bot que vende y un embudo que el dueño puede medir. El sistema tiene que sentirse **sobrio, rápido y confiable**. Monocromo por defecto; el color solo aparece cuando significa algo.

## Principios

1. **En 2 segundos se sabe a quién contestar y qué hacer.** Lo que espera una persona se marca en blanco (`accent`); lo demás queda en grises.
2. **El color nunca decora.** Etapas, temperatura, variaciones y avisos tienen color; botones, fondos, gráficos e íconos no. Todo color va acompañado de palabra o ícono.
3. **Capas por luminosidad, no por sombra.** `bg` < `surface-1` < `surface-2` < `surface-3` < `surface-4`, separadas por bordes de 1 px (`border`). La sombra (`shadow-overlay`) es solo para lo que flota.
4. **Ningún vacío sin explicación.** Nunca `null`, nunca *—* solo, nunca un contador que no coincide. Si falta un dato, se dice qué falta y cómo conseguirlo.
5. **La venta es la acción estrella.** *Marcar reservado* tiene su propio estilo (`.tf-btn--success`) y siempre está a mano en la ficha y el kanban.

## Color

- **Superficies:** página en `bg`; menú lateral, bandeja y columnas del kanban en `surface-1`; tarjetas, paneles, chat y modales en `surface-2`; hover, ítem activo e inputs en `surface-3`; hover sobre eso en `surface-4`.
- **Texto:** `text` para títulos, nombres y números; `text-2` para descripciones y metadatos; `text-3` para placeholders, horas y rótulos. `text-disabled` solo en controles deshabilitados.
- **Acento:** `accent` es blanco en oscuro y casi negro en claro. Va en el botón primario, el ítem activo del menú, la línea de pestaña activa y el contador de *Por responder*. Texto encima: `on-accent`.
- **Etapas:** Nuevo `stage-nuevo` (gris), Cotizando `stage-cotizando` (azul), Listo para cerrar `stage-listo` (naranja), Reservado `stage-reservado` (verde), Perdido `stage-perdido` (gris oscuro). Barra de columna y punto con el color sólido; chip con `stage-*-text` sobre `stage-*-bg`.
- **Temperatura:** Frío `temp-frio-*` (copo), Tibio `temp-tibio-*` (termómetro), Caliente `temp-caliente-*` (llama).
- **Semánticos:** `success` sube y confirma; `danger` baja, errores y borrar; `warning` alerta (ventana de 24 h, tours sin precio); `info` es el bot y los avisos informativos; `negocio` solo marca el área Negocio de Métricas.
- **Gráficos:** monocromo. `chart-1` para este período, `chart-2` para comparar, `chart-3` para fondo y cuadrícula.
- **Contraste:** todo texto cumple 4.5:1 sobre las superficies que nombra su nota, en los dos temas; bordes de controles (`border-control`) y anillo de foco (`focus`), 3:1. La barra de *Perdido* queda por debajo de 3:1 a propósito: siempre va con el nombre de la columna.

## Tipografía

Geist para todo, Geist Mono para atajos y teléfonos. Base de 13 px (`body`), pesos 400, 500 y 600.

- Un `page-title` por pantalla. `section-title` para tarjetas, paneles y modales. `item-title` para el nombre del cliente o del tour.
- `body` para la interfaz y los mensajes; `body-lg` para el resumen de IA.
- `label` para botones, pestañas y menú; `caption` para metadatos; `chip` para chips y badges; `overline` en mayúsculas para rótulos del menú y cabeceras de tabla.
- Números de KPI en `kpi` (32 px) o `kpi-sm`; siempre con cifras tabulares (`.tf-num`). Montos con separador de miles con punto y símbolo delante: *$4.280*.

## Espaciado, radios y tamaños

- Escala de 4: `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 · `space-12` 48. Tarjetas de lead `space-3`; paneles `space-4`; KPIs y avisos `space-5`; modales `space-6`; margen de página `space-8`.
- Radios: `radius-sm` ítems de menú y segmentos; `radius-md` botones e inputs; `radius-lg` tarjetas, avisos y burbujas; `radius-xl` paneles, columnas y KPIs; `radius-2xl` modales; `radius-full` chips y contadores.
- Controles: `control-md` (36 px) en desktop, `control-lg` (44 px) en tablet y en acciones del chat, `control-sm` (28 px) dentro de tarjetas. Menú `sidebar-w`, panel lateral `panel-w`.

## Estados

Todos los controles tienen normal, hover, foco, deshabilitado y error cuando aplica.

- **Hover:** sube una capa (`surface-3` → `surface-4`) o pasa de `text-2` a `text`.
- **Foco:** anillo sólido de 2 px en `focus` con 2 px de separación; en inputs, borde + anillo de 1 px. Todo es usable con teclado.
- **Deshabilitado:** `text-disabled` sobre `surface-3` o transparente, sin borde. Siempre con una ayuda que diga por qué o quién puede cambiarlo.
- **Error:** borde `danger` + mensaje en `danger-text` con ícono, que diga la consecuencia y cómo arreglarlo.
- **Cargando:** esqueletos `surface-4` en tarjetas; spinner dentro del botón, que conserva su ancho.

## Iconografía

Lucide, línea de 1.5 px, 16 px (`icon-md`) en botones, menú e inputs y 14 px (`icon-sm`) en chips y metadatos. Color `text-2` o `text-3`; en el ítem activo, `accent`. Sin íconos rellenos, sin íconos de color salvo en avisos y chips. Sin emojis en la interfaz.

Íconos fijos: `bot` (el bot), `message-square` (Conversaciones), `kanban` (Leads), `bar-chart-3` (Métricas), `book-open` (Tours y preguntas), `file-text` (Plantillas), `users` (Agentes), `settings` (Configuración), `clock` (ventana de 24 h), `snowflake` / `thermometer` / `flame` (temperatura), `calendar`, `users`, `map-pin`, `languages` (datos del viaje).

## Cómo escribir

- Español neutro, tuteo (*Sube el Excel*, *Envía una plantilla*). Sin voseo ni regionalismos.
- Botones: verbo + objeto (*Marcar reservado*, *Guardar cambios*, *Enviar plantilla*). Nunca *OK* ni *Aceptar*.
- Avisos: título = el hecho (*2 tours sin precio*), texto = la consecuencia (*El bot no puede cotizar Canopy y Tour nocturno.*), botón = la solución (*Agregar precios*).
- Datos faltantes: *Falta fecha*, *Agregar hotel*. Nunca *null*, *undefined* ni *—* sin explicación.
- Mayúscula solo al inicio (*Listo para cerrar*, no *Listo Para Cerrar*). Horas relativas cortas: *hace 3 min*, *ayer*.
- Los mensajes del bot salen en el idioma del cliente; la interfaz, siempre en español.

## Marca

Tourfy es marca blanca para el equipo: arriba del menú van el logo y el nombre de la **agencia**; *Powered by Tourfy* va abajo, en `caption` y `text-3`. Este sistema todavía no tiene logo de Tourfy: donde haga falta, se escribe *Tourfy* en Geist 600.

## Componentes

Button, Input, Tabs, StageChip, TempChip, Badge, ChatBubble, LeadCard, KanbanColumn, TableRow, KpiCard, FunnelBar, Alert (incluye la ventana de 24 h), SidePanel, Modal, Sidebar y EmptyState. Las clases viven en `components/bundle.css` con prefijo `tf-`; cada componente tiene su guía y su vista previa con estados. Los estados forzados para las vistas previas usan `.is-hover`, `.is-focus`, `.is-disabled`, `.is-error`, `.is-selected` e `.is-loading`.
