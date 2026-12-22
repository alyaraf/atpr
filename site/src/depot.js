// One simulated night in a six-bus depot, for the scroll scene on the energy page.
// Times are minutes after 18:00.

export const END = 700 // 05:40
export const LIMIT = 180 // site connection, kW
export const FAULT_FIXED = 325 // 23:25, charger 4 is restarted
const PACK = 420 // kWh
const CHARGER = 60 // kW
const STEP = 5

// Bays left to right, back row first. Within the front row the right-hand bay fills first, so nobody drives through a parked bus.
export const buses = [
  { id: '207', charger: 1, plug: 0, start: 28, target: 84 },
  { id: '211', charger: 2, plug: 0, start: 41, target: 90 },
  { id: '209', charger: 3, plug: 0, start: 35, target: 82 },
  { id: '222', charger: 6, plug: 92, start: 24, target: 80 },
  { id: '218', charger: 5, plug: 70, start: 38, target: 88 },
  { id: '214', charger: 4, plug: 50, start: 31, target: 86, chargesFrom: FAULT_FIXED },
]

/** Steps through the night. `spread` shares each bus's need over the time it has left; otherwise every bus takes full power on arrival. */
function simulate(spread) {
  const soc = buses.map((b) => b.start)
  const rows = []
  for (let t = 0; t <= END; t += STEP) {
    let kw = buses.map((b, i) => {
      const from = spread ? b.chargesFrom ?? b.plug : b.plug
      if (t < from || t >= END) return 0
      const need = ((b.target - soc[i]) / 100) * PACK
      return Math.max(0, Math.min(CHARGER, need / ((spread ? END - t : STEP) / 60)))
    })
    const sum = kw.reduce((a, b) => a + b, 0)
    if (spread && sum > LIMIT) kw = kw.map((k) => (k * LIMIT) / sum)
    rows.push({ soc: [...soc], kw, load: kw.reduce((a, b) => a + b, 0) })
    kw.forEach((k, i) => { soc[i] += ((k * STEP) / 60 / PACK) * 100 })
  }
  return rows
}
export const night = simulate(true)
export const unmanaged = simulate(false)

/** Depot state at any minute. Charge is interpolated; power is held for the step, so a dead charger reads exactly 0. */
export function stateAt(t) {
  const x = Math.min(END, Math.max(0, t)) / STEP
  const i = Math.floor(x)
  const a = night[i], b = night[Math.min(i + 1, night.length - 1)]
  return { soc: a.soc.map((s, k) => s + (b.soc[k] - s) * (x - i)), kw: a.kw, load: a.load }
}

export function clock(t) {
  const m = (18 * 60 + Math.floor(t)) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

// Scroll progress (0 to 1) to time: slow around the fault, quick through the small hours, held at 05:40 while bus 214 leaves.
const KEYS = [[0, 0], [0.06, 20], [0.28, 150], [0.36, 305], [0.54, 324], [0.8, 570], [0.92, END], [1, END]]
export function timeAt(p) {
  const x = Math.min(1, Math.max(0, p))
  const i = Math.max(1, KEYS.findIndex(([k]) => k >= x))
  const [p0, t0] = KEYS[i - 1], [p1, t1] = KEYS[i]
  return t0 + ((t1 - t0) * (x - p0)) / (p1 - p0)
}

// Where each caption starts. Same order as `story` in content.js, after the headline.
export const CHAPTERS = [0, 0.09, 0.34, 0.45, 0.56, 0.8]
export const chapterAt = (p) => CHAPTERS.findLastIndex((c) => p >= c)
