import assert from 'node:assert/strict'
import {
  allocate, scanTarget, granted, cablePath,
  BAYS, PLATES, BAY_KW, SITE_LIMIT_KW, SCAN_DWELL,
} from './parking.js'

// ANPR is the gate: no permit, no session, however much supply is spare
assert.ok(granted(PLATES[0]), 'a permitted plate was refused')
assert.ok(!granted(PLATES[4]), 'an unlisted plate was let through')
assert.ok(!granted(null), 'an empty bay has no plate to permit')

// the allocator sees a refused bay as an empty one
const permitted = BAYS.map((soc, i) => (granted(PLATES[i]) ? soc : null))
const managed = allocate(permitted)
assert.equal(managed.reduce((a, b) => a + b, 0), SITE_LIMIT_KW, 'balanced draw missed the site limit')
assert.equal(managed[3], 0, 'empty bay was handed power')
assert.equal(managed[4], 0, 'refused plate was handed power')
// bay 2 is the flattest pack, so it must be fed before the fuller ones
assert.equal(managed[2], BAY_KW, 'lowest state of charge was not served first')
assert.equal(managed[1], 0, 'the fuller pack jumped the queue')

// unmanaged: every permitted car draws, and the site sails past its limit
const loose = allocate(permitted, Infinity)
assert.equal(loose.reduce((a, b) => a + b, 0), 3 * BAY_KW)
assert.ok(loose.reduce((a, b) => a + b, 0) > SITE_LIMIT_KW, 'unmanaged draw should breach the limit')
assert.equal(loose[4], 0, 'unmanaged still cannot charge a refused plate')

// a full pack releases its slot rather than sitting on it
assert.deepEqual(allocate([100, 90, null]), [0, BAY_KW, 0])
assert.deepEqual(allocate([]), [])

/* The camera sweeps occupied bays only, in order, and wraps back to the start. */
const seen = [0, 1, 2, 3, 4, 5].map(n => scanTarget(n * SCAN_DWELL + 0.1, PLATES))
assert.deepEqual(seen, [0, 1, 2, 4, 0, 1], 'scan skipped the empty bay or lost its place')
assert.equal(scanTarget(SCAN_DWELL * 0.99, PLATES), 0, 'the read moved on mid-dwell')
assert.equal(scanTarget(5, [null, null]), -1, 'nothing parked, nothing to read')

// cables stay above the deck and inside the bay they belong to
for (const x of [-5.2, 0, 5.2]) {
  const [nozzle, mid, end] = cablePath(x)
  for (const p of [nozzle, mid, end]) {
    assert.ok(p.every(Number.isFinite), `bay ${x}: non-finite control point`)
    assert.ok(p[1] > 0.1, `bay ${x}: cable dips into the deck at y=${p[1]}`)
    assert.ok(Math.abs(p[0] - x) < 1.4, `bay ${x}: cable strays into the next bay`)
  }
  assert.ok(mid[1] < Math.min(nozzle[1], end[1]), `bay ${x}: cable sags upward`)
}

console.log('parking allocation, ANPR gating and cable path: all checks passed')
