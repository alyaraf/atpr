import { useHead, Section } from '../components/Layout.jsx'
import Drawing from '../components/Drawing.jsx'
import { Cta } from './Home.jsx'
import { company } from '../content.js'

const principles = [
  { title: 'Start from what is there', text: 'We read the systems you already run before proposing anything new.' },
  { title: 'Fixed scope, fixed date', text: 'Both are agreed in writing before work starts, so you know what you are buying.' },
  { title: 'Show the evidence', text: 'Every alert and every report shows the readings behind it.' },
  { title: 'You own the result', text: 'Your data, your repository, and the freedom to change vendors without rewriting your stack.' },
]

export default function About() {
  useHead({ title: 'About | Autonoma Solutions', description: 'Autonoma Solutions takes the integration tax out of industrial operations, so the people running a site can act on what their own systems already know.' })
  return (
    <>
      <section className="hero section" aria-labelledby="about-h">
        <div className="glow tr" aria-hidden="true" />
        <div className="wrap split">
          <div>
            <p className="label">About / Autonoma Solutions / 01</p>
            <h1 id="about-h">An engineering company for the space between machines and software.</h1>
            <p className="lead">{company.oneLine}</p>
          </div>
          <div className="drawings-stack" aria-hidden="true">
            <Drawing name="car" />
            <Drawing name="tipper" />
          </div>
        </div>
      </section>

      <Section pale label="About / Mission and vision / 02" glow="bl soft">
        <div className="grid g2" style={{ gap: 40 }}>
          <div className="card white">
            <p className="label" style={{ marginBottom: 12 }}>Mission</p>
            <h2 style={{ fontSize: '1.6rem' }}>Take the integration tax out of industrial operations.</h2>
            <p>So the people running a site can act on what their own systems already know, without waiting for someone to join the spreadsheets.</p>
          </div>
          <div className="card white">
            <p className="label" style={{ marginBottom: 12 }}>Vision</p>
            <h2 style={{ fontSize: '1.6rem' }}>Operators own their data outright.</h2>
            <p>And they can change a vehicle, robot or charger vendor without rewriting the software stack around it.</p>
          </div>
        </div>
      </Section>

      <Section label="About / How we work / 03" title="How we work">
        <ol className="steps">
          {principles.map((p, i) => (
            <li className="card" key={p.title}>
              <div className="num">0{i + 1}</div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section pale tight label="About / On site / 04">
        <div className="split">
          <img className="photo" src="/img/photo-night.webp" alt="A compact excavator working on a lit road site at night" loading="lazy" width="1000" height="667" />
          <div>
            <h2>We work where the equipment is</h2>
            <p className="muted">Depots, yards, quarries and warehouse floors. Most projects start with a site visit and a list of what each machine already reports.</p>
          </div>
        </div>
      </Section>

      <Cta />
    </>
  )
}
