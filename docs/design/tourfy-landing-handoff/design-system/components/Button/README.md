Acción que se ejecuta con un clic: una primaria por zona, el resto secundarias o fantasma.

**Variantes:** `.tf-btn--primary` (fondo `accent`, texto `on-accent`), `--secondary` (borde `border-control`), `--ghost` (texto `text-2`), `--success` (solo para *Marcar reservado*), `--danger` (borrar, desconectar). Tamaños `--sm` (`control-sm`), por defecto (`control-md`), `--lg` (`control-lg`, tablet y acciones del chat), `--icon` para botones de solo ícono.

**Estados:** hover, foco (`focus`, anillo de 2 px), deshabilitado (`surface-3` + `text-disabled`), cargando (`.is-loading`, conserva el ancho).

**El consumidor pone:** el texto (verbo + objeto: *Guardar cambios*, *Enviar plantilla*), un ícono Lucide opcional a la izquierda y `aria-label` en los de solo ícono.

- Haz: un solo primario visible por panel o modal; el primario a la derecha en pies de modal.
- Haz: usa `--success` solo para *Marcar reservado*; es la acción que alimenta Vendido.
- No: dos primarios juntos, botones con solo color para distinguirlos, textos como *OK* o *Aceptar*.
