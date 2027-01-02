# Chat web

El bot de la agencia dentro de su página web. Entra a Tourfy como un canal más:
`contacts.channel = 'web'`, y desde ahí es una conversación normal (bandeja,
Leads, métricas). Solo Pro: `hasWebChat()` en `lib/features.ts` (flag `webChat`).

## Piezas

| Pieza | Dónde |
|---|---|
| Código que pega la agencia | `public/chat.js` (sin compilar, corre en páginas ajenas) |
| El chat, en un iframe | `app/web-chat/[slug]`, `components/webchat/`, `hooks/useWebChat.ts` |
| API pública | `app/api/web-chat/[slug]` (config) y `.../messages` (leer y escribir) |
| Bot | `lib/webchat/bot.ts`, con el mismo prompt que WhatsApp (`lib/bot/promptContext.ts`) |
| Correo si cerró la página | `lib/webchat/emailReply.ts` |
| Prueba del bot en Configuración | `app/api/web-chat-test`, `hooks/useWebChatTest.ts`, `testWebChat` en `lib/webchat/bot.ts` |
| Configuración > Chat web | `components/settings/WebChatSettings.tsx`, se guarda en `bot_config.web_chat` |

## Lo que no es obvio

- **No pasa por n8n.** Ese flujo manda la respuesta por Meta y espera 15 s para
  juntar mensajes. Si cambia el prompt, las herramientas o la limpieza de la
  respuesta en n8n, revisar `lib/bot/tools.ts` y `lib/bot/sanitizeReply.ts`.
- **El bot espera 5,5 s antes de contestar** (`BUFFER_MS` en `lib/webchat/inbound.ts`):
  se siente más natural y junta los mensajes que llegan seguidos.
- **El visitante no tiene cuenta.** Un token al azar en su navegador abre solo su
  chat; en la base queda el sha256 (`web_chat_sessions`, solo service role).
- **Nada se crea al abrir el chat**, recién con el primer mensaje.
- **El correo sale si el visitante no vio la respuesta** en 40 s. Contestar ese
  correo llega al correo de la agencia, no a Tourfy.
- **Antes de pasar al equipo se pide el contacto**, una vez, y lo obliga el código
  (`needsContact` en `lib/webchat/config.ts`), no solo el prompt: el modelo copiaba
  la frase de traspaso de `lib/bot/limits.ts` y pasaba sin pedirlo.
- **La prueba de Configuración no guarda nada.** La charla vive en el navegador del
  admin y contesta el mismo código que en la página (`compose` en `lib/webchat/bot.ts`),
  sin conversación, lead ni aviso al equipo. Tampoco cuenta en las 1000 respuestas.
- **El logo es el de la agencia** (`organizations.logo_path`), el mismo del menú.
- **El idioma se le dice al bot en cada respuesta** (`customerLang` en `lib/bot/language.ts`): el de lo
  último que escribió; si no se nota, el de antes o el del chat. Los botones de tours
  van aparte, porque el nombre en español confundía al detector. Si el bot igual contesta
  en otro idioma (copia los ejemplos en español del prompt), se le pide escribirlo de nuevo.
- **Solo texto.** Sin adjuntos, stickers ni reacciones, y sin la ventana de 24 h.
- No cuenta en los costos de WhatsApp (`get_org_monthly_usage`).
- **1000 respuestas del bot por agencia en 24 h** (`WEB_BOT_REPLIES_PER_DAY`, contadas en
  la base). Pasado eso no se llama a la IA: pide el contacto y pasa el chat al equipo.
- Topes: mensajes por IP, por chat y por agencia (`lib/ratelimit.ts`, apagados
  sin Upstash) y 60 chats nuevos por agencia y hora (en la base, siempre).

## Probarlo

`/web-chat/<slug>` abre el chat solo. En una página, pegar el código de
Configuración > Chat web (`webChatSnippet`).

Ese código carga `chat.js` desde adentro, no con `<script src>`. En WordPress 7.2,
LiteSpeed Cache (minificar o juntar) y SiteGround Optimizer (juntar) copiaban el
archivo a la página de la agencia: se perdía el `data-agencia` o el dominio de
Tourfy y el chat no salía. Con este código sale en los dos, y también con
Autoptimize, WP-Optimize, WP Fastest Cache, Flying Scripts, Elementor (widget
HTML) y WPCode. Un usuario con rol Autor no puede pegarlo: WordPress le borra los
`<script>`.
