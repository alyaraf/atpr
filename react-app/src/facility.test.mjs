import assert from 'node:assert/strict'
import { storyAt, SCRIPTS } from './facility.js'

for (const [name, steps] of Object.entries(SCRIPTS)) {
  const n = steps.length
  assert.ok(n >= 2, `${name}: needs two chapters to blend between`)

  // entering: everything faded out, camera on the first shot
  let s = storyAt(name, -0.5)
  assert.ok(Object.values(s.layers).every(v => v === 0), `${name}: blank on entry`)
  assert.deepEqual(s.pos, steps[0].shot[0])

  // each chapter centre holds exactly its own shot and layers
  steps.forEach((step, c) => {
    s = storyAt(name, c + 0.5)
    assert.equal(s.chapter, c)
    assert.deepEqual([s.pos, s.look], step.shot, `${name} chapter ${c} shot`)
    for (const [L, v] of Object.entries(s.layers)) assert.equal(v, step.on.split(' ').includes(L) ? 1 : 0, `${name} chapter ${c} ${L}`)
  })
}

// halfway between chapter centres: a layer turning on is half drawn
assert.equal(storyAt('home', 1).layers.power, 0.5)
console.log('facility ok')
