-- Audios de WhatsApp en el chat: las notas de voz del cliente y las que la
-- agencia manda desde el celular (coexistencia) se guardan tal cual llegan
-- (sin convertir) para escucharlas en el panel. Mismo bucket privado y mismo
-- tope de 16 MB (el de WhatsApp para audio). Una nota de voz pesa ~100-250 KB
-- por minuto. audio/amr queda afuera: los navegadores no lo reproducen.
update storage.buckets
   set allowed_mime_types = array[
         'image/webp', 'image/jpeg', 'image/png', 'application/pdf',
         'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/aac'
       ]
 where id = 'chat-media';

comment on column public.messages.media_type is 'Tipo de media guardada en chat-media: image | document | audio.';
