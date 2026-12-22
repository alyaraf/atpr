// The clock behind the robots page's order log (components/endings.jsx): one trip by AMR-07, as shares of the trip and minutes.

export const PICKED = [0.3, 0.335] // the tote moves from the stand to the robot
export const STOPPED = [0.385, 0.435] // held up behind BX-12
export const ARRIVED = 0.52 // AMR-07 stops at station 3
export const SCANNED = 0.66 // station 3 scans the tote
export const UNPLUGGED = 0.76, DOCKED = 0.85 // the drive to the charger
export const ALERT_MIN = 5 // the shift lead hears about it, three minutes after the robot arrived

// Minutes after 14:00
const TIME = [[0, -10], [0.21, -6], [ARRIVED, 2], [SCANNED, 11], [DOCKED, 16], [1, 20]]
export function minuteAt(p) {
  const i = Math.max(1, TIME.findIndex(([k]) => k >= p))
  const [p0, m0] = TIME[i - 1], [p1, m1] = TIME[i]
  const t = (p - p0) / (p1 - p0)
  return m0 * (1 - t) + m1 * t
}
export const clock = (m) => { const t = 840 + Math.floor(m + 1e-6); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
