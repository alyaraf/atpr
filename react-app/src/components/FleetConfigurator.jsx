import { useState } from 'react'
import { byPath } from '../services.js'

/* Vehicles -> modules -> summary, then the site's one contact form takes over:
   the summary is handed to it as the message, so the enquiry arrives already
   describing the fleet. Modules are the page's own capability list, so the
   configurator can never offer something the page doesn't. */

const VEHICLES = ['Cars & SUVs', 'Vans & pickups', 'Trucks', 'Buses & minibuses', 'Electric vehicles', 'Motorbikes']
const SIZES = ['1–10', '11–50', '51–200', '200+']
const MODULES = byPath['/fleet-management'].capabilities
const STEPS = ['Vehicles', 'Modules', 'Summary']

const toggle = (list, x) => list.includes(x) ? list.filter(y => y !== x) : [...list, x]

export default function FleetConfigurator() {
  const [step, setStep] = useState(0)
  const [vehicles, setVehicles] = useState([])
  const [size, setSize] = useState('')
  const [modules, setModules] = useState([MODULES[0][0]])   // tracking is the base everything else hangs off

  const ready = [vehicles.length && size, modules.length, true][step]
  const picked = MODULES.filter(([t]) => modules.includes(t))

  const send = () => {
    const msg = `Fleet configurator summary
Vehicles: ${vehicles.join(', ')}
Fleet size: ${size} vehicles
Modules: ${picked.map(([t]) => t).join(', ')}

`
    dispatchEvent(new CustomEvent('contact:prefill', { detail: { msg, interest: 'Fleet Management' } }))
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  const checks = (items, chosen, set) => (
    <div className="checks">{items.map(o => (
      <label className={'check' + (chosen.includes(o) ? ' on' : '')} key={o}>
        <input type="checkbox" checked={chosen.includes(o)} onChange={() => set(c => toggle(c, o))} />{o}</label>))}
    </div>)

  return (
    <div className="fleet-config">
      <ol className="fc-steps">
        {[...STEPS, 'Enquiry'].map((s, i) => (
          <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>
            <span>{String(i + 1).padStart(2, '0')}</span>{s}</li>))}
      </ol>

      <div className="fc-body">
        {step === 0 && <>
          <fieldset className="field"><legend className="lbl">What do you run?</legend>
            {checks(VEHICLES, vehicles, setVehicles)}</fieldset>
          <fieldset className="field"><legend className="lbl">How many vehicles?</legend>
            <div className="checks">{SIZES.map(o => (
              <label className={'check' + (size === o ? ' on' : '')} key={o}>
                <input type="radio" name="fc-size" checked={size === o} onChange={() => setSize(o)} />{o}</label>))}
            </div></fieldset>
        </>}

        {step === 1 && <fieldset className="field"><legend className="lbl">What do you need to see?</legend>
          {checks(MODULES.map(([t]) => t), modules, setModules)}</fieldset>}

        {step === 2 && <div className="fc-summary">
          <p className="lbl">Your setup</p>
          <h3>{size} vehicles: {vehicles.join(', ')}</h3>
          <dl>{picked.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>}
      </div>

      <div className="fc-nav">
        {step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 2
          ? <button type="button" className="btn primary" disabled={!ready} onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1]} →</button>
          : <button type="button" className="btn primary" onClick={send}>Continue to enquiry →</button>}
      </div>
    </div>
  )
}
