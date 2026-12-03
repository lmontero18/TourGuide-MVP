Menú lateral fijo con la marca de la agencia arriba, buscador ⌘K, secciones rotuladas y *Powered by Tourfy* abajo.

**Estructura:** `.tf-side` (`surface-1`, ancho `sidebar-w`) > `.tf-brand` (logo de la agencia 28 px + nombre + ciudad) > buscador `.tf-input--search` > grupos `.tf-nav` con `.tf-nav-label` (`overline`, `text-3`) y `.tf-nav-item` > `.tf-powered`.

**Secciones:** Trabajo (Conversaciones, Leads), Negocio (Métricas), Tu bot (Tours y preguntas, Plantillas), Cuenta (Agentes, Configuración). Los agentes solo ven Trabajo.

**Estados del ítem:** normal (`text-2`, ícono `text-3`), hover (`surface-3`), activo (`aria-current="page"`, `surface-3` + borde + ícono en `accent`), foco (`focus`).

- Haz: el contador blanco de Conversaciones cuenta solo *Por responder*; en Tours y preguntas un contador gris marca tours sin precio.
- No: logo de Tourfy arriba (la marca es de la agencia), íconos de colores.
