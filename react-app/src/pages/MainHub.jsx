import { Link } from 'react-router-dom'
import Section from '../components/Section.jsx'
import EngineeringStudy from '../components/EngineeringStudy.jsx'
import FacilityStory from '../components/FacilityStory.jsx'
import { SERVICES, HUB_PURPOSE } from '../services.js'
import './MainHub.css'


const CAPABILITIES = [
  ['One schema first', 'Every source is flattened into the same shape before an application touches it.'],
  ['Vendor-neutral integration', 'REST, SDK, MQTT, and WebSocket adapters written per source.'],
  ['A view per role', 'A picker and a finance director want different things from the same data.'],
  ['Build and operate', 'The team that scopes the work is the team that ships and runs it.'],
]

function ServiceCard({ s }) {
  return (
    <Link to={'/' + s.slug} className="hub-card">
      <div className="hub-title"><span className="category">{s.tag}</span><h3>{s.name}</h3></div>
      <p>{s.blurb}</p>
      <dl className="hub-details" aria-label={`${s.name} service details`}>
        {s.cardDetails.map(([label, value]) => (
          <div className="hub-detail" key={label}>
            <dt className="k">{label}</dt>
            <dd className="v">{value}</dd>
          </div>
        ))}
      </dl>
      <span className="hub-go">Open<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg></span>
    </Link>
  )
}

function Hero() {
  return (
    <header className="wrap hub-opening"><div className="hub-hero reveal in">
      <div className="hub-heading">
        <p className="eyebrow">Industrial systems engineering</p>
        <h1>Where software meets the physical world.</h1>
      </div>
      <div className="hub-intro">
        <p className="lead">
          We build the software between industrial hardware and the people running it: robots, chargers,
          depots, warehouses. Machines that keep running whether or not your deployment went well.
        </p>
        <div className="hero-cta">
          <a className="btn primary" href="#pillars">Explore our solutions</a>
          <a className="btn" href="#approach">How we work</a>
        </div>
      </div>
    </div><EngineeringStudy /></header>
  )
}

// the home story follows one robot's job; each chapter is where a service comes in
const STORY = {
  'robotics-logistics': 'An order lands. AMR-07 goes down aisle B for the tote.',
  'mobility-energy': 'Order picked, battery at 18%. It docks to charge.',
  'software-digital': 'Every robot, charger and order on one live screen.',
  'engineering-consultancy': 'Then phase two, designed before it is built.',
}

export default function MainHub() {
  return (<div className="home-page">
    <Hero />

    <FacilityStory script="home" kicker="One order, four services" chapters={SERVICES.map(s => (
      { label: s.short, title: STORY[s.slug], text: s.blurb, to: '/' + s.slug, cta: 'Explore ' + s.short }))} />

    <Section id="pillars">
      <div className="sec-head">
        <h2>Four services, one delivery model</h2>
        <p>
          Robotics, energy, software, advice. Different verticals, but the work underneath is the same:
          find out what the existing systems actually say, get them talking, and leave something the
          client can run without us.
        </p>
      </div>
      <div className="hub-grid">{SERVICES.map(s => <ServiceCard key={s.slug} s={s} />)}</div>
    </Section>

    <Section id="about">
      <div className="sec-head">
        <h2>About Autonoma Solutions</h2>
        <p>
          We are an engineering company that builds and runs what it recommends. We were founded in 2026
          and would rather show you how we work than a client list we have not earned yet.
        </p>
      </div>
      <article className="narrative">
        <h3>A young company with an old problem.</h3>
        <p>
          The company exists for one recurring problem. Put two robot vendors on the same floor, say a MiR
          fleet doing transport alongside a Geek+ goods-to-person install, and you get two fleet managers,
          two definitions of a completed mission, and no single view of the building. Fixing that means an
          adapter per fleet API and one schema underneath everything. That schema is the centre of the company.
        </p>
        <p>
          The other three are the same problem wearing different hardware. A depot of chargers is a fleet
          with a different power source, so <b>Mobility &amp; Energy</b> followed. The applications and
          integrations any of it needs became <b>Software &amp; Digital Products</b>. And the question that
          comes before all of it, which vendor to buy at all, is <b>Engineering &amp; Consultancy</b>. One
          capability, four doors. The same people work across all of them, which is possible mainly because
          there are not many of us yet.
        </p>
        <p>
          Engagements are fixed in scope and date. The repository is handed to you at the end. And the team
          that scopes the work is the team that ships it, because at our size it could not be anyone else.
        </p>
      </article>
    </Section>

    <Section id="purpose">
      <div className="sec-head">
        <h2>Mission and vision</h2>
        <p>{HUB_PURPOSE.lead}</p>
      </div>
      {/* one wide statement rather than two columns: the mission carries the section
          and the vision reads as its next clause, so this is the page's only full-width
          moment and the only section that is not a grid */}
      <article className="purpose">
        <p className="sub">Mission · what we do now</p>
        <h3>{HUB_PURPOSE.mission.statement}</h3>
        <p className="sub">Vision · where this goes</p>
        <p className="purpose-next">{HUB_PURPOSE.vision.statement}</p>
        <ul className="purpose-points">
          {[...HUB_PURPOSE.mission.points, ...HUB_PURPOSE.vision.points].map(t => <li key={t}>{t}</li>)}
        </ul>
      </article>
    </Section>

    <Section id="approach">
      <div className="sec-head">
        <h2>What carries across all four</h2>
      </div>
      <div className="ladder">
        {CAPABILITIES.map(([t, d], i) => (
          <div className="rung" key={i}>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
      <div className="sec-cta">
        <span>Not sure which service fits the problem?</span>
        <a className="btn primary" href="#contact">Talk it through &rarr;</a>
      </div>
    </Section>
  </div>)
}
