// Archivos que el equipo manda desde el chat. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createJiti } from 'jiti'

const { outboundAccept, outboundMediaSpec, outboundMime } = await createJiti(import.meta.url).import('../lib/whatsapp/outboundMedia.ts')

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

test('Word y Excel solo con el flag; html y desconocidos nunca', () => {
  assert.equal(outboundMediaSpec(DOCX), null)
  assert.equal(outboundMediaSpec(DOCX, true).ext, 'docx')
  assert.equal(outboundMediaSpec('application/vnd.ms-excel', true).ext, 'xls')
  assert.equal(outboundMediaSpec('application/pdf').ext, 'pdf')
  for (const mime of ['text/html', 'image/svg+xml', 'constructor', '']) assert.equal(outboundMediaSpec(mime, true), null)
  assert.ok(!outboundAccept(false).includes('docx'))
  assert.ok(outboundAccept(true).includes('.docx'))
})

test('el mime sale del nombre si el navegador no lo sabe o lo confunde', () => {
  assert.equal(outboundMime('', 'Cotización.docx'), DOCX)
  // Windows dice que un .csv es Excel.
  assert.equal(outboundMime('application/vnd.ms-excel', 'lista.csv'), 'text/csv')
  assert.equal(outboundMime('image/jpeg', 'foto.png'), 'image/jpeg')
  assert.equal(outboundMime('text/html', 'x.html'), 'text/html')
})

test('el bucket acepta todo lo que se puede mandar', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261231020000_chat_media_documents.sql', import.meta.url), 'utf8')
  const mimes = outboundAccept(true).split(',').filter((a) => !a.startsWith('.'))
  assert.equal(mimes.length, 7)
  for (const mime of mimes) assert.ok(sql.includes(`'${mime}'`), mime)
})
