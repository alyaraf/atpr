import { useState, useEffect, useRef } from 'react'
import Section, { LIVE_3D, Capabilities, Matrix } from '../components/Section.jsx'
import { WAREHOUSE_INTELLIGENCE } from '../services.js'
import FacilityStory from '../components/FacilityStory.jsx'
import './ServicePages.css'

/* ---------- data ---------- */
const MODULES = [
  ['Robot Fleet Monitoring', 'Real-time position, battery SOC, and mission state across every AMR vendor.'],
  ['Inventory Visibility', 'Live stock levels reconciled against WMS and physical fleet movements.'],
  ['Task Management', 'Assign, sequence, and track picking, sorting, and replenishment work.'],
  ['Operational KPIs', 'Throughput, availability, and velocity surfaced per role and per zone.'],
  ['Analytics Engine', 'Trend, forecast, and bottleneck detection over the normalised feed.'],
  ['Alerts & Anomalies', 'Rule-based and threshold alerts routed to the right operator instantly.'],
  ['API Hub', 'REST, SDK, MQTT, and WebSocket endpoints over one schema.'],
]
const STORY = ['Robot Fleet Monitoring', 'Task Management', 'Inventory Visibility', 'Analytics Engine']
// what the 3D story shows in each chapter: one pallet, from the dock door into its slot
const BEATS = ['Three vendors’ robots, one floor.', 'A pallet arrives. The free robot takes it.', 'It racks the pallet, and the slot reports stocked.', 'A week of moves shows where the floor queues.']
const ROLES = {
  exec: { label: 'Executive', title: 'Executive view · demonstration', desc: 'Global KPIs · portfolio-wide health · sample data',
    kpis: [['Network Throughput', '94.2', '%', 'up', '+1.4%'], ['Cost / Order', '$1.18', '', 'up', '-6%'], ['Fleet ROI', '2.4', 'x', 'up', '+0.3'], ['SLA Adherence', '98.7', '%', 'up', '+0.9%']],
    spark: [40, 55, 48, 62, 70, 66, 78, 84, 80, 92, 88, 94] },
  ops: { label: 'Ops Manager', title: 'Operations manager · demonstration', desc: 'Fleet operations · zone control · sample data',
    kpis: [['Fleet Availability', '99.1', '%', 'up', '+0.2%'], ['Active Missions', '312', '', 'up', '+18'], ['Avg Latency', '12', 'ms', 'up', '-3ms'], ['Exceptions', '4', '', 'down', '+1']],
    spark: [60, 72, 68, 80, 76, 88, 84, 90, 86, 94, 91, 99] },
  lead: { label: 'Team Leader', title: 'Team leader · demonstration', desc: 'Zone velocity · station coordination · sample data',
    kpis: [['Pick Velocity', '142', '/hr', 'up', '+11'], ['Team On-shift', '9', '', 'up', '-'], ['Queue Depth', '23', '', 'down', '+4'], ['Idle Time', '3.1', '%', 'up', '-0.8%']],
    spark: [100, 120, 110, 132, 128, 140, 136, 145, 138, 150, 142, 148] },
  worker: { label: 'Station Worker', title: 'Station worker · demonstration', desc: 'Next task · guided execution · sample data',
    kpis: [['Current Task', 'PICK', '', 'up', 'A-14'], ['Items Left', '17', '', 'down', '-'], ['Rate vs Target', '108', '%', 'up', '+8%'], ['Next AMR', '28', 's', 'up', 'inbound']],
    spark: [70, 90, 85, 95, 88, 100, 96, 105, 102, 108, 104, 110] },
}
const STEPS = [
  ['Customer Order Ingestion', 'Orders arrive from the ERP and are mapped into the platform schema.'],
  ['WMS Reconciliation', 'Stock and location data synced from the warehouse management system.'],
  ['Task Generation', 'Work is decomposed into pick, sort, and transport missions.'],
  ['Fleet Dispatch', 'Missions routed to available AMRs across vendors via the integration layer.'],
  ['Live Telemetry Capture', 'Position, SOC, and state streamed over MQTT / WebSocket.'],
  ['Analytics & Alerting', 'Core engine detects bottlenecks and fires threshold alerts.'],
  ['What People See', 'The console each role uses, updated as the telemetry lands.'],
]
const MATRIX = [
  ['Telemetry sources', 'Isolated per vendor', 'One adapter per vendor'],
  ['Data freshness', 'Batch / stale', 'Real-time streaming'],
  ['Fleet interoperability', 'Single-vendor lock-in', 'Cross-vendor by contract'],
  ['What each person sees', 'One dashboard for all', 'A view built per role'],
  ['Decision latency', 'Hours', 'Sub-second'],
  ['Extensibility', 'Custom per integration', 'Modular API hub'],
]
const PHASES = [
  ['Technical Alignment', 'Map existing ERP, WMS, and fleet systems to the platform schema.'],
  ['Integration Design', 'Select REST / SDK / MQTT / WebSocket adapters per source.'],
  ['Sandbox Deployment', 'Stand up the platform against a mirrored telemetry stream.'],
  ['Role Configuration', 'Set up what each role sees.'],
  ['Validation & UAT', 'Verify KPIs, alerts, and latency against SLA targets.'],
  ['Production Rollout', 'Cut over live fleets with monitored, staged activation.'],
]
const ARCH = [
  ['Enterprise Utilities & Hardware Fleets', 'ERP, WMS, fleet management and the AMRs themselves.'],
  ['High-Speed Secure Integration Layer', 'REST, SDK, MQTT and WebSocket adapters, one per source.'],
  ['Core Platform Engine', 'Aggregation, normalisation, rules and alerts, analytics.'],
  ['Role-Based Presentation Layer', 'Worker, team leader, ops manager, executive.'],
]

