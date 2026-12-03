Diálogo para una decisión corta que no puede esperar: marcar reservado con monto, invitar, confirmar borrado.

**Estructura:** `.tf-overlay` (`overlay`) > `.tf-modal` (`surface-2`, `radius-2xl`, `shadow-overlay`, 440 px) > cabecera (título `section-title` + contexto en `caption` + cerrar), cuerpo (campos) y pie (secundario + primario a la derecha).

**Comportamiento:** foco en el primer campo al abrir, `Esc` cierra, `Enter` confirma, el foco vuelve al botón que lo abrió.

- Haz: prellena lo que ya se sabe (monto cotizado, quién vendió).
- No: modales con pestañas o scroll largo; para eso, el panel lateral.
