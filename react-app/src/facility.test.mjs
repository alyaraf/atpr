import assert from 'node:assert/strict'
import * as THREE from 'three'
import { storyAt, SCRIPTS, WORLDS } from './facility.js'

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
  const C = { A: new THREE.Color('#17675f'), DIM: new THREE.Color('#ddd'), MID: new THREE.Color('#666'), BG: new THREE.Color('#fff'), INK: new THREE.Color('#222') }
  const scene = new THREE.Scene(), update = WORLDS[name](scene, C)
  for (let f = 0; f <= 80; f++) {
    const { layers } = storyAt(name, -0.5 + (f / 80) * (n + 1))
    for (const L of steps.flatMap(st => st.on.split(' '))) assert.ok(L in layers, `${name}: layer ${L} reaches the world`)
    update(layers, f * 997, 1 / 60)
  }
  scene.traverse(o => {
    for (const a of Object.values(o.geometry?.attributes ?? {})) assert.ok(!a.array.some(Number.isNaN), `${name}: NaN in a geometry`)
    assert.ok(!Number.isNaN(o.position.x + o.position.y + o.position.z), `${name}: NaN position`)
  })
}

// halfway between chapter centres: a layer turning on is half drawn
assert.equal(storyAt('home', 1).layers.power, 0.5)
console.log('facility ok')
