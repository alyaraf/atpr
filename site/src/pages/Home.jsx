import { Link } from 'react-router-dom'
import { useHead, Section, Metal } from '../components/Layout.jsx'
import BandPhoto from '../components/BandPhoto.jsx'
import FleonLogo from '../components/FleonLogo.jsx'
import HandHero from '../hero/HandHero.jsx'
import { company, services, fieldQuestions, serviceBySlug } from '../content.js'

const how = [
  { title: 'Read what your systems say', text: 'We start with the machines, chargers and software you already run, and write down what each one reports.' },
  { title: 'Agree scope and date', text: 'A fixed scope and a fixed date, agreed in writing before any work starts.' },
  { title: 'Get them talking', text: 'Adapters for each source, one shared schema, and the views your teams asked for.' },
  { title: 'Hand over something you can run', text: 'Documentation, training and the repository. We can keep operating it, or step back.' },
]

// Photos for the service cards. Sources are in site/PHOTOS.md.
const cardArt = {
  'robotics-logistics': '/img/photo-robot.webp',
  'mobility-energy': '/img/photo-ebus.webp',
  'fleet-management': '/img/photo-trucks.webp',
  'software-digital': '/img/photo-appdesign.webp',
}

export default function Home() {
  useHead({
    title: 'Autonoma Solutions | Where software meets the physical world',
    description: company.oneLine,
  })
  return (
    <>
      <section className="hero hero-home section" aria-labelledby="hero-h">
        <div className="wrap split">
          <div>
            <p className="label">Industrial systems engineering, London</p>
            <h1 id="hero-h"><Metal text="We connect industrial hardware to the people who run it." phrase="industrial hardware" /></h1>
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

      <section className="section photo-band text-right">
        <BandPhoto name="picker" alt="A warehouse worker in a blue helmet checking a box on a shelf" />
        <div className="wrap">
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
          </div>
        </div>
      </section>

      <Section id="services" title="What we build and run" intro="Four services, one way of working. Three start from the equipment you already have. The fourth is software for any business, including products of our own.">
        <div className="grid g2">
          {services.map((s) => (
            <Link key={s.slug} to={`/${s.slug}`} className="card card-tint card-link service-card">
              <div className="media">
                <img src={cardArt[s.slug]} alt="" loading="lazy" />
              </div>
              <h3>{s.name === 'FLEON' ? <FleonLogo /> : s.name}</h3>
              <p>{s.menu}</p>
              <span className="more" aria-hidden="true">Read more →</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section pale id="how" title="How a project runs">
        <ol className="steps">
          {how.map((s, i) => (
            <li key={s.title}>
              <div className="num">{i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Questions we help you answer">
        <div className="grid g3">
          {fieldQuestions.map((f) => (
            <Link key={f.q} to={`/${f.slug}`} className="card card-tint card-link">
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

export function Cta({ title = 'Tell us what you run today.', text = 'Vehicles, chargers, robots and the systems around them. We will tell you what we would connect first.' }) {
  return (
    <section className="section photo-band cta" aria-labelledby="cta-h">
      <BandPhoto name="road" />
      <div className="wrap">
        <div>
          <h2 id="cta-h">{title}</h2>
          <p>{text}</p>
        </div>
        <Link className="btn" to="/contact">Contact us</Link>
      </div>
    </section>
  )
}
