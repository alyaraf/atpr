import { useState, useRef, useMemo, useEffect } from 'react'
import { CRITERIA, VENDORS, LEVELS, MAX, DEFAULT_WEIGHTS, rank, explain, pct } from '../assessment.js'

/* The one visual on the Engineering & Consultancy page. Vendor selection and
   feasibility are what that service sells and the hardest things to describe in
   a card, so this shows the method being worked rather than asserting it. */

const FLAG = 'Illustrative — not a vendor recommendation'

/* Six segment shades: one accent stepped down, so the stacked track stays
   readable without introducing a second hue into the palette. */
const shade = i => 1 - i * 0.13

const ASSUMPTIONS = [
  'Ratings are invented for this example and held fixed. Only the weights move.',
  'Every criterion is scored 0–5, where 5 is the most favourable outcome for the operator — including the ones that are costs.',
  'Score = Σ(rating × weight) ÷ (5 × Σweight), read out of 100.',
  'Nothing sits behind these numbers: no quotes, no site survey, no reference calls. A real assessment carries all three.',
]

export default function Assessment() {
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS)
  const [change, setChange] = useState(null)
  const [lit, setLit] = useState(null)
  const leader = useRef(rank(DEFAULT_WEIGHTS).rows[0].id)

  const result = useMemo(() => rank(weights), [weights])
  const { total, rows } = result
  // the leaderboard reorders; the evidence table below it must not, or the
  // columns swap under the reader mid-comparison
  const cols = useMemo(() => VENDORS.map(v => rows.find(r => r.id === v.id)), [rows])

  /* Chrome scrubs whichever range sits under the pointer on a wheel event, so
     scrolling past this panel silently rewrites the weights. React attaches
     onWheel passively, so the block has to be a native listener - and it has to
     move the page itself, since preventDefault stops the scroll as well. */
  const panel = useRef(null)
  useEffect(() => {
    const el = panel.current
    const stop = e => {
      if (!e.target.classList.contains('va-range')) return
      e.preventDefault()
      scrollBy({ top: e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY })
    }
    el.addEventListener('wheel', stop, { passive: false })
    return () => el.removeEventListener('wheel', stop)
  }, [])

  /* The caption needs to know what the visitor just did, not only the state it
     landed in, so the move is recorded here rather than derived in render. */
  const move = (next, meta) => {
    const now = rank(next).rows[0].id
    setChange(meta && { ...meta, overtook: now === leader.current ? null : leader.current })
    leader.current = now
    setWeights(next)
  }
  const set = (c, to) => move({ ...weights, [c.id]: to }, { name: c.name, from: weights[c.id], to })
  const reset = () => move(DEFAULT_WEIGHTS, null)

  const dim = lit ? ' dim' : ''

  return (
    <div className="va">
      <div className="va-stamp"><span>{FLAG}</span></div>

      <div className="va-grid">
        <div className="va-controls" ref={panel}>
          <div className="va-phead">
            <b>Priorities</b>
            <button
              className="va-reset"
              onClick={reset}
              disabled={CRITERIA.every(c => weights[c.id] === DEFAULT_WEIGHTS[c.id])}
            >Reset</button>
          </div>
          <p className="va-pnote">Set what this operation actually cares about. Everything below recalculates as you move.</p>

          {/* one shared tick list: five stops, so the control reads as discrete */}
          <datalist id="va-levels">{LEVELS.map((l, i) => <option key={l} value={i} label={l} />)}</datalist>

          {CRITERIA.map((c, i) => (
            <div
              key={c.id}
              className={'va-crit' + (lit === c.id ? ' lit' : '')}
              onMouseEnter={() => setLit(c.id)}
              onMouseLeave={() => setLit(null)}
            >
              <label className="va-clabel" htmlFor={'w-' + c.id}>
                <i className="va-sw" style={{ opacity: shade(i) }} aria-hidden="true" />
                <span className="va-cname">{c.name}</span>
                <span className="va-clevel">{LEVELS[weights[c.id]]}</span>
              </label>
              <input
                id={'w-' + c.id}
                className="va-range"
                type="range"
                list="va-levels"
                min="0" max="4" step="1"
                value={weights[c.id]}
                aria-valuetext={LEVELS[weights[c.id]]}
                aria-describedby={'s-' + c.id}
                onFocus={() => setLit(c.id)}
                onBlur={() => setLit(null)}
                onChange={e => set(c, +e.target.value)}
              />
              <span className="va-cscale" id={'s-' + c.id}>{c.scale}</span>
            </div>
          ))}
        </div>

        <div className="va-results">
          <div className="va-phead">
            <b>Weighted result</b>
            <span className="va-flag">{FLAG}</span>
          </div>

          {total === 0
            ? <p className="va-empty">Every criterion is set to Ignore. With no weights there is nothing to score.</p>
            : rows.map((v, i) => (
              <div className={'va-row' + (i === 0 ? ' lead' : '')} key={v.id}>
                <div className="va-rhead">
                  <span className="va-rank">{String(i + 1).padStart(2, '0')}</span>
                  <span className="va-vname">{v.name}</span>
                  <span className="va-score">{pct(v.score).toFixed(1)}<small>/100</small></span>
                </div>
                {/* the track is the score: each segment is one criterion's share
                    of it, so the bar carries the trade-off and not just a total */}
                <div className={'va-track' + dim} aria-hidden="true">
                  {v.parts.map((p, j) => p.points > 0 && (
                    <i
                      key={p.id}
                      className={lit === p.id ? 'on' : undefined}
                      style={{ width: (p.points / (MAX * total)) * 100 + '%', opacity: shade(j) }}
                    />
                  ))}
                </div>
                <p className="va-profile">{v.profile}</p>
              </div>
            ))}

          <p className="va-caption" role="status">{explain(result, change)}</p>
        </div>
      </div>

      {/* The table is the accessible form of the same data: raw ratings without
          the weighting applied, so a reader can disagree with the weights and
          still read the evidence. */}
      <details className="service-disclosure assessment-evidence">
      <summary>Inspect the ratings, calculation and assumptions</summary>
      <div className="va-tablewrap">
        <table className="va-table">
          <caption>Ratings held fixed; the weight column is what you are moving. {FLAG}.</caption>
          <thead>
            <tr>
              <th scope="col">Criterion</th>
              <th scope="col">Weight</th>
              {cols.map(v => <th scope="col" key={v.id}>{v.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {CRITERIA.map((c, i) => (
              <tr key={c.id} className={(lit === c.id ? 'lit' : '') + (weights[c.id] === 0 ? ' off' : '')}>
                <th scope="row">
                  <i className="va-sw" style={{ opacity: shade(i) }} aria-hidden="true" />
                  <span>{c.name}</span>
                  <small>{c.scale}</small>
                </th>
                <td data-h="Weight">
                  <span className="va-wt">{LEVELS[weights[c.id]]}</span>
                  <span className="va-mul">&times;{weights[c.id]}</span>
                </td>
                {cols.map(v => {
                  const p = v.parts.find(x => x.id === c.id)
                  return (
                    <td data-h={v.name} key={v.id}>
                      <span className="va-dots" aria-hidden="true">
                        {Array.from({ length: MAX }, (_, k) => <i key={k} className={k < p.rating ? 'on' : undefined} />)}
                      </span>
                      <span className="va-rate">{p.rating}/5</span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Weighted points</th>
              <td data-h="Weight">&Sigma; {total}</td>
              {cols.map(v => (
                <td data-h={v.name} key={v.id}>
                  <b>{v.points}</b> <span className="va-mul">of {MAX * total}</span>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="va-assume">
        <div className="va-slabel">Assumptions on the record</div>
        <ul>{ASSUMPTIONS.map(a => <li key={a}>{a}</li>)}</ul>
      </div>
      </details>
    </div>
  )
}
