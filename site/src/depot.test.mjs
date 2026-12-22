import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buses, night, unmanaged, stateAt, timeAt, chapterAt, clock, CHAPTERS, LIMIT, END, FAULT_FIXED } from './depot.js'
import { serviceBySlug } from './content.js'

const i214 = buses.findIndex((b) => b.id === '214')

test('spread charging stays under the site limit, charging on arrival does not', () => {
  assert.ok(night.every((r) => r.load <= LIMIT + 1e-6))
  assert.ok(Math.max(...unmanaged.map((r) => r.load)) > LIMIT)
})

test('every bus reaches its target by 05:40', () => {
  buses.forEach((b, i) => assert.ok(Math.abs(stateAt(END).soc[i] - b.target) < 0.5, b.id))
})

test('bus 214 is plugged in at 0 kW until the charger is restarted', () => {
  const s = stateAt(FAULT_FIXED - 1)
  assert.equal(s.kw[i214], 0)
  assert.equal(s.soc[i214], 31)
  assert.ok(stateAt(FAULT_FIXED).kw[i214] > 0)
})

test('scroll maps to a night that only moves forward', () => {
  assert.equal(clock(timeAt(0)), '18:00')
  assert.equal(clock(timeAt(1)), '05:40')
  for (let p = 0; p < 1; p += 0.01) assert.ok(timeAt(p + 0.01) >= timeAt(p))
})

test('captions line up with what the scene shows', () => {
  const { story } = serviceBySlug['mobility-energy']
  assert.equal(story.length, CHAPTERS.length - 1)
  assert.equal(chapterAt(0), 0)
  assert.equal(chapterAt(1), CHAPTERS.length - 1)
  // both fault captions play before the restart, the next one after it
  assert.ok(timeAt(CHAPTERS[2]) > buses[i214].plug && timeAt(CHAPTERS[4] - 0.02) < FAULT_FIXED)
  assert.ok(timeAt(CHAPTERS[4]) >= FAULT_FIXED)
})
