import { useState, useRef, useLayoutEffect } from 'react'

/* ---------- blueprint data ----------
   Zone 1 is what a client already runs. Zone 2 is the architecture and
   integration half of this service. Zone 3 is the other half: the web,
   mobile and ML applications built on top, one per role. The particular
   wiring below is an example, and says so under the diagram. */
const SOURCES = [
  { id: 'erp', name: 'ERP', meta: 'Orders, cost, finance', short: 'ERP', adapter: 'REST' },
  { id: 'wms', name: 'WMS', meta: 'Stock, locations, tasks', short: 'WMS', adapter: 'REST' },
  { id: 'fleet', name: 'Robot fleet APIs', meta: 'Mixed-vendor AMRs', short: 'Fleet', adapter: 'SDK' },
  { id: 'charge', name: 'Charge points', meta: 'Depot charging estate', short: 'Chargers', adapter: 'OCPP' },
  { id: 'third', name: 'Third-party APIs', meta: 'Partner and vendor services', short: 'Partners', adapter: 'REST' },
  { id: 'legacy', name: 'Spreadsheets and legacy services', meta: 'Exports and in-house apps', short: 'Legacy', adapter: 'Bespoke' },
]
const OUTPUTS = [
  { id: 'operator', role: 'Operator', app: 'Android and iOS app', desc: 'The next task, and the state of the machine in front of them.', from: ['wms', 'fleet', 'charge'] },
  { id: 'site', role: 'Site manager', app: 'Web application', desc: 'Whether the shift is on track, and what is holding it up.', from: ['erp', 'wms', 'fleet', 'charge'] },
  { id: 'engineer', role: 'Engineer', app: 'APIs and event log', desc: 'The normalised feed itself, plus whatever failed validation.', from: ['erp', 'wms', 'fleet', 'charge', 'third', 'legacy'] },
  { id: 'business', role: 'Business stakeholder', app: 'Reporting and ML forecasting', desc: 'Cost, demand and throughput modelled on the same numbers.', from: ['erp', 'wms', 'third', 'legacy'] },
]

/* A compact view of the same wiring, for the homepage. Source selection uses
   the full diagram's relationships; no separate claims or illustrative data. */
export function IntegrationOverview() {
  const [selected, setSelected] = useState('fleet')
  const source = SOURCES.find(s => s.id === selected)
  const outputs = OUTPUTS.filter(o => o.from.includes(selected))
  return (
    <figure className="integration-overview" aria-label="Example industrial systems integration">
      <div className="overview-heading"><span>System integration</span><span>Example wiring</span></div>
      <div className="overview-sources" aria-label="Select a source to trace its connections">
        {SOURCES.map(s => <button type="button" key={s.id}
          className={selected === s.id ? 'selected' : ''} aria-pressed={selected === s.id}
          onClick={() => setSelected(s.id)}>
          <span>{s.name}</span><small>{s.adapter}</small>
        </button>)}
      </div>
      <div className="overview-connector" aria-hidden="true"><span>↓</span></div>
      <div className="overview-core"><span>Architecture &amp; integration</span><strong>One shared schema</strong><p>Adapters → Validation → APIs</p></div>
      <div className="overview-connector" aria-hidden="true"><span>↓</span></div>
      <div className="overview-outputs">
        {OUTPUTS.map(o => <div key={o.id} className={o.from.includes(selected) ? 'connected' : ''}>
          <span aria-hidden="true">{o.from.includes(selected) ? '●' : '○'}</span>{o.role}
        </div>)}
      </div>
      <figcaption role="status">{source.name} → {outputs.map(o => o.role.toLowerCase()).join(', ')}.</figcaption>
    </figure>
  )
}
const STAGES = [
  ['Validation', 'Bad or missing values rejected at the boundary, not three systems later.'],
  ['Event handling', 'A change is published once, so every view reacts to the same event.'],
  ['APIs', 'REST, MQTT and WebSocket over the one schema. No dashboard lock-in.'],
]

const DEFAULT = 's:erp'
const list = arr => new Intl.ListFormat('en-GB').format(arr)
/* The blueprint only routes drawn lines in the three-column layout; below this
   width it becomes a vertical sequence and the connector is a CSS spine. */
const WIDE = '(min-width: 861px)'
const curve = (x1, y1, x2, y2) => `M${x1},${y1} C${x1 + (x2 - x1) * .5},${y1} ${x2 - (x2 - x1) * .5},${y2} ${x2},${y2}`

