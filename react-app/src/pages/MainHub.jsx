import { Link } from 'react-router-dom'
import Section from '../components/Section.jsx'
import FleetConsole from '../components/FleetConsole.jsx'
import { SERVICES, HUB_PURPOSE } from '../services.js'
import './MainHub.css'

/* Operations-console home: a dark operator screen up top, then light pages
   that read like the software's own panels. Classes are oc-* so the older hub
   rules in index.css do not reach this page. */

const PIPELINE = [
  ['Sources', 'One schema first', 'Robots, vehicles, chargers and enterprise systems, each read through its own adapter.'],
  ['Adapters', 'Vendor-neutral integration', 'REST, SDK, MQTT and WebSocket, written per source and owned by you.'],
  ['Views', 'A view per role', 'A picker and a finance director want different things from the same data.'],
  ['Operate', 'Build and operate', 'The team that scopes the work is the team that ships and runs it.'],
]

const n = i => String(i + 1).padStart(2, '0')
const Arrow = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>

export default function MainHub() {
  return (<div className="home-page">
    <header className="oc-hero">
      <div className="wrap oc-hero-in">
        <div className="oc-copy">
          <p className="oc-eyebrow">Industrial systems engineering · London</p>
          <h1>Where software meets the physical world.</h1>
          <p className="oc-lead">
            We build the software between industrial hardware and the people running it: robots, vehicles,
            chargers, depots and warehouses, on one screen.
          </p>
          <div className="oc-actions">
            <a className="btn primary" href="#pillars">See the four services</a>
            <a className="btn ghost" href="#contact">Talk to an engineer</a>
          </div>
        </div>
        <FleetConsole />
      </div>
    </header>

    <Section id="pillars">
      <div className="oc-head">
        <span className="oc-kicker">Services</span>
        <h2>Four services, one delivery model.</h2>
        <p>
          Different verticals, the same work underneath: find out what the existing systems actually say,
          get them talking, and leave something the client can run without us.
        </p>
      </div>
      <div className="oc-modules">
        {SERVICES.map((s, i) => (
          <Link key={s.slug} to={'/' + s.slug} className="oc-module">
            <div className="oc-module-bar"><span>Module {n(i)}</span><span>{s.tag}</span></div>
            <h3>{s.name}</h3>
            <p>{s.blurb}</p>
            <dl>
              {s.cardDetails.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <span className="oc-open">Open<Arrow /></span>
          </Link>
        ))}
      </div>
    </Section>

    <Section id="about">
      <div className="oc-split">
        <div>
          <span className="oc-kicker">About</span>
          <h2>A young company with an old problem.</h2>
          <p className="oc-sub">Founded in 2026. We would rather show you how we work than a client list we have not earned yet.</p>
        </div>
        <div className="oc-prose">
          <p>
            Put two robot vendors on the same floor, say a MiR fleet doing transport alongside a Geek+
            goods-to-person install, and you get two fleet managers, two definitions of a completed mission,
            and no single view of the building. Fixing that means an adapter per fleet API and one schema
            underneath everything. That schema is the centre of the company.
          </p>
          <p>
            The rest is the same problem wearing different hardware. Vehicles on the road are a fleet too,
            which is what <b>Fleet Management</b> tracks. A depot of chargers is a fleet with a different power
            source, so <b>Mobility &amp; Energy</b> followed. The applications any of it needs became
            <b> Software &amp; Digital Products</b>. One capability, four doors.
          </p>
          <p>
            Engagements are fixed in scope and date, and the repository is handed to you at the end.
          </p>
        </div>
      </div>
    </Section>

    <Section id="purpose">
      <div className="oc-purpose">
        <div>
          <span className="oc-kicker">Mission</span>
          <p className="oc-statement">{HUB_PURPOSE.mission.statement}</p>
          <ul>{HUB_PURPOSE.mission.points.map(t => <li key={t}>{t}</li>)}</ul>
        </div>
        <div>
          <span className="oc-kicker">Vision</span>
          <p className="oc-statement small">{HUB_PURPOSE.vision.statement}</p>
          <ul>{HUB_PURPOSE.vision.points.map(t => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
    </Section>

    <Section id="approach">
      <div className="oc-head">
        <span className="oc-kicker">Approach</span>
        <h2>What carries across all four.</h2>
        <p>Every engagement runs the same pipeline, whatever hardware sits at the start of it.</p>
      </div>
      <ol className="oc-pipeline">
        {PIPELINE.map(([stage, t, d], i) => (
          <li key={t}>
            <span className="oc-stage">{n(i)} · {stage}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ol>
    </Section>
  </div>)
}
