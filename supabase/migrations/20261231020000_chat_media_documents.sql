-- Word, Excel, PowerPoint, CSV y texto que llegan por WhatsApp se guardan para
-- abrirlos desde el chat (antes solo PDF). Misma lista que
-- lib/whatsapp/documentTypes.ts. Sin html ni svg: el archivo lo manda un tercero.
update storage.buckets
   set allowed_mime_types = array[
         'image/webp', 'image/jpeg', 'image/png', 'application/pdf',
         'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/aac',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation',
         'application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint',
         'text/csv', 'text/plain'
       ]
 where id = 'chat-media';
