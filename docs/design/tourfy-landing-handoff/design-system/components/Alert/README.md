Aviso en línea: info, alerta, error y éxito, más la variante de ventana de 24 h.

**Clases:** `.tf-alert--info` (`info-bg`, ícono `info`), `--warning` (`warning-bg`, `alert-triangle`), `--error` (`danger-bg`, `alert-circle`, `role="alert"`), `--success` (`success-bg`, `check`). Título corto en `text` + una frase en `text-2` + una acción a la derecha.

**Ventana de 24 h** `.tf-window`: reemplaza al input del chat cuando pasaron 24 h. Reloj en `warning`, una línea que dice qué pasó, una que dice qué hacer, y el botón primario *Enviar plantilla*. No es un error: nunca va en rojo ni deshabilita el chat sin ofrecer la acción.

- Haz: título = el hecho; texto = la consecuencia; botón = la solución.
- No: párrafos largos, avisos sin acción cuando existe una, apilar más de 2 avisos.
