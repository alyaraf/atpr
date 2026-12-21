import { useRef, useState } from 'react'

/**
 * STUB: replace with the real backend call. Nothing is sent anywhere yet.
 * When wiring it up, send only to Autonoma's own endpoint, and only after the consent box is ticked.
 * @param {Record<string, string>} data
 */
export async function submitEnquiry(data) {
  // ponytail: no backend yet; resolve after a short delay so the success state can be seen.
  console.info('[enquiry stub] not sent', data)
  await new Promise((r) => setTimeout(r, 500))
  return { ok: true }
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
      await submitEnquiry({ ...values, ...extra() })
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