/* ---------- 3D warehouse ---------- */
function WarehouseCanvas() {
  const viewportRef = useRef()

  /* three.js is ~125kB gzipped of decoration, so it is imported here rather than
     at the top of the file: reduced-motion visitors never fetch it and get the
     drawn floor plan in .viewport.flat instead. The canvas and the hover tip are
     the scene's own, not React's - they outlive this mount so a second visit does
     not rebuild the scene. */
  useEffect(() => {
    if (!LIVE_3D) return
    let detach, gone = false
    import('../warehouse.js').then(({ mountWarehouse }) => {
      if (!gone) detach = mountWarehouse(viewportRef.current)
    })
    return () => { gone = true; detach?.() }
  }, [])

  return (
    <div className={'viewport' + (LIVE_3D ? '' : ' flat')} ref={viewportRef}>
      <span className="vp-tag">Warehouse fleet · simulation</span>
      {LIVE_3D && <span className="vp-hint">drag to orbit · hover a robot</span>}
    </div>
  )
}
/* ---------- sections ---------- */
function Hero() {
  return (<header className="wrap"><div className="hero">
    <div className="reveal in">
      <p className="service-overline">Robotics &amp; Smart Logistics</p>
      <h1>Mixed fleets, one floor</h1>
      <p className="lead">Your robots come from different vendors. Your floor should not have to care.</p>
      <div className="hero-cta">
        <a className="btn primary" href="#architecture">Explore Architecture</a>
        <a className="btn" href="#consoles">Demo consoles</a>
      </div>
    </div>
    <div><WarehouseCanvas /><p className="sim-caption">{LIVE_3D ? 'Illustrative warehouse fleet. Drag to orbit; hover a robot to inspect its simulated state.' : 'Static warehouse floor plan. Animation is disabled to respect your motion preference.'}</p></div>
  </div>
  </header>)
}

function Problem() {
  return (<Section id="problem">
    <div className="sec-head">
      <h2>A pallet moves.<br />Who knows it arrived?</h2>
      <p>The WMS knows the order. The fleet manager knows the robot. The operator needs a confirmed delivery. Joining those states is the work.</p></div>
    <ol className="mission-strip bleed" aria-label="Illustrative task handoff">
      <li><span>Warehouse</span><h3>Transport requested</h3><p>A stock location and destination become a task.</p><code>WMS → adapter</code></li>
      <li><span>Fleet</span><h3>Mission dispatched</h3><p>The vendor’s mission reference is linked to that task.</p><code>Shared task → fleet API</code></li>
      <li><span>Operator</span><h3>Delivery confirmed</h3><p>The completion event updates the record and the view.</p><code>Fleet event → operator</code></li>
    </ol>
    <p className="study-footnote">Illustrative flow. Event names and completion rules depend on the systems on site.</p>
  </Section>)
}

function Architecture() {
  return (<Section id="architecture">
    <div className="sec-head">
      <h2>Hardware at one end, the people who need it at the other</h2>
      <p>Follow the data from hardware through the integration layer and core engine to the people who need it. Each tier has one responsibility.</p></div>
    <div className="arch">
      {ARCH.map((L, i) => (
        <div className="layer" key={i}>
          <h3>{L[0]}</h3>
          <p className="lsub">{L[1]}</p>
        </div>))}
    </div>
  </Section>)
}

function Modules() {
  return (<Section id="modules">
    <div className="sec-head">
      <h2>Platform modules</h2><p>Modules over one shared schema. Turn on what you need.</p></div>
    <Capabilities items={MODULES} />
  </Section>)
}

