import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useHead } from '../components/Layout.jsx'
import FleonLogo from '../components/FleonLogo.jsx'
import Icon from '../components/Icon.jsx'
import Drawing from '../components/Drawing.jsx'
import { company } from '../content.js'
import { Field, Consent, useEnquiry } from '../components/Form.jsx'
import {
  vehicles, modules, needs, plans, fleetSizes, regions, vehicleById, moduleById, fits, calloutText,
} from '../configurator-data.js'

const STEPS = ['Vehicle', 'Modules', 'What you get', 'Enquiry']
const list = (s) => (s ? s.split(',').filter(Boolean) : [])

/** Configuration state lives in the URL so it can be shared or reloaded. */
function useConfig() {
  const [params, setParams] = useSearchParams()
  const v = vehicleById[params.get('v')] ? params.get('v') : null
  const step = Math.min(4, Math.max(1, Number(params.get('step')) || 1))
  const state = {
    step: v ? step : 1,
    v,
    plan: params.get('plan') || '',
    m: list(params.get('m')).filter((id) => moduleById[id] && (!v || fits(id, v))),
    n: list(params.get('n')).filter((id) => needs.some((x) => x.id === id)),
  }
  const set = (patch) => {
    const next = { ...state, ...patch }
    const p = new URLSearchParams()
    if (next.step > 1) p.set('step', next.step)
    if (next.v) p.set('v', next.v)
    if (next.plan) p.set('plan', next.plan)
    if (next.m.length) p.set('m', next.m.join(','))
    if (next.n.length) p.set('n', next.n.join(','))
    setParams(p, { replace: patch.step === undefined })
  }
  return [state, set]
}

