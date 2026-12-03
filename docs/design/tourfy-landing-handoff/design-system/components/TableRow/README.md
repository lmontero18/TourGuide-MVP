Fila de tabla para Equipo, Agentes, Tours y Plantillas.

**Estructura:** `.tf-table` (`surface-2`, `radius-xl`) con cabecera `overline` en `text-3` sobre `surface-1`. Filas `.tf-tr` de 52 px; texto en `text-2`, dato clave en `.tf-strong` (`text`). Números alineados a la derecha con `.tf-r` (cifras tabulares).

**Estados:** hover (`surface-3`), seleccionada (`.is-selected`, `surface-3` + filete `accent` a la izquierda, abre detalle lateral), foco (anillo `focus`), inactiva (`.is-disabled`, invitación pendiente o tour pausado).

- Haz: si un valor es 0 por falta de datos, dilo con palabras (*Sin reservas marcadas*), no con *—*.
- No: más de 7 columnas, acciones escondidas solo en hover sin alternativa con teclado.
