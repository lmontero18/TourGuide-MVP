import test from 'node:test'
import assert from 'node:assert/strict'
import { columnHour, hourColumns, pivotHours } from '../lib/pickups/hours.ts'

const col = (key, label, extra = {}) => ({ key, label, operator: null, slots: ['morning'], ...extra })

test('reconoce columnas que son solo una hora', () => {
  assert.equal(columnHour('Tour 08:00'), '8:00')
  assert.equal(columnHour('13:00'), '13:00')
  assert.equal(columnHour('08:00:00'), '8:00')
  assert.equal(columnHour('Salida de las 2:00 p.m.'), '14:00')
  assert.equal(columnHour('8 AM'), '8:00')
  assert.equal(columnHour('12:00 am'), '0:00')
})

test('una columna con nombre de tour no es una hora', () => {
  for (const label of ['CANOPY 8:00', 'ZIPLINE 7 CABLES', 'Tour 7', 'PEREZOSOS', '25:00', '8 amigos', '']) {
    assert.equal(columnHour(label), null, label)
  }
})

test('solo cambia la revision si todas las columnas son horas propias y distintas', () => {
  assert.deepEqual(hourColumns([col('b', 'Tour 14:00'), col('a', 'Tour 08:00')]), [{ key: 'a', hour: '8:00' }, { key: 'b', hour: '14:00' }])
  assert.equal(hourColumns([col('a', 'Tour 08:00'), col('b', 'CANOPY')]), null)
  assert.equal(hourColumns([col('a', '8:00'), col('b', 'Tour 08:00')]), null)
  assert.equal(hourColumns([col('a', '8:00', { operator: 'Wave' })]), null)
  assert.equal(hourColumns([col('a', '8:00', { slots: ['morning', 'afternoon'] })]), null)
  assert.equal(hourColumns([]), null)
})

test('varios tours en la misma hora, y un tour solo en dos', () => {
  const hours = [{ key: 'a', hour: '8:00' }, { key: 'b', hour: '10:00' }, { key: 'c', hour: '14:00' }]
  const draft = {
    columns: [], hotelCount: 2, sheetCount: 1,
    zones: [{
      key: 'z1',
      times: { a: ['7:35'], b: ['9:35'], c: ['13:35'] },
      hotels: [{ name: 'Casa Luna', own: {} }, { name: 'Tabacón', own: { c: ['13:00'] } }],
    }],
  }
  const { draft: turned, departures } = pivotHours(draft, hours, [
    { tourId: 'zip', keys: new Set(['c', 'a', 'b']) },
    { tourId: 'aves', keys: new Set(['a', 'c']) },
    { tourId: 'parque', keys: new Set() },
  ])
  assert.deepEqual([...departures], [['zip', ['8:00', '10:00', '14:00']], ['aves', ['8:00', '14:00']]])
  assert.deepEqual(turned.zones[0].times, { zip: ['7:35', '9:35', '13:35'], aves: ['7:35', '13:35'] })
  assert.deepEqual(turned.zones[0].hotels[1].own, { zip: [null, null, '13:00'], aves: [null, '13:00'] })
  assert.deepEqual(turned.zones[0].hotels[0].own, {})
})
