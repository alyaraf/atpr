import { Link } from 'react-router-dom'
import { useHead, Section } from '../components/Layout.jsx'
import Icon from '../components/Icon.jsx'
import Drawing from '../components/Drawing.jsx'
import HandHero from '../hero/HandHero.jsx'
import { company, services, fieldQuestions, serviceBySlug } from '../content.js'

const how = [
  { title: 'Read what your systems say', text: 'We start with the machines, chargers and software you already run, and write down what each one reports.' },
  { title: 'Agree scope and date', text: 'A fixed scope and a fixed date, agreed in writing before any work starts.' },
  { title: 'Get them talking', text: 'Adapters for each source, one shared schema, and the views your teams asked for.' },
  { title: 'Hand over something you can run', text: 'Documentation, training and the repository. We can keep operating it, or step back.' },
]

export default function Home() {
  useHead({
    title: 'Autonoma Solutions | Where software meets the physical world',
    description: company.oneLine,
  })
  return (
    <>
      <section className="hero section" aria-labelledby="hero-h">
        <div className="glow tr" aria-hidden="true" />
        <div className="wrap split">
          <div>
            <p className="label">Autonoma Solutions / Industrial systems / 01</p>
            <h1 id="hero-h">We connect industrial hardware to the people who run it.</h1>
            <p className="lead">
              Vehicles, chargers and warehouse robots, joined to the software your teams use every day. We build it, then we can run it.
            </p>
            <div className="btns">
              <Link className="btn" to="/contact">Contact us</Link>
              <a className="btn secondary" href="#services">Explore our services</a>
            </div>
          </div>
          <HandHero />
        </div>
      </section>

      <Section pale label="About / What we do / 02" glow="bl soft">
        <div className="split">
          <div className="drawings-stack" aria-hidden="true">
            <Drawing name="excavator" />
            <Drawing name="tanker" />
            <Drawing name="bus" />
          </div>
          <div>
            <h2>Machines already know a lot. Most of it never reaches a decision.</h2>
            <p>
              An excavator reports its hydraulic pressure. A charger reports a session. A robot reports that it reached the packing station. Each
              lands in a different system, read by a different team, often days later.
            </p>
            <p>
              We connect those sources to one picture that a dispatcher, a depot manager or a shift lead can act on, and we stay to keep it
              working.
            </p>
            <div className="card white" style={{ display: 'inline-block', marginTop: 12 }}>
              <div className="num">4,000+</div>
              <p>vehicle models in our compatibility database</p>
            </div>
          </div>
        </div>
      </Section>

      <Section id="services" label="Services / 03" title="What we build and run" intro="Four services, one way of working. Each starts from the equipment you already have.">
        <div className="grid g4">
          {services.map((s) => (
            <Link key={s.slug} to={`/${s.slug}`} className="card card-link">
              <Icon name={s.icon} />
              <h3>{s.name}</h3>
              <p>{s.menu}</p>
              <span className="more" aria-hidden="true">Read more →</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section pale label="How we work / 04" title="How a project runs" glow="tr soft">
        <ol className="steps">
          {how.map((s, i) => (
            <li key={s.title} className="card">
              <div className="num">STEP 0{i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section label="FLEON / Configurator / 05">
        <div className="split">
          <div>
            <h2>Build a fleet setup in four steps</h2>
            <p className="lead">
              Pick a vehicle, choose what you need to know, and see where each piece of hardware goes. Send it to us when it looks right.
            </p>
            <div className="btns">
              <Link className="btn" to="/configurator">Open the configurator</Link>
            </div>
          </div>
          <Link to="/configurator" className="card card-link">
            <div style={{ position: 'relative' }}>
              <Drawing name="tipper" />
              <TeaserCallout x="80%" y="47%" label="Telematics unit" side="bottom" dx="-110%" />
              <TeaserCallout x="62%" y="68%" label="Fuel level sensor" side="bottom" dx="-60%" />
              <TeaserCallout x="93%" y="30%" label="AI dash camera" side="top" dx="-60%" />
            </div>
            <span className="more">3 modules added · open the configurator →</span>
          </Link>
        </div>
      </Section>

      <Section pale label="Field questions / 06" title="Questions we hear on site">
        <div className="grid g3">
          {fieldQuestions.map((f) => (
            <Link key={f.q} to={`/${f.slug}`} className="card card-link white">
              <span className="reading">{f.reading}</span>
              <h3 style={{ marginTop: 18 }}>{f.q}</h3>
              <span className="more">{serviceBySlug[f.slug].name} →</span>
            </Link>
          ))}
        </div>
      </Section>

      <Cta />
    </>
  )
}

function TeaserCallout({ x, y, label, side, dx = '-50%' }) {
  return (
    <span aria-hidden="true" style={{ position: 'absolute', left: x, top: y }}>
      <span className="status-dot" style={{ position: 'absolute', transform: 'translate(-50%,-50%)' }} />
      <span className="pill blue" style={{ position: 'absolute', transform: `translate(${dx}, ${side === 'top' ? '-260%' : '140%'})`, whiteSpace: 'nowrap' }}>
        {label}
      </span>
    </span>
  )
}

export function Cta({ title = 'Tell us what is on the floor.', text = 'Machines, chargers, robots and the systems around them. We will tell you what we would connect first.' }) {
  return (
    <section className="section tight pale cta" aria-labelledby="cta-h">
      <div className="glow br" aria-hidden="true" />
      <div className="wrap">
        <div>
          <h2 id="cta-h">{title}</h2>
          <p className="muted" style={{ margin: '8px 0 0' }}>{text}</p>
        </div>
        <Link className="btn" to="/contact">Contact us</Link>
      </div>
    </section>
  )
}
