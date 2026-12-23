// The software page's scene. The same 42 tiles are a depot's buses, then boxes on shelves, an interview, orders and a word.

const SOLD = [205, 231], REPAIR = [212, 224, 238]
const LEFT_OPEN = 217 // repaired and back on route, but the workshop never closed the job
const TRACKER_OFF = 228

export const buses = Array.from({ length: 42 }, (_, i) => {
  const id = 201 + i
  const sold = SOLD.includes(id), repair = REPAIR.includes(id)
  return {
    id, sold, repair,
    ready: !sold && !repair,
    tag: sold ? 'sold' : repair ? 'in repair' : id === LEFT_OPEN ? 'job left open' : id === TRACKER_OFF ? 'tracker off' : '',
    // is it in the count of each of SOURCES, in that order
    seen: [true, !sold && id !== TRACKER_OFF, !sold && !repair && id !== LEFT_OPEN],
  }
})

/** Each system counts something different under the same label, and writes the bus number its own way. */
export const SOURCES = [
  { name: 'Fleet register', counts: 'on the books', label: (id) => `0${id}` },
  { name: 'FLEON', counts: 'reported today', label: (id) => `B-${id}` },
  { name: 'Workshop', counts: 'no open job', label: (id) => `${id}/1` },
].map((s, i) => ({ ...s, total: buses.filter((b) => b.seen[i]).length }))

export const READY = buses.filter((b) => b.ready).length

// Order numbers on the board: the first six wait, the rest are ready. CALLED moves across when its phone buzzes.
export const ORDERS = [118, 119, 120, 121, 122, 123, 112, 113, 115, 116, 117]
export const CALLED = 0

// The box a worker picks: which tile it is, and what the screen says about it.
export const PICK = { tile: 23, place: 'Zone B · Shelf S3', item: 'Pick 2 x SKU-SP-1001', robot: 'R02' }

/** The last word, one tile per square. */
const LETTERS = { Y: '101101010010010', O: '010101101101010', U: '101101101101011', R: '110101110101101', S: '011100010001110' }
export const WORD = [...'YOURS'].flatMap((c, n) => [...LETTERS[c]].flatMap((on, i) => (+on ? [{ x: n * 4 + (i % 3), y: Math.floor(i / 3) }] : [])))
export const WORD_SIZE = [19, 5]

// Scene timing, 0 to 1
export const ZOOM_IN = [0.05, 0.13], OPEN = [0.143, 0.207], MERGE = [0.236, 0.329], CHECK = [0.342, 0.388]
export const TO_SHELVES = [0.426, 0.502], LOAD = [0.518, 0.545], DRIVE = [0.545, 0.58]
export const TO_INTERVIEW = [0.582, 0.658], TALK = [0.641, 0.717]
export const TO_ORDERS = [0.738, 0.806], CALL = [0.835, 0.865]
export const ZOOM_OUT = [0.886, 0.966]

// Where each caption starts: the headline, then `story` in content.js.
export const CHAPTERS = [0, 0.055, 0.236, 0.426, 0.582, 0.738, 0.886]
export const chapterAt = (p) => CHAPTERS.findLastIndex((c) => p >= c)

/** The laptop's frame is passing across the page, so captions step aside. */
export const moving = (p) => [ZOOM_IN, ZOOM_OUT].some(([a, b]) => p > a && p < b - 0.02)
