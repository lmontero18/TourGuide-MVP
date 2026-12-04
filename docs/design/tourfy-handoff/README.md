# Tourfy · Handoff de diseño (app)

Rediseño completo del panel de Tourfy, exportado del canvas de diseño. Incluye todas las pantallas de la app **excepto Login y Landing** (esas ya están implementadas).

## Qué hay aquí

```
tourfy-design-handoff/
├── README.md                ← este archivo
├── CLAUDE_CODE_PROMPT.md    ← el prompt para pegar en Claude Code
├── manifest.json            ← lista de pantallas: sección, título, tamaño, ruta sugerida
├── design-system/
│   ├── tokens.json          ← fuente de verdad: colores (oscuro + claro), tipografía, espacios, radios, sombras, tamaños
│   ├── tokens.css           ← los mismos tokens como variables CSS (:root / [data-theme="dark"|"light"])
│   └── components.css       ← estilos de referencia de cada componente (clases tf-*)
├── screens/                 ← 21 pantallas en HTML estático (ábrelas en el navegador)
│   └── index.html           ← galería con todas
└── screenshots/             ← PNG de cada pantalla a su tamaño de diseño
```

## Cómo meterlo en el repo

1. Descomprime la carpeta dentro del monorepo, por ejemplo en `docs/design/tourfy-handoff/`.
2. Haz commit de esa carpeta en una rama nueva (`feat/rediseno-app`), así Claude Code la puede leer y tú puedes revisar los cambios por PR.
3. Abre Claude Code en la raíz del monorepo y pega el contenido de `CLAUDE_CODE_PROMPT.md` (ajusta la ruta si la pusiste en otro lugar).
4. Claude Code primero te va a devolver un plan (mapa pantalla → ruta/componente). Revísalo y luego dile que siga fase por fase.

## Notas importantes

- **Los HTML son referencia visual, no código de producción.** Están hechos con clases `tf-*` y estilos inline para que se vean idénticos al diseño. En el repo se reconstruyen como componentes React reutilizables.
- **Tema:** oscuro por defecto; claro con `data-theme="light"`. Todos los colores salen de `tokens.css`, nada hardcodeado.
- **Fuentes:** Geist y Geist Mono (Google Fonts o el paquete `geist` de Vercel con `next/font`).
- **Íconos:** son de Lucide (mismos trazos). En React: `lucide-react`.
- **Datos:** los nombres, montos y mensajes de las pantallas son de ejemplo (Ecoterra). En el repo se conectan a los datos reales que ya existen.
- **Copy:** el texto en español de las pantallas es el final; se respeta tal cual salvo que contradiga lo que el backend realmente hace.
