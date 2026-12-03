Mensajes del chat: cliente, bot, agente y sistema.

- **Cliente** `.tf-msg--in` > `.tf-bubble` (`bubble-client`), a la izquierda, esquina inferior izquierda recortada.
- **Bot** `.tf-msg--out` con `.tf-msg-who--bot` (ícono `bot` + *Bot* en `info-text`) y `.tf-bubble--bot` (`bubble-bot`).
- **Agente** `.tf-msg--out` con el nombre de la persona y `.tf-bubble--agent` (`bubble-agent`).
- **Sistema** `.tf-sys`: centrado, para fechas, traspasos (*Andrea tomó la conversación*), reaperturas y cierre de la ventana de 24 h.
- **Error** `.tf-bubble.is-error` + `.tf-msg-meta--error` con *Reintentar*.

**El consumidor pone:** texto del mensaje tal cual (el bot escribe en el idioma del cliente), hora en `.tf-msg-meta` y estado de entrega.

- No: colores por agente, avatares en cada burbuja, emojis decorativos en la interfaz (los del cliente se respetan).
