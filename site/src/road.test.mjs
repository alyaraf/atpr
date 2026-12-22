import { test } from 'node:test'
import assert from 'node:assert/strict'
import { driveAt, chapterAt, CHAPTERS, END, QUARRY, FUEL_DEPOT } from './road.js'
import { serviceBySlug } from './content.js'

test('the truck only drives forward and stops at both sites', () => {
  for (let p = 0; p < 1; p += 0.01) assert.ok(driveAt(p + 0.01).d >= driveAt(p).d)
  assert.deepEqual([driveAt(0.3).d, driveAt(0.3).speed], [QUARRY, 0])
  assert.deepEqual([driveAt(0.46).d, driveAt(0.46).speed], [FUEL_DEPOT, 0])
  assert.equal(driveAt(1).d, END)
})

test('readings pile up in the tunnel and are all sent afterwards', () => {
  assert.equal(driveAt(0.5).stored, 0)
  const inside = driveAt(0.7)
  assert.ok(inside.inTunnel && inside.stored > 0 && inside.sent === 0)
  assert.deepEqual([driveAt(0.86).stored, driveAt(0.86).sent], [0, 1])
})

test('captions line up with the drive', () => {
  const { story, map } = serviceBySlug['fleet-management']
  assert.equal(story.length, CHAPTERS.length - 1)
  assert.equal(chapterAt(1), CHAPTERS.length - 1)
  assert.ok(driveAt(CHAPTERS[4] + 0.02).inTunnel)
  assert.ok(!driveAt(CHAPTERS[5]).inTunnel && driveAt(CHAPTERS[5]).sent < 1)
  // the reading on the map matches the one on the truck
  assert.ok(map.find((m) => m.id === 'TRK-31').text.includes(`${driveAt(1).fuel}%`))
})
