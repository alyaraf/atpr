import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import Section, { LIVE_3D, Capabilities } from '../components/Section.jsx'
import Blueprint from '../components/IntegrationDiagram.jsx'
import Assessment from '../components/Assessment.jsx'
import { byPath } from '../services.js'
import { ProductWorkbench, DecisionBrief } from '../components/ServiceExamples.jsx'
import FacilityStory from '../components/FacilityStory.jsx'
import './ServicePages.css'

/* One page for every vertical. The layout is shared and everything distinct
   lives in services.js, except the one visual each of three routes carries -
   the parking deck, the integration blueprint, the vendor assessment. Those
   hang off FEATURE below rather than off a page component apiece. */

/* The parking house deck. three.js is ~125kB gzipped of decoration, so it is
   imported on mount rather than at the top of the file, and reduced-motion
   visitors never fetch it. The canvas is the scene's own, not React's - it
   outlives this mount so a second visit re-parents instead of rebuilding. */
function ParkingCanvas() {
  const viewportRef = useRef(), sceneRef = useRef(null)
  const [balanced, setBalanced] = useState(true)
  const [s, setState] = useState({ live: 0, draw: 0, occupied: 0, total: 5 })

  useEffect(() => {
    if (!LIVE_3D) return
    let gone = false, detach
    import('../parking.js').then(({ mountParking }) => {
      if (gone) return
      const scene = mountParking(viewportRef.current, setState)
      scene.setBalanced(balanced)
      sceneRef.current = scene
      detach = scene.detach
    })
    return () => { gone = true; detach?.(); sceneRef.current = null }
  }, [])

  useEffect(() => { sceneRef.current?.setBalanced(balanced) }, [balanced])

  return (
    <div className="energy-study bleed">
    <div className="charger-demo">
      <div className={'viewport wide' + (LIVE_3D ? '' : ' flat')} ref={viewportRef}>
        <span className="vp-tag">Charging estate / cutaway study</span>
        <span className="vp-hint">{LIVE_3D ? 'Drag to orbit · simulated deck, not a live feed' : 'Animation disabled for reduced motion'}</span>
      </div>
      {LIVE_3D && <div className="charger-controls">
        <div className="tabs two" aria-label="Simulated load strategy">
          <button aria-pressed={balanced} className={'tab' + (balanced ? ' active' : '')} onClick={() => setBalanced(true)}>Balanced</button>
          <button aria-pressed={!balanced} className={'tab' + (balanced ? '' : ' active')} onClick={() => setBalanced(false)}>Unmanaged</button>
        </div>
        <dl className="vp-readout">
          <div><dt>Bays in use</dt><dd>{s.occupied} / {s.total}</dd></div>
          <div><dt>Charging now</dt><dd>{s.live}</dd></div>
          {/* the whole argument for load balancing is this number going red */}
          <div><dt>Site draw</dt><dd className={s.over ? 'over' : ''}>{s.draw} kW</dd></div>
          {/* the read cycles bay to bay, so this is the plate under the camera now */}
          <div><dt>ANPR read</dt><dd className={s.plate && !s.permitted ? 'over' : ''}>
            {s.plate ? `${s.plate} ${s.permitted ? '· permit' : '· refused'}` : '—'}
          </dd></div>
        </dl>
      </div>}
    </div>
    <aside className="energy-margin">
      <h2>Five bays.<br />One supply.</h2>
      <p>Every charger shares the same electrical limit. The schedule has to account for the whole site.</p>
      <div className="supply-value"><strong>100</strong><span>kW<br />example site capacity</span></div>
      {LIVE_3D && <><div className={'supply-track' + (s.over ? ' over' : '')} role="meter" aria-label="Site draw as a percentage of capacity" aria-valuenow={s.draw} aria-valuemin={0} aria-valuemax={Math.max(100, s.draw)} aria-valuetext={`${s.draw} kW against a 100 kW site limit`}><i style={{width: Math.min(s.draw, 100) + '%'}} /></div><p className="supply-explanation">{balanced ? 'Balanced allocation keeps the simulated draw within the supply limit.' : 'Unmanaged allocation lets each permitted charger request its full rated power.'}</p></>}
      <dl className="energy-notes"><div><dt>Control</dt><dd>OCPP 2.0.1</dd></div><div><dt>Access</dt><dd>ANPR permit check</dd></div><div><dt>Model</dt><dd>Illustrative, not a live site</dd></div></dl>
    </aside>
    </div>
  )
}