export default function Blueprint() {
  const [hover, setHover] = useState(null)
  const [focus, setFocus] = useState(null)
  const [pinned, setPinned] = useState(DEFAULT)
  const [links, setLinks] = useState([])
  const hostRef = useRef(null)
  const els = useRef({})
  const ref = k => el => { els.current[k] = el }

  /* Line ends come from offsetLeft/offsetTop rather than getBoundingClientRect:
     this section sits inside .reveal and .tilt3d, and layout offsets ignore both
     of those transforms where client rects do not. */
  useLayoutEffect(() => {
    const host = hostRef.current
    const measure = () => {
      if (!matchMedia(WIDE).matches) return setLinks([])
      const box = k => {
        const el = els.current[k]
        if (!el) return null
        let x = 0, y = 0
        for (let n = el; n && n !== host; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop }
        return { x, y, w: el.offsetWidth, h: el.offsetHeight }
      }
      /* Lines stop at the hub's own edge rather than at the element inside it:
         the panel is opaque, so anything past that edge - the travelling signal
         included - would be drawn underneath it. The row inside still sets the
         height a line arrives at, so each source still meets its own adapter. */
      const hub = box('hub')
      if (!hub) return
      const next = []
      for (const s of SOURCES) {
        const a = box('s:' + s.id), b = box('a:' + s.id)
        if (a && b) next.push({ id: s.id, kind: 's', d: curve(a.x + a.w, a.y + a.h / 2, hub.x, b.y + b.h / 2) })
      }
      const api = box('apis')
      if (api) OUTPUTS.forEach((o, i) => {
        const t = box('o:' + o.id)
        if (t) next.push({ id: o.id, kind: 'o', d: curve(hub.x + hub.w, api.y + api.h * (i + 1) / (OUTPUTS.length + 1), t.x, t.y + t.h / 2) })
      })
      setLinks(next)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(host)
    // the display face lands after first paint and moves every row it wraps
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [])

  const sel = hover ?? focus ?? pinned
  const isSrc = sel[0] === 's'
  const id = sel.slice(2)
  const source = SOURCES.find(x => x.id === id)
  const output = OUTPUTS.find(x => x.id === id)
  const srcIds = isSrc ? [id] : output.from
  const outIds = (isSrc ? OUTPUTS.filter(o => o.from.includes(id)) : [output]).map(o => o.id)
  const caption = isSrc
    ? `${source.name} arrives through its ${source.adapter} adapter, is normalised, validated and published, and reaches ${list(outIds.map(o => OUTPUTS.find(x => x.id === o).role))}.`
    /* no article in front of output.app: it is a proper noun half the time
       ("Android and iOS app", "APIs and event log"), so neither a/an nor
       lowercasing it would come out right */
    : `${output.app} for the ${output.role.toLowerCase()}, reading ${list(output.from.map(f => SOURCES.find(x => x.id === f).name))} through the shared layer and nothing direct.`

  // every node behaves the same way; only the key and the lit test differ
  const node = (key, on, extra) => ({
    ref: ref(key),
    type: 'button',
    className: 'bp-node' + (on ? ' on' : '') + (extra || ''),
    'aria-pressed': sel === key,
    onMouseEnter: () => setHover(key),
    onFocus: () => setFocus(key),
    onClick: () => setPinned(key),
  })

  return (
    <div className="bp" ref={hostRef}
      onMouseLeave={() => setHover(null)}
      onBlur={() => setFocus(null)}>
      <div className="bp-flow">
        <svg className="bp-links" aria-hidden="true">
          {links.map(l => (
            <g key={l.kind + l.id} className={'bp-link' + ((l.kind === 's' ? srcIds : outIds).includes(l.id) ? ' on' : '')}>
              <path d={l.d} /><path className="bp-pulse" d={l.d} />
            </g>
          ))}
        </svg>

        <div className="bp-zone">
          <div className="bp-zlabel"><b>What you already run</b></div>
          {SOURCES.map(s => (
            <button key={s.id} {...node('s:' + s.id, srcIds.includes(s.id))}>
              <span className="bp-name">{s.name}</span>
              <span className="bp-meta">{s.meta}</span>
            </button>
          ))}
        </div>

        <div className="bp-zone bp-mid">
          <div className="bp-zlabel"><b>Architecture and integration</b></div>
          <div className="bp-hub" ref={ref('hub')}>
            <div className="bp-stage">
              <div className="bp-slabel">Adapters &middot; one per source</div>
              <div className="bp-adapters">
                {SOURCES.map(s => (
                  <div key={s.id} ref={ref('a:' + s.id)} className={'bp-chip' + (srcIds.includes(s.id) ? ' on' : '')}>
                    <b>{s.short}</b><span>{s.adapter}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bp-stage bp-core">
              <div className="bp-slabel">Normalised schema</div>
              <p>One shape for every source. Everything past this point reads the schema, not the vendor.</p>
            </div>
            {STAGES.map(([t, d], i) => (
              <div className="bp-stage" key={t} ref={i === STAGES.length - 1 ? ref('apis') : undefined}>
                <div className="bp-slabel">{t}</div>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bp-zone">
          <div className="bp-zlabel"><b>What we build on it</b></div>
          {OUTPUTS.map(o => (
            <button key={o.id} {...node('o:' + o.id, outIds.includes(o.id), ' bp-out')}>
              <span className="bp-name">{o.role}</span>
              <span className="bp-meta">{o.app}</span>
              <span className="bp-desc">{o.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="bp-status" role="status">{caption}</p>
      <p className="bp-note">Example wiring. Which systems exist, and who needs which application, is settled during technical design.</p>
    </div>
  )
}
