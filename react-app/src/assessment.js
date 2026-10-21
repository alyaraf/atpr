/* Illustrative vendor assessment for the Engineering & Consultancy page.

   Every rating below is invented and fixed; only the weights move. Ratings run
   0-5 where 5 is always the most favourable outcome for the operator, including
   on the criteria that are costs - "Vendor lock-in 5" means easiest to leave.
   Keeping one direction means the arithmetic never flips sign, and the scale
   note is stated on the page rather than left implicit. */

export const LEVELS = ['Ignore', 'Low', 'Normal', 'High', 'Critical']
export const MAX = 5

export const CRITERIA = [
  { id: 'fit', name: 'Operational fit', scale: '5 = closest to how the site already runs', w: 3 },
  { id: 'integ', name: 'Integration effort', scale: '5 = least integration work to reach production', w: 2 },
  { id: 'lock', name: 'Vendor lock-in', scale: '5 = easiest to leave without a rebuild', w: 2 },
  { id: 'risk', name: 'Deployment risk', scale: '5 = least disruption to a live operation', w: 3 },
  { id: 'maint', name: 'Maintainability', scale: '5 = cheapest to keep running in-house', w: 2 },
  { id: 'cost', name: 'Total cost exposure', scale: '5 = lowest five-year cost exposure', w: 2 },
]

/* Three deliberately different shapes, so no weighting makes one of them
   dominant on every criterion and the trade-off stays real. Each of the three
   can be made to lead: fit favours A, integration and risk favour B, lock-in
   and cost favour C. */
export const VENDORS = [
  {
    id: 'A', name: 'Vendor A',
    profile: 'Matches the process closest, and charges for it in integration work.',
    r: { fit: 5, integ: 2, lock: 3, risk: 2, maint: 3, cost: 3 },
  },
  {
    id: 'B', name: 'Vendor B',
    profile: 'Near drop-in on a proprietary stack that is expensive to leave later.',
    r: { fit: 3, integ: 5, lock: 1, risk: 4, maint: 4, cost: 2 },
  },
  {
    id: 'C', name: 'Vendor C',
    profile: 'Open and cheapest over five years, on the assumption of in-house engineering.',
    r: { fit: 2, integ: 3, lock: 5, risk: 2, maint: 2, cost: 5 },
  },
]

export const DEFAULT_WEIGHTS = Object.fromEntries(CRITERIA.map(c => [c.id, c.w]))
export const pct = n => Math.round(n * 10) / 10
const nameOf = id => VENDORS.find(v => v.id === id).name

/* Weighted sum normalised against a perfect card, so the number stays out of
   100 however many criteria are switched on. */
export function rank(weights) {
  const total = CRITERIA.reduce((s, c) => s + weights[c.id], 0)
  const rows = VENDORS.map(v => {
    const parts = CRITERIA.map(c => ({
      id: c.id, name: c.name, rating: v.r[c.id], weight: weights[c.id],
      points: v.r[c.id] * weights[c.id],
    }))
    const points = parts.reduce((s, p) => s + p.points, 0)
    return { ...v, parts, points, score: total ? (points / (MAX * total)) * 100 : 0 }
  })
  // ties break alphabetically, and the caption says so rather than hiding it
  rows.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
  return { total, rows }
}

// the criterion pulling the top two apart hardest, ignoring any set to Ignore
export function decisive(rows) {
  const [a, b] = rows
  let best = null
  a.parts.forEach((p, i) => {
    if (!p.weight) return
    const diff = p.points - b.parts[i].points
    if (!best || diff > best.diff) best = { i, name: p.name, diff }
  })
  return best
}

/* One caption doing two jobs: why this order, and - when the last move changed
   the leader - which criterion did it. `change` is null on first render. */
export function explain({ rows, total }, change) {
  if (!total) return 'Every criterion is set to Ignore, so there is nothing left to weigh. Put at least one back above zero.'
  const [a, b] = rows
  const d = decisive(rows)
  const gap = pct(a.score - b.score)
  const dir = change && (change.to > change.from ? 'Raising' : change.to < change.from ? 'Lowering' : 'Holding')
  const head = change?.overtook
    ? `${dir} ${change.name} to ${LEVELS[change.to]} put ${a.name} ahead of ${nameOf(change.overtook)}.`
    : gap === 0
      ? `${a.name} and ${b.name} are level on ${pct(a.score)}. The order below breaks that tie alphabetically, not on merit.`
      : `${a.name} leads ${b.name} by ${gap} points.`
  const why = `${d.name} does the most to separate them: ${a.name} rates ${a.parts[d.i].rating}/5 there, ${b.name} rates ${b.parts[d.i].rating}/5.`
  return head + ' ' + why
}
