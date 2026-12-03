Pestañas para cambiar de vista dentro de una sección y selector segmentado para alternar formato o período.

**Pestañas** (`.tf-tabs` > `.tf-tab`): la activa lleva `aria-selected="true"`, texto `text` y línea de 2 px en `accent`. Pueden llevar contador `.tf-badge` (blanco = alguien espera, gris = total).
**Segmentado** (`.tf-seg` > `button[aria-pressed]`): Tablero/Lista, períodos de Métricas. Máximo 4 opciones.

**Estados:** normal (`text-2`), hover (`text`), foco (`focus`), activa, deshabilitada (`text-disabled`).

- Haz: el contador coincide con lo que se ve al abrir la pestaña. Si *Por responder* está en 0, no hay badge.
- No: pestañas horizontales para formularios largos de Configuración (usa navegación lateral por sección), más de 5 pestañas.
