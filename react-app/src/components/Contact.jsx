import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Section from './Section.jsx'
import { byPath } from '../services.js'

const INTERESTS = ['Fleet Management', 'Robotics & Smart Logistics', 'Warehouse Intelligence', 'Mobility & Energy Systems', 'Software & Digital Products', 'Engineering & Consultancy', 'Something else']
const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT
/* one contact block for the whole site, so the invitation follows the route -
   the hub and the 404 get the general line */
const HUB_LEAD = 'Tell us the operational problem. We will say which of our five services fits, or that none of them do.'

export default function Contact() {
  const lead = byPath[useLocation().pathname]?.contactLead ?? HUB_LEAD
  const blank = { first: '', last: '', email: '', phone: '', company: '', website: '', msg: '' }
  const [f, setF] = useState(blank)
  const [tags, setTags] = useState([])
  const [state, setState] = useState('')
  const [bot, setBot] = useState('')
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const toggle = o => () => setTags(t => t.includes(o) ? t.filter(x => x !== o) : [...t, o])

  // the fleet configurator hands its summary over as the message
  useEffect(() => {
    const prefill = ({ detail: { msg, interest } }) => {
      setF(f => ({ ...f, msg }))
      setTags(t => t.includes(interest) ? t : [...t, interest])
    }
    addEventListener('contact:prefill', prefill)
    return () => removeEventListener('contact:prefill', prefill)
  }, [])

  const submit = async e => {
    e.preventDefault()
    // honeypot filled means a bot: show the success note so it stops retrying
    if (bot) return setState('ok')
    if (!tags.length) return setState('pick')
    const data = { ...f, interests: tags.join(', '), page: location.href }
    // ponytail: no endpoint configured yet -> compose an email instead of losing the lead
    if (!ENDPOINT) {
      const subject = `Autonoma Solutions Inquiry - ${f.first} ${f.last}${f.company ? ' (' + f.company + ')' : ''}`
      const body = `${f.msg}

Interested in: ${data.interests}
Email: ${f.email}
Phone: ${f.phone}
Company: ${f.company}
Website: ${f.website}`
      location.href = `mailto:contact@autonomasolutions.uk?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
      // nothing tells us whether a mail client opened, or whether it kept the whole
      // body - some truncate long mailto links - so say so rather than look sent
      return setState('mail')
    }
    setState('sending')
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', body: new URLSearchParams(data) })
      if (!r.ok) throw new Error(r.status)
      setState('ok'); setF(blank); setTags([])
    } catch { setState('err') }
  }

  const note = { pick: ['warn', 'Select at least one area of interest.'], sending: ['', 'Sending…'],
    mail: ['', 'Opening your email app with this request. If nothing opened, or the message looks cut short, send it to contact@autonomasolutions.uk.'],
    ok: ['ok', '✓ Received. We log every request and reply within 24h - a calendar invite follows.'],
    err: ['warn', 'Could not send. Email contact@autonomasolutions.uk directly.'] }[state]

  return (<Section id="contact">
    <div className="split two">
      {/* the heading lives in the left column and rides with the form, rather than
          sitting above both and leaving the short column empty beside a tall form */}
      <div className="panel good"><h2>Start the conversation</h2><p className="contact-lead">{lead}</p>
        <div className="silo"><span className="ic">✉</span> contact@autonomasolutions.uk <span className="ok">✓ 24h reply</span></div>
        <div className="silo"><span className="ic">◆</span> Enterprise integration <span className="ok">✓ REST · SDK · MQTT</span></div>
        <div className="silo"><span className="ic">◆</span> Sandbox deployment <span className="ok">✓ mirrored stream</span></div>
        <div className="silo"><span className="ic">⌂</span> 124 City Road, London EC1V 2NX, UK</div>
        <a className="btn primary" style={{ marginTop: 16 }} href="mailto:contact@autonomasolutions.uk?subject=Autonoma%20Solutions%20Inquiry">Email us →</a></div>
      <div className="panel"><h3>Request a proposal</h3><div className="sub">logged · scheduled · answered in 24h</div>
        <form onSubmit={submit}>
          <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true"
            name="company_url" value={bot} onChange={e => setBot(e.target.value)} />
          <div className="form-grid">
            <div className="field"><label className="lbl" htmlFor="c-first">First name <i>*</i></label>
              <input id="c-first" className="fld" required value={f.first} onChange={set('first')} autoComplete="given-name" /></div>
            <div className="field"><label className="lbl" htmlFor="c-last">Last name <i>*</i></label>
              <input id="c-last" className="fld" required value={f.last} onChange={set('last')} autoComplete="family-name" /></div>
            <div className="field"><label className="lbl" htmlFor="c-email">Work email <i>*</i></label>
              <input id="c-email" className="fld" type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></div>
            <div className="field"><label className="lbl" htmlFor="c-phone">Phone</label>
              <input id="c-phone" className="fld" type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" /></div>
            <div className="field"><label className="lbl" htmlFor="c-company">Company <i>*</i></label>
              <input id="c-company" className="fld" required value={f.company} onChange={set('company')} autoComplete="organization" /></div>
            <div className="field"><label className="lbl" htmlFor="c-web">Website</label>
              <input id="c-web" className="fld" value={f.website} onChange={set('website')} autoComplete="url" /></div>
          </div>
          <fieldset className="field"><legend className="lbl">I'm interested in <i>*</i></legend>
            <div className="checks">{INTERESTS.map(o => (
              <label className={'check' + (tags.includes(o) ? ' on' : '')} key={o}>
                <input type="checkbox" checked={tags.includes(o)} onChange={toggle(o)} />{o}</label>))}</div>
          </fieldset>
          <div className="field"><label className="lbl" htmlFor="c-msg">Tell us more about your project <i>*</i></label>
            <textarea id="c-msg" className="fld" rows="5" required value={f.msg} onChange={set('msg')} /></div>
          <button className="btn primary submit" type="submit" disabled={state === 'sending'}>
            Submit proposal request <span>→</span></button>
          {note && <p className={'form-note ' + note[0]} role="status">{note[1]}</p>}
        </form></div>
    </div>
  </Section>)
}
