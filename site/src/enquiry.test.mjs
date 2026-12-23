import test from 'node:test'
import assert from 'node:assert/strict'
import { sheetRow } from './enquiry.js'

test('both forms fill the sheet columns, with nothing undefined', () => {
  const contact = sheetRow({ name: ' Mona  Ali Hassan ', email: 'm@example.com ', message: 'Hello', consent: 'yes', source: 'contact', url: 'x' })
  assert.deepEqual(contact, { first: 'Mona', last: 'Ali Hassan', email: 'm@example.com', phone: '', company: '', website: '', interests: 'Contact form', msg: 'Hello', page: 'x' })
  const fleet = sheetRow({ name: 'Mona', email: 'm@example.com', company: 'Acme', fleet: '11 to 50', region: 'Egypt', vehicle: 'Buses', modules: 'Fuel monitoring', notes: 'Soon', source: 'configurator', url: 'y' })
  assert.equal(fleet.last, '')
  assert.equal(fleet.msg, 'Soon\nFleet size: 11 to 50\nLocation: Egypt\nVehicle: Buses\nModules: Fuel monitoring')
})