/* Distinct openings and demonstrations; shared delivery content stays in services.js. */
const FEATURE = {
  'mobility-energy': { title: 'Every departure starts with a charge.', label: 'Mobility & Energy Systems', cta: ['capabilities', 'Explore the system'], hero: <ParkingCanvas />, kicker: 'One depot, one supply', story: ['Charge Point Management', 'Smart Load Balancing', 'Battery Telemetry', 'Depot Scheduling'], beats: ['Van 12 comes back at 21% and plugs in.', 'Five vans charge without passing the supply limit.', 'Every cell reports in while it charges.', 'Charged by six. Van 12 leaves first.'], capabilityTitle: 'The charging estate, end to end.', aboutTitle: 'Built from fleet telemetry.' },
  'software-digital': {
    title: 'Software built around the work.', label: 'Software & Digital Products', opening: <ProductWorkbench />, kicker: 'One product, built in our studio', story: ['Web Applications', 'Machine Learning and AI', 'Android and iOS Apps', 'System Architecture and Integration'], beats: ['It starts as code, written to your scope.', 'A model learns from your own operational data.', 'The same app, built for phone and tablet.', 'And it plugs into the systems you already run.'], capabilityTitle: 'What the product needs.', aboutTitle: 'Built to live with existing systems.',
    cta: ['blueprint', 'How it connects'],
    section: (
      <Section id="blueprint">
        <div className="sec-head">
          <h2>The application is only one end of the work.</h2>
          {/* no left/right here: the same three zones stack vertically on a phone */}
          <p>The systems you already run at one end, the applications we build at the other, and the architecture and integration work in between. Hover or focus either end to trace a route; click to keep it.</p>
        </div>
        <div className="bleed"><Blueprint /></div>
      </Section>
    ),
  },
  'engineering-consultancy': {
    title: 'Know what you’re committing to.', label: 'Engineering & Consultancy', opening: <DecisionBrief />, kicker: 'The decision, drawn to scale', story: ['Robotics Integration Strategy', 'Enterprise Architecture', 'Feasibility and Business Case', 'Vendor Selection'], beats: ['First, the site is measured as it really is.', 'Then the routes and zones are drawn onto the floor.', 'Three candidate robots, tested side by side.', 'One is recommended, and the case says why.'], capabilityTitle: 'The decisions we help you make.', deliveryTitle: 'The answer arrives as a document', aboutTitle: 'Advice with the working attached.',
    cta: ['assessment', 'How we choose'],
    section: (
      <Section id="assessment">
        <div className="sec-head">
          <h2>Change the priorities.<br />Question the shortlist.</h2>
          <p>
            A worked example of the scoring that ends up in a decision pack. The ratings below
            are invented; the method is not. Move the priorities and the order changes, along
            with the reason for it.
          </p>
        </div>
        <div className="bleed"><Assessment /></div>
      </Section>
    ),
  },
}

export default function ServicePage() {
  const s = byPath[useLocation().pathname]
  const { hero, capabilities, pipeline, about } = s
  const feature = FEATURE[s.slug] ?? { cta: ['capabilities', 'What we build'] }

  return (<div className={'service-page service-' + s.slug}>
    {/* the story's chapters are capabilities picked by title from services.js, each headed by a beat of the scene */}
    {feature.story && <FacilityStory script={s.slug} kicker={feature.kicker} chapters={feature.story.map((t, i) => {
      const [title, text] = capabilities.find(([c]) => c === t)
      return { label: title, title: feature.beats[i], text }
    })} />}

    <header className="wrap service-opening"><div className={'service-hero' + (feature.opening ? ' with-example' : '')}>
      <div className="service-intro">
        <p className="service-overline">{feature.label}</p>
        <h1>{feature.title}</h1>
        <p className="lead">{hero.lead}</p>
        <div className="hero-cta">
          <a className="btn primary" href="#contact">Start a conversation</a>
          <a className="btn" href={'#' + feature.cta[0]}>{feature.cta[1]}</a>
        </div>
      </div>
      {feature.opening}
    </div>
    {feature.hero}
    </header>

    {feature.section}

    <Section id="capabilities">
      <div className="sec-head">
        <h2>{feature.capabilityTitle}</h2>
      </div>
      <Capabilities items={capabilities} />
    </Section>

{pipeline && <Section id="delivery">
      <div className="sec-head">
        <h2>{feature.deliveryTitle}</h2>
      </div>
      <div className="pipe">
        {pipeline.map(([t, d], i) => (
          <div className="step" key={i}>
            <div className="n">{String(i + 1).padStart(2, '0')}</div>
            <div className="body"><h3>{t}</h3><p>{d}</p></div>
          </div>
        ))}
      </div>
    </Section>}

    {s.slug === 'mobility-energy' && <Section id="difference">
      <div className="sec-head"><h2>The timetable and the meter both matter.</h2></div>
      <div className="energy-boundaries"><article><h3>The connection is finite.</h3><p>Charging requests share the site supply. Allocation needs to respond as vehicles arrive, leave and finish charging.</p></article><article><h3>Vehicles have a next departure.</h3><p>Charge availability and departure windows belong in the same schedule.</p></article><article><h3>Sessions need a record.</h3><p>Energy, vehicle and charger data need to reconcile with the supplier bill.</p></article></div>
    </Section>}

    <Section id="about">
      <div className="sec-head">
        <h2>{feature.aboutTitle}</h2>
        <p>{about.lead}</p>
      </div>
      <div className="narrative">
        {about.body.map((para, i) => <p key={i}>{para}</p>)}
      </div>
    </Section>
  </div>)
}
