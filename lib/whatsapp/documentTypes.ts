// Documentos que llegan por WhatsApp y se guardan para abrirlos desde el chat.
// Pure: sin imports, se testea en tests/documentTypes.test.mjs. La lista tiene
// que coincidir con allowed_mime_types del bucket chat-media. Nunca agregar
// tipos que el navegador ejecute (html, svg): el archivo lo manda un tercero.
interface DocumentType {
  mime: string
  ext: string
}

const OOXML = 'application/vnd.openxmlformats-officedocument'

const TYPES: Record<string, DocumentType> = {
  pdf: { mime: 'application/pdf', ext: 'pdf' },
  docx: { mime: `${OOXML}.wordprocessingml.document`, ext: 'docx' },
  xlsx: { mime: `${OOXML}.spreadsheetml.sheet`, ext: 'xlsx' },
  pptx: { mime: `${OOXML}.presentationml.presentation`, ext: 'pptx' },
  doc: { mime: 'application/msword', ext: 'doc' },
  xls: { mime: 'application/vnd.ms-excel', ext: 'xls' },
  ppt: { mime: 'application/vnd.ms-powerpoint', ext: 'ppt' },
  csv: { mime: 'text/csv', ext: 'csv' },
  txt: { mime: 'text/plain', ext: 'txt' },
  jpg: { mime: 'image/jpeg', ext: 'jpg' },
  jpeg: { mime: 'image/jpeg', ext: 'jpg' },
  png: { mime: 'image/png', ext: 'png' },
}

export const DOCUMENT_MIMES = [...new Set(Object.values(TYPES).map((t) => t.mime))]

// Primeros bytes de cada formato: el nombre y el mime los pone quien lo manda.
const ZIP = [0x50, 0x4b, 0x03, 0x04]
const OLE = [0xd0, 0xcf, 0x11, 0xe0]
const MAGIC: Record<string, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d],
  docx: ZIP,
  xlsx: ZIP,
  pptx: ZIP,
  doc: OLE,
  xls: OLE,
  ppt: OLE,
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
}

// Por la extension y, si no la tiene o no se conoce, por el mime. null = no se guarda.
export function documentType(mime: string | undefined, filename: string | undefined): DocumentType | null {
  const ext = /\.([a-z0-9]{2,5})$/i.exec(filename ?? '')?.[1].toLowerCase()
  if (ext && Object.hasOwn(TYPES, ext)) return TYPES[ext]
  const base = (mime ?? '').split(';')[0].trim().toLowerCase()
  return Object.values(TYPES).find((t) => t.mime === base) ?? null
}

export function matchesType(file: Uint8Array, type: DocumentType): boolean {
  const starts = (magic: number[]) => magic.every((byte, i) => file[i] === byte)
  const magic = MAGIC[type.ext]
  if (!magic) return true
  // Office: uno con contraseña es OLE aunque diga .docx, y un .doc puede ser un
  // .docx renombrado. Se descargan (no se abren en el navegador), valen los dos.
  if (magic === ZIP || magic === OLE) return starts(ZIP) || starts(OLE)
  return starts(magic)
}
