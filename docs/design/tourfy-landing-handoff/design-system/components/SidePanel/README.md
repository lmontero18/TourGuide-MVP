Panel lateral derecho: ficha del cliente en Conversaciones y Leads, detalle de tour.

**Estructura:** `.tf-panel` (`surface-2`, `radius-xl`, ancho `panel-w`) > cabecera (nombre `section-title` + chip de etapa editable + temperatura + cerrar) > secciones `.tf-panel-sec` con título `overline`. Orden fijo para la ficha: **Qué está pasando** (resumen de IA en `body-lg` + `.tf-next` con el próximo paso) → **Datos del viaje** (`.tf-dl`) → acción **Marcar reservado** (`--success --lg`, ancho completo).

**Datos faltantes:** cada campo vacío se lista con su nombre y un enlace *Agregar…* en `text-2`, para que se vea qué falta saber del cliente.

- Haz: el resumen va arriba, no dentro del chat.
- No: más de 4 secciones; en tablet el panel flota sobre `overlay` con `shadow-overlay`.
