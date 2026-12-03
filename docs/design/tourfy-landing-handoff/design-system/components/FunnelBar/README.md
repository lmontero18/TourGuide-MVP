Barra de progreso del embudo de ventas, monocromática.

**Estructura:** `.tf-funnel` > `.tf-funnel-row` (nombre con punto de etapa + pista `surface-4` con relleno `chart-1` + valor y % en `text-3`). Debajo, `.tf-funnel-drop` señala la mayor caída en una frase.

- Haz: el color de etapa va solo en el punto; la barra es siempre `chart-1`.
- Haz: `role="progressbar"` con `aria-valuenow`.
- No: barras de cinco colores, porcentajes sin el número absoluto.