export default function Configurator() {
  useHead({
    title: 'Fleet configurator | Autonoma Solutions',
    description: 'Choose a vehicle and the FLEON modules you need, see where each piece of hardware is fitted, and send the configuration to us.',
  })
  const [c, set] = useConfig()
  const heading = useRef(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    heading.current?.focus()
  }, [c.step])

  const go = (step) => set({ step })

  return (
    <section className="section tight cfg" aria-labelledby="cfg-h">
      <div className="wrap">
        <div className="section-head" style={{ marginBottom: 32 }}>
          <FleonLogo />
          <h1 id="cfg-h" style={{ fontSize: 'clamp(2rem,3.6vw,2.8rem)' }}>Fleet configurator</h1>
          <p className="lead">Choose a vehicle and what you need to know. We will show where each piece of hardware goes.</p>
        </div>

        <Stepper current={c.step} canGo={(i) => i === 1 || Boolean(c.v)} go={go} />

        <h2 ref={heading} tabIndex={-1} className="cfg-step-h">
          <span className="sr-only">Step {c.step} of 4: </span>{STEPS[c.step - 1]}
        </h2>

        {c.step === 1 && <StepVehicle c={c} set={set} />}
        {c.step === 2 && <StepModules c={c} set={set} />}
        {c.step === 3 && <StepOutcomes c={c} />}
        {c.step === 4 && <StepEnquiry c={c} />}

        {c.step > 1 && (
          <div className="cfg-nav">
            <button className="btn secondary" onClick={() => go(c.step - 1)}>Back</button>
            {c.step < 4 && (
              <button className="btn" onClick={() => go(c.step + 1)} disabled={c.step === 2 && !c.m.length}>
                {c.step === 2 ? 'See what you get' : 'Continue to enquiry'}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Stepper({ current, canGo, go }) {
  return (
    <ol className="stepper">
      {STEPS.map((s, i) => {
        const n = i + 1
        const state = n === current ? 'current' : n < current ? 'done' : 'ahead'
        return (
          <li key={s} className={state}>
            <button onClick={() => go(n)} disabled={!canGo(n) || n === current} aria-current={n === current ? 'step' : undefined}>
              <span className="dot">{state === 'done' ? <Icon name="check" size={16} className="" /> : n}</span>
              <span>{s}</span>
              {state === 'done' && <span className="sr-only"> (done)</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

function StepVehicle({ c, set }) {
  const dialog = useRef(null)
  const [pick, setPick] = useState(null)
  const open = (id) => { setPick(id); dialog.current.showModal() }
  const choose = (planId) => {
    const keep = planId === 'keep'
    const m = (keep ? c.m : plans[planId].modules).filter((id) => fits(id, pick))
    dialog.current.close()
    set({ v: pick, plan: keep ? c.plan : planId, m, step: 2 })
  }
  const pv = pick && vehicleById[pick]
  return (
    <>
      <ul className="cfg-vehicles">
        {vehicles.map((v) => (
          <li key={v.id}>
            <button className={`card cfg-vehicle${c.v === v.id ? ' selected' : ''}`} onClick={() => open(v.id)} aria-haspopup="dialog">
              <Drawing name={v.drawing} />
              <span className="name">{v.name}</span>
              <span className="line">{v.line}</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="cfg-dialog" aria-labelledby="plan-h" onClose={() => setPick(null)}>
        {pv && (
          <>
            <div className="dialog-head">
              <h3 id="plan-h">{pv.name}: choose a starting point</h3>
              <button className="navbtn" onClick={() => dialog.current.close()} aria-label="Close"><Icon name="close" className="" /></button>
            </div>
            <p className="muted">You can add or remove modules in the next step.</p>
            <div className="grid" style={{ gap: 12 }}>
              {c.m.length > 0 && (
                <button className="card plan" onClick={() => choose('keep')}>
                  <strong>Keep my modules</strong>
                  <span>{c.m.filter((id) => fits(id, pv.id)).length} of {c.m.length} chosen modules fit this vehicle.</span>
                </button>
              )}
              <button className="card plan recommended" onClick={() => choose('full')} autoFocus>
                <strong>{plans.full.name} <span className="pill blue">Recommended</span></strong>
                <span>{plans.full.line}</span>
              </button>
              <button className="card plan" onClick={() => choose('essentials')}>
                <strong>{plans.essentials.name}</strong>
                <span>{plans.essentials.line}</span>
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}

function StepModules({ c, set }) {
  const v = vehicleById[c.v]
  const recommended = (m) => c.n.length > 0 && m.needs.some((n) => c.n.includes(n))
  const sorted = useMemo(() => {
    const avail = modules.filter((m) => fits(m.id, c.v))
    return [...avail.filter(recommended), ...avail.filter((m) => !recommended(m))]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.v, c.n.join()])
  const unavailable = modules.filter((m) => !fits(m.id, c.v))
  const toggleNeed = (id) => set({ n: c.n.includes(id) ? c.n.filter((x) => x !== id) : [...c.n, id] })
  const toggleModule = (id) => set({ m: c.m.includes(id) ? c.m.filter((x) => x !== id) : [...c.m, id] })

  return (
    <div className="cfg-two">
      <div>
        <fieldset className="chips">
          <legend>What do you need to know?</legend>
          {needs.map((n) => (
            <button key={n.id} className="chip" aria-pressed={c.n.includes(n.id)} onClick={() => toggleNeed(n.id)}>
              {c.n.includes(n.id) && <Icon name="check" size={14} className="" />}{n.label}
            </button>
          ))}
        </fieldset>
        <ul className="cfg-modules">
          {sorted.map((m) => {
            const on = c.m.includes(m.id)
            const rec = recommended(m)
            return (
              <li key={m.id}>
                <button className={`card module${on ? ' on' : ''}${rec ? ' rec' : ''}${c.n.length && !rec ? ' dim' : ''}`} aria-pressed={on} onClick={() => toggleModule(m.id)}>
                  <span className="tick" aria-hidden="true">{on && <Icon name="check" size={16} className="" />}</span>
                  <Icon name={m.icon} size={28} />
                  <span className="name">{m.name}{rec && <span className="pill blue">Recommended</span>}</span>
                  <span className="line">{m.line}</span>
                  <span className="tags">{m.tags.map((t) => <span className="pill" key={t}>{t}</span>)}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {unavailable.length > 0 && (
          <p className="muted" style={{ fontSize: '0.92rem', marginTop: 16 }}>
            Not available for {v.name.toLowerCase()}: {unavailable.map((m) => m.name.toLowerCase()).join(', ')}.
          </p>
        )}
      </div>
      <aside className="cfg-preview" aria-label="Preview">
        <div className="card white">
          <Preview vehicleId={c.v} selected={c.m} />
          <div className="preview-foot">
            <p aria-live="polite" style={{ margin: 0, fontWeight: 600, color: 'var(--navy)' }}>
              {c.m.length} {c.m.length === 1 ? 'module' : 'modules'} added
            </p>
            <button className="textlink" onClick={() => set({ step: 1 })}>Change vehicle</button>
          </div>
        </div>
      </aside>
    </div>
  )
}

/** The vehicle drawing with a numbered marker at each install point, and a numbered list of what goes where. */
export function Preview({ vehicleId, selected, animate = true, legend = true }) {
  const v = vehicleById[vehicleId]
  const items = selected.filter((id) => fits(id, vehicleId))
  const seen = {}
  return (
    <div className={`stage${animate ? '' : ' still'}`}>
      <div className="stage-drawing">
        <Drawing name={v.drawing} alt={`Side view of ${v.name.toLowerCase()}`} />
        {items.map((id, i) => {
          const m = moduleById[id]
          const [x, y] = v.points[m.point]
          // ponytail: modules sharing a point sit side by side; fine for the 3 that share one at most
          const dup = (seen[m.point] = (seen[m.point] ?? -1) + 1)
          return (
            <span key={id} className="marker" aria-hidden="true" style={{ left: `calc(${x * 100}% + ${dup} * var(--marker-step))`, top: `${y * 100}%` }}>{i + 1}</span>
          )
        })}
      </div>
      {legend && (items.length ? (
        <ol className="legend">
          {items.map((id, i) => {
            const t = calloutText(id, vehicleId)
            return (
              <li key={id}>
                <span className="marker" aria-hidden="true">{i + 1}</span>
                <span><strong>{t.title}</strong><span className="where">{t.where}</span></span>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="muted legend-empty">Add a module to see where its hardware is fitted.</p>
      ))}
    </div>
  )
}

function StepOutcomes({ c }) {
  const v = vehicleById[c.v]
  const ai = c.m.some((id) => ['can', 'maintenance'].includes(id))
  return (
    <div className="cfg-two">
      <div>
        <p className="lead" style={{ marginBottom: 24 }}>
          With {c.m.length} {c.m.length === 1 ? 'module' : 'modules'} on your {v.name.toLowerCase()}, this is what is fitted and what your team can answer.
        </p>
        {c.m.length ? (
          <ol className="outcomes">
            {c.m.map((id, i) => {
              const m = moduleById[id]
              const t = calloutText(id, c.v)
              return (
                <li key={id} className="card white">
                  <span className="marker" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{m.name}</h3>
                    <p className="answer">{m.outcome}</p>
                    <dl>
                      <dt>Fitted</dt><dd>{t.title}, {t.where}</dd>
                      <dt>Includes</dt><dd>{m.tags.join(', ')}</dd>
                    </dl>
                  </div>
                </li>
              )
            })}
            {ai && (
              <li className="card white">
                <span className="marker plus" aria-hidden="true">+</span>
                <div>
                  <h3>AI analysis</h3>
                  <p className="answer">Alerts that explain themselves: evidence, likely cause, confidence and a suggested action.</p>
                  <dl><dt>Fitted</dt><dd>Nothing extra. It works on the vehicle data you already collect.</dd></dl>
                </div>
              </li>
            )}
          </ol>
        ) : (
          <p>No modules chosen yet. Go back a step to add some.</p>
        )}
      </div>
      <aside className="cfg-preview" aria-label="Your configuration">
        <div className="card white"><Preview vehicleId={c.v} selected={c.m} legend={false} /></div>
      </aside>
    </div>
  )
}

function StepEnquiry({ c }) {
  const v = vehicleById[c.v]
  const FIELDS = [
    { name: 'name', label: 'Name', required: true },
    { name: 'email', label: 'Work email', type: 'email', required: true },
    { name: 'company', label: 'Company', required: true },
    { name: 'fleet', label: 'Fleet size', type: 'select', required: true },
    { name: 'region', label: 'Location', type: 'select', required: true },
    { name: 'consent', label: 'Consent', type: 'checkbox', required: true },
  ]
  const form = useEnquiry(FIELDS, () => ({
    source: 'configurator',
    vehicle: v.name,
    plan: plans[c.plan]?.name,
    modules: c.m.map((id) => moduleById[id].name).join(', '),
    needs: c.n.map((id) => needs.find((n) => n.id === id).label).join(', '),
  }))
  const summary = (
    <dl className="summary">
      <dt>Vehicle</dt><dd>{v.name}</dd>
      {c.plan && plans[c.plan] && (<><dt>Starting point</dt><dd>{plans[c.plan].name}</dd></>)}
      <dt>Modules</dt>
      <dd>{c.m.length ? <ul>{c.m.map((id) => <li key={id}>{moduleById[id].name}</li>)}</ul> : 'None yet'}</dd>
      {c.n.length > 0 && (<><dt>You want to know</dt><dd>{c.n.map((id) => needs.find((n) => n.id === id).label.toLowerCase()).join(', ')}</dd></>)}
    </dl>
  )
  if (form.state === 'sent') {
    return (
      <div className="card white success" role="status">
        <h3>Thank you. We have your configuration.</h3>
        <p>We will reply to {form.values.email} about {c.m.length} {c.m.length === 1 ? 'module' : 'modules'} for your {v.name.toLowerCase()}.</p>
        {summary}
        <div className="btns"><Link className="btn secondary" to="/">Back to the home page</Link></div>
      </div>
    )
  }
  return (
    <div className="cfg-two">
      <div className="card white">
        <form className="form" onSubmit={form.onSubmit} ref={form.formRef} noValidate>
          <div className="two">
            <Field label="Name" name="name" form={form} required autoComplete="name" />
            <Field label="Work email" name="email" type="email" form={form} required autoComplete="email" />
          </div>
          <Field label="Company" name="company" form={form} required autoComplete="organization" />
          <div className="two">
            <Field label="Fleet size" name="fleet" form={form} options={fleetSizes} required hint="Vehicles and machines in total" />
            <Field label="Location" name="region" form={form} options={regions} required />
          </div>
          <Field label="Notes" name="notes" type="textarea" form={form} />
          <Consent form={form} />
          {form.state === 'failed' && <p className="err" role="alert">That did not send. Please email {company.email} instead.</p>}
          <div><button className="btn" disabled={form.state === 'sending'}>{form.state === 'sending' ? 'Sending…' : 'Send enquiry'}</button></div>
        </form>
      </div>
      <aside className="cfg-preview" aria-label="Configuration summary">
        <div className="card">
          <h3>Your configuration</h3>
          {summary}
          <Preview vehicleId={c.v} selected={c.m} animate={false} />
        </div>
      </aside>
    </div>
  )
}
