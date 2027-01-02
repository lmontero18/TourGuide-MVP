// Guion de la demo del hero. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { DEMO_CHAPTERS, buildDemoSteps, demoChapterRange, demoStateAt } from '../lib/landing/demoScript.ts'

const person = (name) => ({ name, phone: '+15125550148' })
const t = {
  people: { sofia: person('Sofía'), lucas: person('Lucas'), ana: person('Ana'), diego: person('Diego'), emma: person('Emma'), tomas: person('Tomás') },
  past: [['a', '1', 'x'], ['b', '2', 'y']],
  say: new Proxy({}, { get: (_, key) => `texto de ${String(key)}` }),
  notes: { sofia: {}, sofiaReady: {}, lucas: {} }, language: 'l',
  night: ['n0', 'n1', 'n2'],
  morning: ['m0', 'm1', 'm2'],
  tours: { volcano: 'v', bridges: 'b', waterfall: 'w', nightWalk: 'nw' },
  saturday: 's', tomorrow: 'to', adults4: '4', adults2: '2',
}
const steps = buildDemoSteps(t)

test('los pasos van en orden: un paso fuera de orden correria con espera negativa', () => {
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i].at >= steps[i - 1].at, `paso ${i}`)
})

test('las partes se siguen sin huecos y saltar a una muestra esa parte', () => {
  let next = 0
  for (const chapter of DEMO_CHAPTERS) {
    const { first, last } = demoChapterRange(steps, chapter, t)
    assert.equal(first, next)
    assert.equal(demoStateAt(steps, first, t).chapter, chapter)
    next = last + 1
  }
  assert.equal(next, steps.length)
})

test('hay cuatro consultas abiertas a la vez y el bot las contesta todas', () => {
  const most = Math.max(...steps.map((_, i) => demoStateAt(steps, i, t).chats.filter((c) => c.unread > 0).length))
  assert.ok(most >= 4, `maximo ${most}`)
  const end = demoStateAt(steps, steps.length - 1, t)
  for (const c of end.chats.filter((c) => !c.old)) assert.notEqual(c.messages.at(-1).from, 'client', c.name)
})

test('termina con la venta marcada y nada a medio escribir', () => {
  const end = demoStateAt(steps, steps.length - 1, t)
  const sofia = end.chats.find((c) => c.id === 'sofia')
  assert.deepEqual([sofia.stage, sofia.amount, end.booking, end.draft], ['converted', 260, null, ''])
})
