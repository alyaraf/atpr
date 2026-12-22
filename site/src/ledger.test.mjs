import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buses, SOURCES, READY, ORDERS, CALLED, WORD, WORD_SIZE, CHAPTERS, chapterAt, CHECK, TALK, CALL, ARABIC } from './ledger.js'
import { serviceBySlug } from './content.js'

const { story } = serviceBySlug['software-digital']
const count = (f) => buses.filter(f).length

test('the bus numbers come from the records and match the captions', () => {
  assert.deepEqual(SOURCES.map((s) => s.total), [42, 39, 36])
  assert.equal(42 - count((b) => b.sold) - count((b) => b.repair), READY)
  assert.deepEqual([count((b) => b.sold), count((b) => b.repair)], [2, 3])
  for (const { total } of SOURCES) assert.ok(story[0].text.includes(total))
  assert.ok(story[1].title.includes(READY))
  assert.ok(story[3].text.includes(ORDERS[CALLED]))
})

test('every tile has its own square in the last word', () => {
  assert.equal(WORD.length, buses.length)
  assert.equal(new Set(WORD.map((s) => `${s.x},${s.y}`)).size, WORD.length)
  assert.ok(WORD.every((s) => s.x < WORD_SIZE[0] && s.y < WORD_SIZE[1]))
})

test('captions line up with the scene', () => {
  assert.equal(story.length, CHAPTERS.length - 1)
  assert.equal(chapterAt(1), CHAPTERS.length - 1)
  // each caption is up while its own app is on the screen
  const shows = [[CHECK[1], 2], [TALK[1], 3], [CALL[1], 4], [ARABIC[1], 5]]
  for (const [p, i] of shows) assert.equal(chapterAt(p), i)
})

test('work for a client is not presented as our own product', () => {
  assert.equal(story.filter((c) => c.label === 'Built for a client').length, 1)
  const copy = JSON.stringify(serviceBySlug) + readFileSync(new URL('./components/endings.jsx', import.meta.url), 'utf8')
  assert.ok(!copy.includes('AIWA'), 'the client has not approved being named')
})
