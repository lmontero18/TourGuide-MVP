Campos de texto, número, select, buscador y textarea, con etiqueta arriba y ayuda o error abajo.

**Estructura:** `.tf-field` > `.tf-field-label` + `.tf-input` (el `<input>`, `<select>` o `<textarea>` va dentro) + `.tf-field-help` o `.tf-field-error`. Prefijos y sufijos (`$`, `USD`) con `.tf-affix`. Buscador: `.tf-input--search` con atajo `.tf-kbd`.

**Estados:** normal (`surface-3` + `border-control`), hover (`surface-4`), foco (borde y anillo `focus`), error (`.is-error`, borde `danger` + mensaje en `danger-text` con ícono), deshabilitado (`.is-disabled`, sin relleno).

**El consumidor pone:** etiqueta visible siempre, placeholder con un ejemplo real, y el mensaje de error que diga la consecuencia y cómo arreglarlo.

- Haz: el error dice qué pasa en el negocio (*Sin precio el bot no puede cotizar este tour.*).
- No: placeholder como etiqueta, errores solo en rojo sin texto, deshabilitar sin explicar quién puede cambiarlo.