function Consoles() {
  const [role, setRole] = useState('ops')
  const keys = Object.keys(ROLES)
  const r = ROLES[role]
  const detail = {
    ops: { title: 'Exceptions to work through', head: ['Area', 'Observed state', 'Next step'], rows: [['Dispatch 02', 'Destination occupied', 'Review delivery queue'], ['Charge bay 03', 'Robot awaiting bay', 'Check assignment'], ['Aisle B', 'Mission paused', 'Inspect route']] },
    exec: { title: 'Questions for the operating review', head: ['Measure', 'Compare with', 'Decision supported'], rows: [['Cost per order', 'Labour and energy inputs', 'Investigate cost drift'], ['Fleet availability', 'Downtime by site', 'Prioritise maintenance'], ['SLA adherence', 'Late tasks by shift', 'Review service capacity']] },
    lead: { title: 'Station handoffs', head: ['Station', 'Sample state', 'Next step'], rows: [['Station 04', 'Replenishment queued', 'Confirm stock readiness'], ['Dispatch 02', 'Delivery in progress', 'Keep destination clear'], ['Receiving', 'Pallet ready', 'Release transport task']] },
    worker: { title: 'Your current task', head: ['Step', 'Instruction', 'Location'], rows: [['01', 'Check the arriving pallet', 'Station A-14'], ['02', 'Pick the requested items', '17 items remaining'], ['03', 'Confirm the handoff', 'Release the station']] },
  }[role]

  return (<Section id="consoles">
    <div className="sec-head">
      <h2>Show each person<br />what they can act on.</h2></div>
    <div className="tabs-row">
      {/* equal columns, so the indicator slides on --i alone - no measuring */}
      <div className="tabs" style={{ '--i': keys.indexOf(role) }}>
        <div className="tab-ind" />
        {keys.map(k => <button key={k} aria-pressed={role === k} className={'tab' + (role === k ? ' active' : '')} onClick={() => setRole(k)}>{ROLES[k].label}</button>)}
      </div>
    </div>
    <div className="console">
      <div className="console-bar">
        <span className="t">{r.title}</span>
      </div>
      <div className="console-body">
        <div className="pane" key={role}>
          <div className="role-desc"><span className="dotstat"><i /></span>{r.desc}</div>
          <div className="kpis">{r.kpis.map((x, i) => (
            <div className="kpi" key={i}><div className="k">{x[0]}</div><div className="v">{x[1]}<small>{x[2]}</small></div><div className={'d ' + x[3]}>{x[4]}</div></div>))}</div>
          <div className="console-detail"><h3>{detail.title}</h3><div className="console-table-wrap"><table><caption>Illustrative {r.label.toLowerCase()} view</caption><thead><tr>{detail.head.map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{detail.rows.map(row => <tr key={row[0]}>{row.map((v, i) => i === 0 ? <th scope="row" key={i}>{v}</th> : <td key={i}>{v}</td>)}</tr>)}</tbody></table></div></div>
        </div>
      </div>
    </div>
  </Section>)
}

function Workflow() {
  return (<Section id="workflow">
    <div className="sec-head">
      <h2>How an order moves</h2><p>From an order landing in the ERP to a console someone actually looks at. Every step writes into the same schema.</p></div>
    <div className="pipe">{STEPS.map((s, i) => (
      <div className="step" key={i}><div className="n">{String(i + 1).padStart(2, '0')}</div>
        <div className="body"><h3>{s[0]}</h3><p>{s[1]}</p></div></div>))}</div>
  </Section>)
}

function Engage() {
  return (<Section id="engage">
    <div className="sec-head"><h2>Prove the integration.<br />Then put it on the floor.</h2><p>From a written interface contract to a monitored rollout.</p></div>
    <div className="pipe">{PHASES.map((p, i) => (
      <div className="step" key={i}><div className="n">{String(i + 1).padStart(2, '0')}</div>
        <div className="body"><h3>{p[0]}</h3><p>{p[1]}</p></div></div>))}</div>
  </Section>)
}

function About() {
  return (<Section id="about">
    <div className="sec-head"><h2>About Autonoma Solutions</h2>
      <p>We build the software between warehouse hardware and the people running it. Whatever the badge on the robot says.</p></div>
    <div className="narrative"><h3>What the platform is for</h3><div className="sub">one schema, then the views</div>
      <p>A working warehouse runs an ERP, a WMS, and often more than one robot vendor. None of them were built to talk to each other, and none of them are going to be. So we write an adapter per source, map everything into one schema, and build the views on top of that. A station worker and a finance director want very different things from the same data.</p>
    </div>
  </Section>)
}


/* Warehouse Intelligence is a distinct service but the same operation and the
   same telemetry contract, so it lives here rather than on a route of its own. */
function WarehouseIntelligence() {
  const wi = WAREHOUSE_INTELLIGENCE
  return (
    <Section id="warehouse-intelligence">
      <div className="sec-head">
        <h2>Warehouse Intelligence</h2>
        <p>{wi.lead}</p>
      </div>
      <Capabilities items={wi.capabilities} />
      <details className="service-disclosure"><summary>Compare planning inputs and operating methods</summary><Matrix head={['Dimension', 'Typical approach', 'With intelligence']} rows={wi.matrix} /></details>
    </Section>
  )
}

export default function AmrFleet() {
  return (<div className="service-page service-robotics">
    <FacilityStory script="robotics-logistics" kicker="One floor, every fleet" chapters={STORY.map((t, i) => {
      const [title, text] = MODULES.find(([m]) => m === t)
      return { label: title, title: BEATS[i], text }
    })} />
    <Hero />
    <Problem /><Consoles /><Architecture /><Modules />
    <div className="wrap workflow-detail"><details className="service-disclosure"><summary>Follow an order through all seven integration steps</summary><Workflow /></details></div>
    <WarehouseIntelligence />
    <Engage /><About />
  </div>)
}
