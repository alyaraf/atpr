import assert from 'node:assert/strict'
import { CRITERIA, VENDORS, DEFAULT_WEIGHTS, MAX, rank, decisive, explain } from './assessment.js'

const all = level => Object.fromEntries(CRITERIA.map(c => [c.id, level]))
const focus = (id, level) => Object.fromEntries(CRITERIA.map(c => [c.id, c.id === id ? level : 2]))

// ratings stay on the stated 0-5 scale, or the normalisation is meaningless
for (const v of VENDORS)
  for (const c of CRITERIA)
    assert.ok(Number.isInteger(v.r[c.id]) && v.r[c.id] >= 0 && v.r[c.id] <= MAX, `${v.id}/${c.id} off scale`)

// nobody wins on everything: each vendor is beaten somewhere, or the tool has no trade-off to show
for (const v of VENDORS)
  assert.ok(VENDORS.some(o => o !== v && CRITERIA.some(c => o.r[c.id] > v.r[c.id])), `${v.id} is never beaten`)

// the default state has to tell a story on load: a leader, and a real gap behind it
const base = rank(DEFAULT_WEIGHTS)
assert.equal(base.rows[0].id, 'B', 'default leader moved')
assert.ok(base.rows[0].score > base.rows[1].score, 'default state is a tie')
assert.ok(base.rows.every(r => r.score > 0 && r.score <= 100), 'score left 0-100')

// every criterion must be able to move the result, or its control is decoration
for (const c of CRITERIA) {
  const lo = rank(focus(c.id, 0)).rows.map(r => r.id).join('')
  const hi = rank(focus(c.id, 4)).rows.map(r => r.id).join('')
  assert.notEqual(lo, hi, `${c.id} changes nothing between Ignore and Critical`)
}

// each of the three can lead, so no weighting is a foregone conclusion
const leaders = new Set(CRITERIA.flatMap(c => [0, 4].map(w => rank(focus(c.id, w)).rows[0].id)))
assert.deepEqual([...leaders].sort(), ['A', 'B', 'C'], 'some vendor can never lead')

// contributions are the score: the stacked track has to add up to the bar it fills
for (const r of base.rows)
  assert.ok(Math.abs(r.parts.reduce((s, p) => s + p.points, 0) / (MAX * base.total) * 100 - r.score) < 1e-9,
    `${r.id}: segments do not sum to the score`)

// all-Ignore must not divide by zero, and must say so instead of showing 0.0
const none = rank(all(0))
assert.equal(none.total, 0)
assert.ok(none.rows.every(r => r.score === 0), 'zero weights produced a score')
assert.match(explain(none, null), /nothing left to weigh/)

// a criterion set to Ignore cannot be the reason the top two differ
const ignored = rank(focus('cost', 0))
assert.notEqual(decisive(ignored.rows).name, 'Total cost exposure', 'an ignored criterion was called decisive')

// the flip caption names the criterion that caused it, not just the new leader
const flip = rank(focus('lock', 4))
assert.notEqual(flip.rows[0].id, base.rows[0].id, 'lock-in at Critical no longer flips the leader')
const caption = explain(flip, { name: 'Vendor lock-in', from: 2, to: 4, overtook: base.rows[0].id })
assert.match(caption, /Raising Vendor lock-in to Critical/)
assert.match(caption, /ahead of Vendor B/)

console.log('vendor assessment: all checks passed')
