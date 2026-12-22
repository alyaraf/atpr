import { useState } from 'react'
import { LIVE_3D } from './Section.jsx'

/* Home hero panel: what our software looks like to an operator. Sample data,
   labelled as such. Units move on SMIL paths, only when motion is allowed. */
const UNITS = [
  { id: 'VAN-07', kind: 'Vehicle', state: 'En route to depot', batt: 64, path: 'M40 250H210V120H420', dur: 14 },
  { id: 'AMR-12', kind: 'Robot', state: 'Picking, aisle 3', batt: 81, path: 'M300 60V150H380V60Z', dur: 9 },
  { id: 'AMR-03', kind: 'Robot', state: 'Charging, low battery', batt: 22, at: [470, 62], alert: true },
  { id: 'EV-11', kind: 'Vehicle', state: 'Charging at 7 kW', batt: 47, at: [470, 238] },
  { id: 'TRK-02', kind: 'Vehicle', state: 'Idle at yard', batt: 90, at: [96, 196] },
]

function Unit({ u, on }) {
  const shape = u.kind === 'Robot'
    ? <circle r={on ? 11 : 8} />
    : <rect x={on ? -13 : -10} y={on ? -8 : -6} width={on ? 26 : 20} height={on ? 16 : 12} rx="2" />
  const cls = 'fc-unit' + (on ? ' on' : '') + (u.alert ? ' alert' : '')
  if (u.at) return <g className={cls} transform={`translate(${u.at[0]} ${u.at[1]})`}>{shape}</g>
  const start = u.path.match(/M(\d+) (\d+)/)
  return (
    <g className={cls} transform={LIVE_3D ? undefined : `translate(${start[1]} ${start[2]})`}>
      {shape}
      {LIVE_3D && <animateMotion dur={u.dur + 's'} repeatCount="indefinite" path={u.path} />}
    </g>
  )
}

export default function FleetConsole() {
  const [sel, setSel] = useState('AMR-03')
  const unit = UNITS.find(u => u.id === sel)
  const avg = Math.round(UNITS.reduce((a, u) => a + u.batt, 0) / UNITS.length)
  return (
    <figure className="fc" aria-label="Sample fleet console with illustrative data">
      <div className="fc-bar">
        <span><b>Fleet overview</b> Sample site</span>
        <span className="fc-live"><i />Sample data</span>
      </div>
      <div className="fc-body">
        <svg className="fc-map" viewBox="0 0 520 300" role="img" aria-label={`Site map. ${unit.id} is selected: ${unit.state}.`}>
          <defs>
            <pattern id="fc-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="currentColor" strokeWidth=".5" /></pattern>
          </defs>
          <rect width="520" height="300" fill="url(#fc-grid)" className="fc-gridfill" />
          <g className="fc-zone">
            <rect x="260" y="30" width="160" height="150" /><text x="268" y="24">Warehouse</text>
            <rect x="440" y="30" width="60" height="64" /><text x="440" y="24">Chargers</text>
            <rect x="440" y="206" width="60" height="64" /><text x="440" y="290">EV bays</text>
            <rect x="40" y="150" width="120" height="90" /><text x="40" y="144">Yard</text>
          </g>
          <g className="fc-road"><path d="M20 250H500M210 250V120H430M300 60V150M380 60V150M300 60H380M300 150H380" /></g>
          {UNITS.filter(u => u.id === sel && u.path).map(u => <path key={u.id} className="fc-route" d={u.path} />)}
          {UNITS.map(u => <Unit key={u.id} u={u} on={u.id === sel} />)}
        </svg>
        <ul className="fc-list">
          {UNITS.map(u => (
            <li key={u.id}>
              <button type="button" aria-pressed={u.id === sel} onClick={() => setSel(u.id)} className={u.alert ? 'alert' : undefined}>
                <span className="fc-id">{u.id}<small>{u.kind}</small></span>
                <span className="fc-state">{u.state}</span>
                <span className="fc-batt" aria-label={`Battery ${u.batt}%`}><i style={{ width: u.batt + '%' }} />{u.batt}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <dl className="fc-kpis">
        <div><dt>Units online</dt><dd>5 / 5</dd></div>
        <div><dt>Average battery</dt><dd>{avg}%</dd></div>
        <div className="alert"><dt>Open alerts</dt><dd>1 · AMR-03 low battery</dd></div>
      </dl>
    </figure>
  )
}
