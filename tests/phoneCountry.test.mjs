// Pais por numero. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { countryFlag, phoneCountry } from '../lib/phone/country.ts'

test('codigo de pais con y sin +', () => {
  assert.equal(phoneCountry('+50688889999'), 'CR')
  assert.equal(phoneCountry('50688889999'), 'CR')
  assert.equal(phoneCountry('4915112345678'), 'DE')
})

test('+1 distingue EE. UU. y Canada por codigo de area', () => {
  assert.equal(phoneCountry('14155552671'), 'US')
  assert.equal(phoneCountry('16475550123'), 'CA')
})

test('vacio o basura: null', () => {
  assert.equal(phoneCountry(''), null)
  assert.equal(phoneCountry(null), null)
  assert.equal(phoneCountry('abc'), null)
})

test('bandera', () => {
  assert.equal(countryFlag('CR'), '🇨🇷')
})
