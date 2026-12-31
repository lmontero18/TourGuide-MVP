import { documentType } from './documentTypes'

// Archivos que un agente puede mandar desde el chat (CODE-194). Pure: lo usa
// el input del chat (accept, validacion antes de subir) y los routes.
// Limites de Meta: imagen 5 MB (solo jpeg/png), documento 100 MB (aca
// 16; el bucket chat-media corta en 50).
export type OutboundMediaKind = 'image' | 'document'

export const OUTBOUND_MEDIA: Record<string, { kind: OutboundMediaKind; ext: string; maxBytes: number }> = {
  'image/jpeg': { kind: 'image', ext: 'jpg', maxBytes: 5 * 1024 * 1024 },
  'image/png': { kind: 'image', ext: 'png', maxBytes: 5 * 1024 * 1024 },
  'application/pdf': { kind: 'document', ext: 'pdf', maxBytes: 16 * 1024 * 1024 },
}

// Word y Excel: solo con el flag filePreview.
const OUTBOUND_OFFICE: typeof OUTBOUND_MEDIA = Object.fromEntries(
  ['docx', 'xlsx', 'doc', 'xls'].map((ext) => [
    documentType(undefined, `x.${ext}`)!.mime,
    { kind: 'document' as const, ext, maxBytes: 16 * 1024 * 1024 },
  ])
)

export function outboundAccept(office: boolean): string {
  const mimes = Object.keys(OUTBOUND_MEDIA)
  if (!office) return mimes.join(',')
  // Con extension ademas del mime: sin Office instalado el sistema no conoce el mime.
  return [...mimes, ...Object.entries(OUTBOUND_OFFICE).flatMap(([mime, s]) => [mime, `.${s.ext}`])].join(',')
}

export function outboundMediaSpec(mime: string, office = false) {
  if (Object.hasOwn(OUTBOUND_MEDIA, mime)) return OUTBOUND_MEDIA[mime]
  return office && Object.hasOwn(OUTBOUND_OFFICE, mime) ? OUTBOUND_OFFICE[mime] : null
}

// Mime real de un documento elegido en el navegador, que lo deja vacio (Word sin
// Office instalado) o lo confunde (Windows dice que un .csv es Excel).
export function outboundMime(mime: string, filename: string): string {
  return mime.startsWith('image/') ? mime : (documentType(mime, filename)?.mime ?? mime)
}

// Contenido que se guarda en messages.content. Imagen sin texto = marcador
// "[image]" (el chat muestra solo la foto); documento = "[Documento: x.pdf]"
// como los entrantes, con el texto del agente en la linea siguiente.
export function outboundMediaContent(kind: OutboundMediaKind, filename: string, caption: string): string {
  if (kind === 'image') return caption || '[image]'
  const doc = `[Documento: ${filename}]`
  return caption ? `${doc}\n${caption}` : doc
}

// Para el chat: separa "[Documento: x.pdf]\ntexto" en nombre y texto.
export function parseDocumentContent(content: string): { filename: string; caption: string } | null {
  const m = /^\[Documento: ([^\]\n]+)\](?:\n([\s\S]*))?$/.exec(content)
  return m ? { filename: m[1], caption: m[2] ?? '' } : null
}
