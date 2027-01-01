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
- **Solo texto.** Sin adjuntos, stickers ni reacciones, y sin la ventana de 24 h.
- No cuenta en los costos de WhatsApp (`get_org_monthly_usage`).
- Topes: mensajes por IP, por chat y por agencia (`lib/ratelimit.ts`, apagados
  sin Upstash) y 60 chats nuevos por agencia y hora (en la base, siempre).

## Probarlo

`/web-chat/<slug>` abre el chat solo. En una página, pegar:

```html
<script src="https://www.tourfy.app/chat.js" data-agencia="<slug>" async></script>
```

Google Tag Manager borra los `data-`: ahí usar `chat.js?agencia=<slug>`.
