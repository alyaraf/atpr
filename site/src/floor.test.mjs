import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clock, minuteAt, ARRIVED, SCANNED, ALERT_MIN } from './floor.js'

test('the times match what the page says', () => {
  assert.equal(clock(minuteAt(ARRIVED)), '14:02')
  assert.equal(clock(minuteAt(SCANNED)), '14:11')
  assert.equal(ALERT_MIN - minuteAt(ARRIVED), 3)
  for (let i = 1; i <= 500; i++) assert.ok(minuteAt(i / 500) >= minuteAt((i - 1) / 500))
})
