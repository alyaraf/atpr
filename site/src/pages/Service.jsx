import { Link } from 'react-router-dom'
import { useHead, Section } from '../components/Layout.jsx'
import Icon from '../components/Icon.jsx'
import Drawing from '../components/Drawing.jsx'
import WarehouseView from '../components/WarehouseView.jsx'
import { Cta } from './Home.jsx'

const DISPATCH = [
  { text: 'Hydraulic faults', reading: 'EXC-12 · hydraulic pressure low' },
  { text: 'Overheating', reading: 'TNK-04 · coolant 104 °C' },
  { text: 'Low fuel', reading: 'TRK-31 · fuel 9%' },
  { text: 'Recurring fault codes', reading: 'LDR-02 · SPN 110 · 3rd time' },
  { text: 'Service due', reading: 'EXC-07 · 480 h of 500 h' },
  { text: 'Conflicting records', reading: 'LDR-05 · workshop 2,310 h · engine 2,402 h' },
]
const ALERT_FLOW = [
  { title: 'Machine data', text: 'CAN readings, position and motion from the device.' },
  { title: 'Data checks', text: 'Gaps, stuck sensors and impossible values are flagged before analysis.' },
  { title: 'Anomaly detection', text: 'Each reading is compared with the same machine on similar work.' },
  { title: 'Alerts', text: 'Evidence, likely cause, confidence level and a suggested action.' },
]

export default function Service({ service: s }) {
  useHead({ title: s.title, description: s.description })
  const n = (i) => String(i).padStart(2, '0')
  const crumb = s.crumb.toUpperCase()
  // page-specific sections after 03 push the shared ones down, and keep the pale/white alternation
  const extra = s.slug === 'fleet-management' ? 3 : 0
  return (
    <>
      <section className="hero section" aria-labelledby="svc-h">
        <div className="glow tr" aria-hidden="true" />
        <div className="wrap split">
          <div>
            <p className="label">{crumb} / Overview / 01</p>
            <h1 id="svc-h">{s.headline}</h1>
            <p className="lead">{s.lead}</p>
            <div className="btns">
              <Link className="btn" to="/contact">Contact us</Link>
              {s.configurator && <Link className="btn secondary" to="/configurator">Open the fleet configurator</Link>}
            </div>
          </div>
          <div>
            {s.slug === 'robotics-logistics' ? (
              <WarehouseView />
            ) : s.visual.kind === 'img' ? (
              <img src={s.visual.src} alt={s.visual.alt} className={s.visual.src.includes('photo') ? 'photo' : ''} style={{ margin: '0 auto', maxHeight: 440 }} />
            ) : (
              <Drawing name={s.visual.name} alt={s.visual.alt} />
            )}
          </div>
        </div>
      </section>

      <Section pale label={`${crumb} / What it does / 02`} title="What it does" glow="bl soft">
        <div className="grid g2" style={{ gap: '40px 56px' }}>
          {s.features.map((f) => (
            <div className="feature" key={f.title}>
              <Icon name={f.icon} />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section label={`${crumb} / How it works / 03`} title="How it works" intro={s.diagramNote}>
        <SystemDiagram nodes={s.diagram} title={`${s.name}: ${s.diagram.map((d) => d.label).join(', then ')}`} />
      </Section>

      {s.slug === 'fleet-management' && (
        <>
          <Section pale label="FLEON / AI alerts / 04" title="From machine data to an alert you can check" glow="tr soft">
            <ol className="steps">
              {ALERT_FLOW.map((a, i) => (
                <li className="card" key={a.title}>
                  <div className="num">{n(i + 1)}</div>
                  <h3>{a.title}</h3>
                  <p>{a.text}</p>
                </li>
              ))}
            </ol>
          </Section>
          <Section label="FLEON / Dispatch checklist / 05" title="The dispatch checklist" intro="Before a unit leaves the yard, FLEON checks six things and shows the reading behind each one. Reports and work orders come in Arabic and English.">
            <div className="grid g3">
              {DISPATCH.map((d) => (
                <div className="card" key={d.text}>
                  <h3>{d.text}</h3>
                  <span className={`reading${/low|104|9%/.test(d.reading) ? ' warn' : ''}`}>{d.reading}</span>
                </div>
              ))}
            </div>
          </Section>
          <Section pale tight label="FLEON / Configurator / 06">
            <div className="split">
              <div>
                <h2>Configure FLEON for your fleet</h2>
                <p className="lead">Choose a vehicle and the modules you need, and see where each piece of hardware is fitted.</p>
                <div className="btns"><Link className="btn" to="/configurator">Open the fleet configurator</Link></div>
              </div>
              <Drawing name="tanker" />
            </div>
          </Section>
        </>
      )}

      <Section pale={extra % 2 === 0} label={`${crumb} / On the floor / ${n(4 + extra)}`} title="Questions it answers on the floor">
        <ul className="grid g2" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {s.questions.map((q) => (
            <li className="card white" key={q}>
              <h3 style={{ margin: 0, color: 'var(--navy)' }}>{q}</h3>
            </li>
          ))}
        </ul>
      </Section>

      <Section pale={extra % 2 === 1} label={`${crumb} / Project / ${n(5 + extra)}`} title="How a project runs" intro="Fixed scope and a fixed date are agreed before work starts.">
        <ol className="steps">
          {s.process.map((p, i) => (
            <li className="card" key={p.title}>
              <div className="num">STEP {n(i + 1)}</div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section pale={extra % 2 === 0} label={`${crumb} / FAQ / ${n(6 + extra)}`} title="Frequently asked questions">
        <div className="faq">
          {s.faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Cta />
    </>
  )
}

/** Boxes joined by arrows, drawn as line art. */
function SystemDiagram({ nodes, title }) {
  const W = 260, H = 96, GAP = 60
  const total = nodes.length * W + (nodes.length - 1) * GAP
  return (
    <div style={{ overflowX: 'auto' }}>
      <svg className="diagram" viewBox={`0 0 ${total + 4} ${H + 4}`} role="img" aria-label={title} style={{ minWidth: 720 }}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0 0 10 5 0 10" fill="none" stroke="#1A72B0" strokeWidth="1.7" />
          </marker>
        </defs>
        {nodes.map((d, i) => {
          const x = 2 + i * (W + GAP)
          return (
            <g key={d.label}>
              <g className="node">
                <rect x={x} y="2" width={W} height={H} rx="12" />
                <text x={x + 20} y="44">{d.label}</text>
                <text className="sub" x={x + 20} y="70">{d.sub}</text>
              </g>
              {i < nodes.length - 1 && <path className="wire" d={`M${x + W + 6} ${2 + H / 2}H${x + W + GAP - 6}`} />}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
