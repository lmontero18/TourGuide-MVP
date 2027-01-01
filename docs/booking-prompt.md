# "Marcar reservado" en el chat y aviso "¿Ya reservó?"

Flag `bookingPrompt`. Solo Pro (Starter no tiene estado del lead). No sale en contactos de negocio.

## Cómo funciona

- Encabezado del chat: botón "Marcar reservado" mientras el lead esté abierto. Con el flag, la ficha fija del chat no lo repite.
- Aviso sobre la caja de texto cuando hay señal de venta. Ocupa el lugar del botón: nunca salen los dos. El primer toque ya deja el lead en Reservado; el monto se pide después.
- Bandeja: etiqueta "¿Reservó?" en vez de la etapa. Al resolver un chat con la señal sin contestar, pregunta antes de cerrar.
- **Nunca marca solo**: un comprobante se falsifica fácil y la IA se puede equivocar.

Estado y acciones: `hooks/useBookingPrompt.ts`. UI: `components/chat/BookingPrompt.tsx`.

## De dónde sale la señal

La misma llamada que llena la ficha (`lib/leads/extract.ts`) devuelve `booking_signal` (`receipt`, `said_paid`, `team_confirmed`) y el texto que lo prueba. `findBookingSignal` (`lib/leads/bookingSignal.ts`) busca ese texto en el chat: si no existe, o no lo escribió quien corresponde (un "confirmada" del bot no cuenta), no hay señal.

Se guarda en `leads.metadata`, sin columnas nuevas:

- `booking_signal` y `booking_signal_at` (fecha del mensaje que lo prueba).
- `booking_dismissed_at`: último "Todavía no". Solo un mensaje posterior vuelve a preguntar.

Los mensajes que la agencia manda desde la app de WhatsApp también actualizan la ficha (`applyMessageEchoes`), porque ahí se suele confirmar la reserva. No crean leads (`onlyOpen`). Es una llamada más a la IA por mensaje, con el mismo límite de 30 s por conversación.

Los chats viejos no se releen: la señal aparece con el siguiente mensaje.
