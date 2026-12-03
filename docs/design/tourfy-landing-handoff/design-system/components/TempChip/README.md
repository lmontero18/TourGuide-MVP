Muestra qué tan cerca de comprar está el cliente según la IA: Frío, Tibio o Caliente.

**Clases:** `.tf-chip--frio` (copo, gris azulado), `--tibio` (termómetro, amarillo), `--caliente` (llama, rojo). Ícono + palabra siempre: el color solo no alcanza.
**Como filtro:** `button.tf-chip.tf-chip--neutral` sin elegir; al elegirlo toma su color y una `x` para quitarlo.

- Haz: en tarjetas va arriba a la derecha, junto al nombre.
- No: usar el rojo de Caliente para errores ni el amarillo de Tibio para alertas; ahí van `danger` y `warning`.
