import { useRef, useState } from 'react'
import { sheetRow } from '../enquiry.js'

/** Adds the enquiry to our Google Sheet. The address is VITE_FORM_ENDPOINT, set in Vercel; without it the form reports a failure. */
export async function submitEnquiry(data) {
  const r = await fetch(import.meta.env.VITE_FORM_ENDPOINT, { method: 'POST', body: new URLSearchParams(sheetRow(data)) })
  if (!r.ok || !(await r.json()).ok) throw new Error(`enquiry not saved: ${r.status}`)
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Returns an error message per invalid field. */
export function validate(values, fields) {
  const errors = {}
  for (const f of fields) {
    const v = (values[f.name] || '').trim()
    if (f.required && !v) errors[f.name] = f.type === 'checkbox' ? 'Please tick this box so we can reply.' : `Please ${f.type === 'select' ? 'choose' : 'enter'} your ${f.label.toLowerCase()}.`
    else if (f.type === 'email' && v && !EMAIL.test(v)) errors[f.name] = 'Please enter an email address like name@company.com.'
  }
  return errors
}

export function useEnquiry(fields, extra = () => ({})) {
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [state, setState] = useState('idle') // idle | sending | sent | failed
  const formRef = useRef(null)

  const bind = (name) => ({
    name,
    id: `f-${name}`,
    value: values[name] || '',
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.type === 'checkbox' ? (e.target.checked ? 'yes' : '') : e.target.value })),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `e-${name}` : undefined,
  })

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = validate(values, fields)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) { formRef.current?.querySelector(`#f-${first}`)?.focus(); return }
    setState('sending')
    try {
      await submitEnquiry({ ...values, url: window.location.href, ...extra() })
      setState('sent')
    } catch {
      setState('failed')
    }
  }
  return { values, errors, state, bind, onSubmit, formRef }
}

export function Field({ label, name, form, type = 'text', options, hint, required, autoComplete }) {
  const p = form.bind(name)
  return (
    <div className="field">
      <label htmlFor={p.id}>{label}{!required && <span className="muted" style={{ fontWeight: 400 }}> (optional)</span>}</label>
      {options ? (
        <select {...p} required={required}>
          <option value="">Choose…</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea {...p} />
      ) : (
        <input {...p} type={type} required={required} autoComplete={autoComplete} />
      )}
      {hint && <span className="hint">{hint}</span>}
      {form.errors[name] && <span className="err" id={`e-${name}`}>{form.errors[name]}</span>}
    </div>
  )
}

export function Consent({ form }) {
  const p = form.bind('consent')
  return (
    <div className="field">
      <div className="consent">
        <input {...p} type="checkbox" checked={p.value === 'yes'} value="yes" />
        <label htmlFor={p.id} style={{ fontWeight: 400, color: 'var(--mid)' }}>
          Autonoma Solutions may use these details to reply to this enquiry. We do not pass them to anyone else.
        </label>
      </div>
      {form.errors.consent && <span className="err" id="e-consent">{form.errors.consent}</span>}
    </div>
  )
}
