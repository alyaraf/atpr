import { useState } from 'react'

// A design study, not a customer deployment or a live telemetry feed.
const TASKS = [
  { name: 'Transport', origin: 'WMS task', destination: 'Dispatch', source: 'Storage A', path: 'M220 174V235H620V304', robot: [414, 235], end: [620, 304], event: 'transport.requested', detail: 'A warehouse task becomes a fleet mission. Its progress returns to the operator through the same schema.' },
  { name: 'Replenishment', origin: 'WMS task', destination: 'Storage B', source: 'Receiving', path: 'M105 304V235H410V174', robot: [295, 235], end: [410, 174], event: 'replenishment.requested', detail: 'A replenishment request connects receiving, the robot fleet and stock locations in one traceable task.' },
  { name: 'Charging', origin: 'Fleet telemetry', destination: 'Charge bay', source: 'Fleet aisle', path: 'M410 235H526V88H616', robot: [526, 164], end: [616, 88], event: 'charge.requested', detail: 'A battery signal links the fleet to a charge point. The site manager sees the machine and charger together.' },
]

export default function EngineeringStudy() {
  const [active, setActive] = useState(0)
  const task = TASKS[active]
  return (
    <figure className="engineering-study bleed" aria-label="Illustrative warehouse integration study">
      <div className="study-heading">
        <span><b>From the floor to the software.</b> An integration study</span>
        <span className="study-example">Illustrative system · sample events</span>
      </div>
      <div className="study-body">
        <div className="study-drawing">
          <div className="study-switch" role="group" aria-label="Trace an example task">
            {TASKS.map((t, i) => <button key={t.name} type="button" aria-pressed={active === i} onClick={() => setActive(i)}><span aria-hidden="true">0{i + 1}</span>{t.name}</button>)}
          </div>
          <svg className="floor-drawing" viewBox="0 0 740 380" role="img" aria-label={`${task.name} route from ${task.source} to ${task.destination}. The outlined robot marks a sample position.`}>
            <defs>
              <pattern id="study-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#dfe3d9" strokeWidth=".6" /></pattern>
              <pattern id="study-rack" width="30" height="42" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="26" height="38" fill="#e7e9df" stroke="#a8b3a5" strokeWidth=".8" /></pattern>
            </defs>
            <rect x="38" y="32" width="660" height="318" fill="url(#study-grid)" />
            <g fill="none" stroke="#8b9c90" strokeWidth="1.5">
              <path d="M38 278V32H698V278M38 332V350H698V332" />
              <path d="M48 278H28M48 332H28M688 278H708M688 332H708" />
              <path d="M78 235H655M526 52V325" strokeDasharray="5 6" stroke="#b6c0b5" />
            </g>
            <g fill="url(#study-rack)" stroke="#94a28f">
              {[130, 260, 390].map(x => <g key={x}><rect x={x} y="90" width="60" height="84" /><rect x={x} y="266" width="60" height="56" /></g>)}
            </g>
            <g className="drawing-label" fill="#5d6e61">
              <text x="130" y="72">STORAGE A</text><text x="390" y="72">STORAGE B</text>
              <text x="77" y="371">RECEIVING</text><text x="572" y="371">DISPATCH</text>
              <text x="568" y="53">CHARGE BAYS</text>
              <text x="60" y="215">TRANSFER AISLE</text>
            </g>
            <g stroke="#879a8b" fill="#f7f8f0">
              {[568, 610, 652].map(x => <g key={x}><rect x={x} y="68" width="28" height="44" /><path d={`M${x + 8} 79h12l-9 11h9l-12 12`} fill="none" /></g>)}
              <rect x="72" y="283" width="52" height="43" /><rect x="586" y="283" width="68" height="43" />
            </g>
            <g fill="#a4afa2"><rect x="79" y="292" width="16" height="24" /><rect x="101" y="292" width="16" height="24" /></g>
            <path d={task.path} fill="none" stroke="#17675f" strokeWidth="3" strokeLinejoin="round" />
            <circle cx={task.end[0]} cy={task.end[1]} r="6" fill="#17675f" stroke="#fbfaf3" strokeWidth="2" />
            <g transform={`translate(${task.robot[0]}, ${task.robot[1]})`}>
              <circle r="24" fill="#e4eee7" stroke="#17675f" strokeDasharray="2 4" />
              <rect x="-13" y="-10" width="26" height="20" rx="3" fill="#17675f" stroke="#fbfaf3" strokeWidth="2" />
              <path d="M-5-5H5V5H-5Z" fill="none" stroke="#d8ebdf" />
            </g>
            <g fill="none" stroke="#a6b1a1"><path d="M38 16H698M38 12V20M698 12V20" /><path d="M716 32V350M712 32H720M712 350H720" /></g>
          </svg>
          <div className="drawing-key"><span><i />Selected task route</span><span>Plan view · schematic, not to scale</span></div>
        </div>
        <div className="study-trace">
          <span className="study-kicker">The software behind the route</span>
          <h2>The same task, in three systems</h2>
          <ol className="trace-stages">
            <li><span>Source</span><strong>{task.origin}</strong></li>
            <li className="trace-core"><span>Integration</span><strong>Normalise &amp; validate</strong><code>{task.event}</code></li>
            <li><span>Application</span><strong>{active === 2 ? 'Site manager view' : 'Operator view'}</strong></li>
          </ol>
          <p role="status">{task.detail}</p>
          <a href="/robotics-logistics#architecture">Explore the architecture <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <figcaption>Example only. The systems, adapters and task rules are defined for each site.</figcaption>
    </figure>
  )
}
