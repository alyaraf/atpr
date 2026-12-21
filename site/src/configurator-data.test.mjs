import { test } from 'node:test'
import assert from 'node:assert/strict'
import { vehicles, modules, plans, fits, calloutText } from './configurator-data.js'

test('every install point is inside its drawing', () => {
  for (const v of vehicles) for (const [k, [x, y]] of Object.entries(v.points)) {
    assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, `${v.id}.${k}`)
  }
})

test('fit rules', () => {
  assert.equal(fits('fuel', 'ebus'), false)
  assert.equal(fits('ev', 'ebus'), true)
  assert.equal(fits('camera', 'trailer'), false)
  assert.equal(fits('cargo', 'trailer'), true)
  assert.equal(fits('hours', 'car'), false)
  assert.equal(fits('tracking', 'trailer'), true)
  assert.equal(fits('nope', 'car'), false)
})

test('every vehicle can take the essentials plan, and every module fits somewhere', () => {
  for (const v of vehicles) assert.ok(plans.essentials.modules.every((m) => fits(m, v.id)), v.id)
  for (const m of modules) assert.ok(vehicles.some((v) => fits(m.id, v.id)), m.id)
})

test('callout text uses the vehicle install location for the telematics unit', () => {
  assert.deepEqual(calloutText('tracking', 'trailer'), { title: 'Telematics unit', where: 'on the front chassis rail' })
  assert.equal(calloutText('camera', 'car').where, 'top of the windscreen')
})
