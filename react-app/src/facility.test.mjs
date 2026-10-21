import assert from 'node:assert/strict'
import { storyState, CHAPTERS } from './facility.js'

// entering: nothing drawn yet, camera on the first shot
let s = storyState(-0.5)
assert.deepEqual(s.reveal, [0, 0, 0, 0]); assert.equal(s.i, 0); assert.equal(s.blend, 0); assert.equal(s.chapter, 0)

// each chapter centre holds its own shot exactly and has its layer fully drawn
for (let c = 0; c < CHAPTERS; c++) {
  s = storyState(c + 0.5)
  const shot = c === CHAPTERS - 1 ? [c - 1, 1] : [c, 0]
  assert.deepEqual([s.i, s.blend], shot, `chapter ${c} shot`)
  assert.equal(s.chapter, c)
  s.reveal.forEach((r, j) => assert.equal(r, j <= c ? 1 : 0, `chapter ${c} layer ${j}`))
}

// halfway between centres: next layer half drawn, camera mid-move
s = storyState(1)
assert.equal(s.reveal[1], 0.5); assert.equal(s.blend, 0.5)
console.log('facility ok')
