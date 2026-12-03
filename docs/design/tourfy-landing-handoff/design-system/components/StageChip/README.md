Muestra la etapa del embudo de un lead: siempre punto de color + palabra.

**Clases:** `.tf-chip--nuevo`, `--cotizando`, `--listo`, `--reservado`, `--perdido`, cada uno con `.tf-chip-dot`. Texto en `stage-*-text` sobre `stage-*-bg`; punto y barra de columna en `stage-*`.

**Editable:** como `<button class="tf-chip">` con chevron abre el selector de etapa. Hover = contorno del mismo color; foco = anillo `focus`.

- Haz: usa siempre el nombre completo (*Listo para cerrar*, no *Listo*).
- Haz: los colores de etapa solo se usan para etapas. Azul también es el bot; nunca los mezcles en la misma fila sin palabra.
- No: chips de etapa sin texto, colores de etapa en botones o fondos de página.
