import assert from 'node:assert/strict'
import * as THREE from 'three'
import { storyAt, routeAt, along, agx, unAgx, SCRIPTS, WORLDS } from './facility.js'

assert.deepEqual(Object.keys(WORLDS).sort(), Object.keys(SCRIPTS).sort(), 'every script has a world and vice versa')

for (const [name, steps] of Object.entries(SCRIPTS)) {
  const n = steps.length
  assert.ok(n >= 2, `${name}: needs two chapters to blend between`)

  // entering and leaving: camera pulled back and up from the end shots, still aimed at them
  let s = storyAt(name, -0.5)
  assert.ok(Object.values(s.layers).every(v => v === 0), `${name}: blank on entry`)
  assert.deepEqual(s.look, steps[0].shot[1])
  assert.ok(s.pos[1] > steps[0].shot[0][1], `${name}: enters from above`)
  s = storyAt(name, n + 0.5)
  assert.deepEqual(s.look, steps[n - 1].shot[1])
  assert.ok(s.pos[1] > steps[n - 1].shot[0][1], `${name}: leaves upward`)

  // each chapter centre holds exactly its own shot and layers
  steps.forEach((step, c) => {
    s = storyAt(name, c + 0.5)
    assert.equal(s.chapter, c)
    assert.deepEqual([s.pos, s.look], step.shot, `${name} chapter ${c} shot`)
    for (const [L, v] of Object.entries(s.layers)) assert.equal(v, step.on.split(' ').includes(L) ? 1 : 0, `${name} chapter ${c} ${L}`)
  })

  // the world builds and runs through the whole scroll without WebGL
  const C = { A: new THREE.Color('#17675f'), BG: new THREE.Color('#fbfaf3') }
  const scene = new THREE.Scene(), update = WORLDS[name](scene, C)
  for (let f = 0; f <= 80; f++) {
    const k = -0.5 + (f / 80) * (n + 1), { layers } = storyAt(name, k)
    for (const L of steps.flatMap(st => st.on.split(' '))) assert.ok(L in layers, `${name}: layer ${L} reaches the world`)
    update(layers, f * 997, 1 / 60, k)
  }
  scene.traverse(o => {
    for (const a of Object.values(o.geometry?.attributes ?? {})) assert.ok(!a.array.some(Number.isNaN), `${name}: NaN in a geometry`)
    assert.ok(!Number.isNaN(o.position.x + o.position.y + o.position.z), `${name}: NaN position`)
  })
}

// AMR-07 ends its job docked in charging bay 2, facing the charger
const end = routeAt(9)
assert.deepEqual([end.x, end.z], [9, -8.2])
assert.ok(Math.abs(Math.cos(end.heading) + 1) < 1e-9)
assert.ok([0, 0.45, 1.2, 2].every(k => !Number.isNaN(routeAt(k).heading)))
// a route that starts parked faces the way it will leave
assert.equal(along([[0, 7, 4], [3, 7, 4], [3.6, 30, 4]], 1).heading, Math.PI / 2)

// halfway between chapter centres: a layer turning on is half drawn
assert.equal(storyAt('home', 1).layers.power, 0.5)
// fog and clear go through AgX, so their input must come back out as the page background
const page = new THREE.Color('#fbfaf3').toArray()
agx(unAgx(page, 1.6), 1.6).forEach((v, i) => assert.ok(Math.abs(v - page[i]) < 1e-6, 'unAgx inverts AgX'))

console.log('facility ok')
