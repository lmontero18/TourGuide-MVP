-- Los documentos de WhatsApp pueden pesar mas de 16 MB (un Word con fotos o
-- capturas): se guardan hasta 50 MB. Mismo tope que MAX_DOCUMENT_BYTES en
-- lib/whatsapp/media.ts. Lo que manda el equipo sigue con su limite
-- (lib/whatsapp/outboundMedia.ts).
update storage.buckets set file_size_limit = 52428800 where id = 'chat-media';
