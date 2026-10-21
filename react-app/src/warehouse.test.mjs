import assert from 'node:assert/strict'
import {
  enforceMinDistance, relaxOffset, avoidRacks, routeFrom,
  HARD, RACKS, RACK_HX, RACK_HZ, ROBOT_R, LANES, CORRIDORS,
} from './warehouse.js'

const DT = 1 / 60

const mk = (x, z) => ({ position: { x, z }, base: { x, z }, userData: { off: { x: 0, z: 0 } } })

// mirrors the real frame order in initWarehouse's tick()
function simulate(robots, frames = 600) {
  for (let f = 0; f < frames; f++) {
    for (const r of robots) {
      relaxOffset(r.userData, DT)
      r.position.x = r.base.x + r.userData.off.x
      r.position.z = r.base.z + r.userData.off.z
    }
    enforceMinDistance(robots)
  }
}

const minGap = robots => {
  let m = Infinity
  for (let i = 0; i < robots.length; i++)
    for (let j = i + 1; j < robots.length; j++) {
      const dx = robots[i].position.x - robots[j].position.x
      const dz = robots[i].position.z - robots[j].position.z
      m = Math.min(m, Math.hypot(dx, dz))
    }
  return m
}

const TOL = 0.02

// worst case: all 24 robots dispatched to the exact same coordinate must clear
{
  const all = Array.from({ length: 24 }, () => mk(0, 0))
  simulate(all)
  const gap = minGap(all)
  assert.ok(Number.isFinite(gap), `gap went non-finite: ${gap}`)
  assert.ok(gap >= HARD - TOL, `24-robot stack only reached ${gap.toFixed(3)}, want >= ${HARD}`)
}

// robots already far apart must not be nudged at all
{
  const spread = [mk(0, 0), mk(HARD * 3, 0)]
  simulate(spread, 120)
  for (const r of spread)
    assert.ok(Math.hypot(r.userData.off.x, r.userData.off.z) < 1e-9, 'distant robots should get no avoidance offset')
}

// offsets must stay bounded so AMRs never drift off the warehouse floor
{
  const crowd = Array.from({ length: 12 }, (_, i) => mk(0, i * 0.02))
  simulate(crowd)
  for (const r of crowd) {
    const m = Math.hypot(r.userData.off.x, r.userData.off.z)
    assert.ok(Number.isFinite(m) && m < 4, `offset ran away to ${m}`)
  }
}

// how far a point intrudes into the nearest rack (<= 0 means clear)
const rackIntrusion = (x, z) => {
  let worst = -Infinity
  for (const k of RACKS) {
    const ox = RACK_HX + ROBOT_R - Math.abs(x - k.x)
    const oz = RACK_HZ + ROBOT_R - Math.abs(z - k.z)
    worst = Math.max(worst, Math.min(ox, oz))
  }
  return worst
}

// the aisles and corridors themselves must be clear of racks
{
  for (const x of LANES)
    for (let z = -14; z <= 14; z += 0.1)
      assert.ok(rackIntrusion(x, z) <= 0, `aisle x=${x} is blocked at z=${z.toFixed(1)}`)
  for (const z of CORRIDORS)
    for (let x = -14; x <= 14; x += 0.1)
      assert.ok(rackIntrusion(x, z) <= 0, `corridor z=${z} is blocked at x=${x.toFixed(1)}`)
}

// generated routes must be axis-aligned and never cross a rack, sampled along every segment
{
  let seed = 1
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  for (let n = 0; n < 400; n++) {
    const startLane = LANES[Math.floor(rnd() * LANES.length)]
    const path = routeFrom(startLane, (rnd() * 26) - 13, rnd)
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1]
      const movedX = Math.abs(b.x - a.x) > 1e-9, movedZ = Math.abs(b.z - a.z) > 1e-9
      assert.ok(!(movedX && movedZ), `segment ${i} is diagonal: (${a.x},${a.z})->(${b.x},${b.z})`)
      for (let s = 0; s <= 1; s += 0.02) {
        const x = a.x + (b.x - a.x) * s, z = a.z + (b.z - a.z) * s
        assert.ok(rackIntrusion(x, z) <= 0,
          `route enters a rack at (${x.toFixed(2)}, ${z.toFixed(2)}) on segment ${i}`)
      }
    }
  }
}

// avoidRacks must eject a robot shoved inside a shelf, and leave a clear one alone
{
  const inside = { position: { x: RACKS[0].x, z: RACKS[0].z }, userData: { off: { x: 0, z: 0 } } }
  avoidRacks([inside])
  assert.ok(rackIntrusion(inside.position.x, inside.position.z) <= 1e-9,
    `robot still inside rack at (${inside.position.x.toFixed(2)}, ${inside.position.z.toFixed(2)})`)

  const clear = { position: { x: LANES[2], z: CORRIDORS[0] }, userData: { off: { x: 0, z: 0 } } }
  avoidRacks([clear])
  assert.equal(clear.userData.off.x, 0, 'clear robot should not be nudged')
  assert.equal(clear.userData.off.z, 0, 'clear robot should not be nudged')
}

// crowd avoidance must not shove anyone into a shelf: racks win, every frame
{
  const jam = Array.from({ length: 10 }, (_, i) => ({
    position: { x: LANES[2], z: CORRIDORS[0] + i * 0.05 },
    base: { x: LANES[2], z: CORRIDORS[0] + i * 0.05 },
    userData: { off: { x: 0, z: 0 } },
  }))
  for (let f = 0; f < 900; f++) {
    for (const r of jam) {
      relaxOffset(r.userData, DT)
      r.position.x = r.base.x + r.userData.off.x
      r.position.z = r.base.z + r.userData.off.z
    }
    enforceMinDistance(jam)
    avoidRacks(jam)
    for (const r of jam)
      assert.ok(rackIntrusion(r.position.x, r.position.z) <= 1e-9,
        `frame ${f}: jammed robot pushed into a rack at (${r.position.x.toFixed(2)}, ${r.position.z.toFixed(2)})`)
  }
}

console.log('warehouse separation + rack avoidance: all checks passed')
