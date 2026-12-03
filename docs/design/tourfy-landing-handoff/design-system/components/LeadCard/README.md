Tarjeta de un lead en el kanban: quién es, qué quiere, qué falta y cuánto vale.

**Estructura:** `.tf-card.tf-lead` > cabecera (nombre `item-title` + tour y grupo + chip de temperatura), próximo paso de la IA (2 líneas máx.), fila de metadatos `.tf-meta` con íconos de 14 px (fecha, grupo, recogida o idioma) y pie con monto cotizado.

**Estados:** hover (`surface-3`), seleccionada (`.is-selected`, contorno `accent`, abre la ficha lateral), foco (`focus`), cargando (esqueletos `.tf-skel`). Un dato faltante se escribe *Falta fecha* en `text-3`: nunca `null` ni vacío.

**Propuesta (no existe hoy):** botón `--success --sm` *Reservado* en el pie de las tarjetas de *Listo para cerrar*, que abre el modal de monto. Así marcar una venta toma 2 clics.

- Haz: si no hay nombre, muestra el teléfono. Si no hay nada que mostrar, la tarjeta dice qué está haciendo el bot.
- No: más de 3 metadatos, avatares, porcentajes.
