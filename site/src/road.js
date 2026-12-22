// The drive on the fleet page. Distances are in scene units (1 unit = --u in styles.css), measured at the truck.

export const END = 900
export const QUARRY = 170
export const FUEL_DEPOT = 370
export const TUNNEL = [580, 800]
const UPLOADED = 875 // the stored readings have all been sent by here
const PER_UNIT = 1.5 // readings recorded per unit driven

// Scroll progress to distance. Equal distances are stops; the truck pulls away and brakes smoothly between them.
const KEYS = [[0, 0], [0.26, QUARRY], [0.34, QUARRY], [0.43, FUEL_DEPOT], [0.5, FUEL_DEPOT], [0.86, END], [1, END]]

export function driveAt(p) {
  const x = Math.min(1, Math.max(0, p))
  const i = Math.max(1, KEYS.findIndex(([k]) => k >= x))
  const [p0, d0] = KEYS[i - 1], [p1, d1] = KEYS[i]
  const f = (x - p0) / (p1 - p0)
  const d = d0 + (d1 - d0) * f * f * (3 - 2 * f)
  const [a, b] = TUNNEL
  const inTunnel = d > a && d < b
  const sent = Math.min(1, Math.max(0, (d - b) / (UPLOADED - b))) // share of the backlog uploaded
  return {
    d, inTunnel, sent,
    speed: d1 === d0 ? 0 : Math.round(240 * f * (1 - f)), // km/h, 60 at mid-leg
    stored: Math.round((Math.min(b, Math.max(a, d)) - a) * PER_UNIT * (1 - sent)),
    fuel: Math.round(14 - (5 * d) / END), // %
  }
}

// Where each caption starts: the headline, then `story` in content.js.
export const CHAPTERS = [0, 0.07, 0.23, 0.4, 0.655, 0.762, 0.86]
export const chapterAt = (p) => CHAPTERS.findLastIndex((c) => p >= c)
