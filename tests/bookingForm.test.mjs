// Datos para reservar (flag bookingForm): reemplaza el paso de reservar de siempre.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BOT_LIMITS, botLimitsWithForm } from '../lib/bot/limits.ts'

test('con formulario, el bot puede pedir el correo y no pasa al equipo de una vez', () => {
  const rules = botLimitsWithForm('Fecha:\nCorreo:\n')
  assert.match(rules, /<<<\nFecha:\nCorreo:\n>>>/)
  assert.doesNotMatch(rules, /No pidas correo/)
  assert.match(rules, /No pidas datos de tarjeta/)
  assert.doesNotMatch(rules, /Cuando el cliente quiera reservar, pagar o confirmar/)
})

test('sin formulario, las reglas de siempre no cambian', () => {
  assert.match(BOT_LIMITS, /No pidas correo, datos de tarjeta ni datos de pago\.\n/)
  assert.doesNotMatch(BOT_LIMITS, /DATOS PARA RESERVAR/)
})
