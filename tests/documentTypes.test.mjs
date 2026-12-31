// Documentos de WhatsApp que se guardan. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DOCUMENT_MIMES, documentType, matchesType } from '../lib/whatsapp/documentTypes.ts'

const bytes = (...b) => Uint8Array.from(b)

test('Word, Excel y PDF se guardan; html, svg y desconocidos no', () => {
  assert.equal(documentType(undefined, 'TOUR GUIADO CATARATA LA FORTUNA (1).docx')?.ext, 'docx')
  assert.equal(documentType('application/vnd.ms-excel', 'sin extension')?.ext, 'xls')
  assert.equal(documentType('application/pdf; x=1', undefined)?.ext, 'pdf')
  for (const name of ['x.html', 'x.svg', 'x.exe', 'x.constructor', undefined]) assert.equal(documentType('text/html', name), null)
})

test('el contenido tiene que ser del tipo que dice el nombre', () => {
  const docx = documentType(undefined, 'a.docx')
  assert.equal(matchesType(bytes(0x50, 0x4b, 0x03, 0x04, 1), docx), true)
  assert.equal(matchesType(bytes(0x3c, 0x68, 0x74, 0x6d), docx), false)
  assert.equal(matchesType(bytes(), docx), false)
  // Word con contraseña: contenedor OLE aunque el nombre diga .docx.
  assert.equal(matchesType(bytes(0xd0, 0xcf, 0x11, 0xe0), docx), true)
  assert.equal(matchesType(bytes(0x50, 0x4b, 0x03, 0x04), documentType(undefined, 'a.pdf')), false)
})

test('el bucket acepta todos los tipos que guardamos', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261231020000_chat_media_documents.sql', import.meta.url), 'utf8')
  for (const mime of DOCUMENT_MIMES) assert.ok(sql.includes(`'${mime}'`), mime)
})

test('el tope de documentos es el mismo en el codigo y en el bucket', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const mb = Number(/MAX_DOCUMENT_BYTES = (\d+) \* 1024 \* 1024/.exec(read('../lib/whatsapp/media.ts'))[1])
  assert.ok(read('../supabase/migrations/20261231040000_chat_media_50mb.sql').includes(`file_size_limit = ${mb * 1024 * 1024} `))
})
