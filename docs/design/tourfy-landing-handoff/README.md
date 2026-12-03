# Tourfy · Landing — paquete de handoff

Diseño final de la landing de Tourfy para implementar en la app de Next.js.

## Cómo usarlo

1. Copiá esta carpeta dentro del repo, por ejemplo en `docs/design/tourfy-landing-handoff/`.
2. Abrí Claude Code en la raíz del repo.
3. Pegá el contenido de `PROMPT_CLAUDE_CODE.md` (lo que está debajo de la línea).

Para ver el diseño, abrí `design/landing-oscuro.html` o `design/landing-claro.html` en el navegador. Desde un servidor local se ve mejor que con doble clic: algunos navegadores bloquean la máscara del logo de Ecoterra con `file://` (`npx serve design` o `python3 -m http.server`).

## Contenido

```
design/
  landing-oscuro.html      referencia, tema oscuro
  landing-claro.html       referencia, tema claro
  ds/tourfy/tokens.css     tokens del design system (por tema)
  ds/tourfy/tokens.json
  ds/tourfy/components/bundle.css   componentes tf-*
  assets/                  imágenes finales
design-system/             design system completo de Tourfy (fuente de verdad)
  README.md                principios, color, tipografía, estados, íconos, cómo escribir, marca
  components/<Nombre>/     README.md (guía) + preview.html (markup con estados) de 17 componentes
  tokens.css, tokens.json, components/bundle.css
screenshots/               capturas de página completa (JPG), desktop 1440 y celular 390
PROMPT_CLAUDE_CODE.md      prompt para implementarlo
```

## Secciones, en orden

1. Barra de anuncio ("Nuevo · Ahora Tourfy le dice a cada turista…")
2. Header: logo, menú centrado (Características, Cómo funciona, Precios, Preguntas frecuentes, Blog), idioma, Entrar, Escribirnos. Menú ☰ debajo de 1180 px.
3. Hero: título, subtítulo, dos botones ("Verlo funcionando con sus tours", "Ver cómo funciona"), checks y mockup del dashboard real (sidebar, bandeja, chat, panel del lead).
4. Agencias que confían en Tourfy (logo de Ecoterra con link + espacios para más clientes).
5. Características (bento de 6 tarjetas).
6. Testimonios (Paul Valenciano, CEO de Ecoterra Costa Rica).
7. Cómo funciona (3 pasos + chips).
8. Números.
9. Por qué existe Tourfy.
10. Precios: Starter $80 / Pro $125 al mes, primer mes gratis, sin contrato, "En camino para Pro".
11. Preguntas frecuentes.
12. CTA final con paisaje de la costa que se funde con la página.
13. Footer con el "Tourfy" gigante en relieve que sube al hacer scroll.

## Imágenes

| Archivo | Dónde va |
|---|---|
| `hero-noche.jpg` / `hero-dia.jpg` | Fondo del hero (oscuro / claro) |
| `card-1min-noche.jpg` / `card-1min-dia.jpg` | Tarjeta "Contesta en menos de 1 minuto" |
| `origen-noche.jpg` / `origen-dia.jpg` | "Por qué existe Tourfy" |
| `cta-noche.jpg` / `cta-dia.jpg` | CTA final "Su próximo cliente le está escribiendo ahora mismo" |
| `logo-ecoterra.png` | Logo de Ecoterra como máscara (se pinta con `--text-2`) |

El hero oscuro usa imagen fija (se descartó el video). En el claro también va imagen fija: es el poster del video que tenía antes.

## Pendientes de contenido

- Placeholders entre corchetes: `[X]`, `[X minutos]`, `[Con su mismo número / con un número nuevo]`, `[Por confirmar.]`, `[Costo típico mensual.]`, `[correo]@tourfy.app`, `[Logo cliente]`.
- Link real del Blog y de WhatsApp.
- Logo de Ecoterra en SVG o PNG grande (el actual es de 80 px escalado).
- El plan de $300 queda para después; no va en esta versión.

## Notas del design system

- El design system de Tourfy (`design-system/`) está copiado de la versión del 14 de noviembre de 2026, que es la vigente.
- Tono: el design system pide tuteo para la interfaz de la app; la landing usa "usted" a propósito porque le habla al dueño de la agencia.
- Los `preview.html` de cada componente son fragmentos de referencia (markup y estados); los íconos `data-lucide` corresponden a `lucide-react`.
