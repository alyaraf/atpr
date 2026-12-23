import { useHead, Section } from '../components/Layout.jsx'
import Icon from '../components/Icon.jsx'
import { Field, Consent, useEnquiry } from '../components/Form.jsx'
import { company } from '../content.js'

const FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Work email', type: 'email', required: true },
  { name: 'company', label: 'Company' },
  { name: 'message', label: 'Message', required: true },
  { name: 'consent', label: 'Consent', type: 'checkbox', required: true },
]

export default function Contact() {
  useHead({ title: 'Contact | Autonoma Solutions', description: `Tell us what you run today. Email ${company.email} or write to ${company.address}.` })
  const form = useEnquiry(FIELDS, () => ({ source: 'contact' }))
  return (
    <Section title="Tell us what you run today" intro="Tell us about your vehicles, chargers, robots and systems, and what you cannot see today. We will reply by email." headingLevel={1}>
      <div className="split" style={{ alignItems: 'start' }}>
        <div className="card card-tint">
          {form.state === 'sent' ? (
            <div className="success" role="status" style={{ paddingLeft: 16 }}>
              <h2 style={{ fontSize: '1.5rem' }}>Thank you. Your message is with us.</h2>
              <p className="muted">We will reply to {form.values.email}.</p>
            </div>
          ) : (
            <form className="form" onSubmit={form.onSubmit} ref={form.formRef} noValidate>
              <div className="two">
                <Field label="Name" name="name" form={form} required autoComplete="name" />
                <Field label="Work email" name="email" type="email" form={form} required autoComplete="email" />
              </div>
              <Field label="Company" name="company" form={form} autoComplete="organization" />
              <Field label="Message" name="message" type="textarea" form={form} required hint="What equipment, how many units, and what you want to know." />
              <Consent form={form} />
              {form.state === 'failed' && <p className="err" role="alert">That did not send. Please email {company.email} instead.</p>}
              <div><button className="btn" disabled={form.state === 'sending'}>{form.state === 'sending' ? 'Sending…' : 'Send message'}</button></div>
            </form>
          )}
        </div>
        <div className="grid" style={{ gap: 20 }}>
          <div className="card card-tint feature">
            <Icon name="mail" />
            <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Email</h2>
            <p><a href={`mailto:${company.email}`}>{company.email}</a></p>
          </div>
          <div className="card card-tint feature">
            <Icon name="building" />
            <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Office</h2>
            <p>{company.legal}<br />{company.address}</p>
          </div>
          <img className="photo" src="/img/photo-london.webp" alt="The City of London seen across the Thames in evening light" width="1000" height="667" loading="lazy" />
        </div>
      </div>
    </Section>
  )
}
