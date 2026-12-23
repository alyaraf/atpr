import { useState } from 'react'
import { Metal } from './Layout.jsx'
import { Link } from 'react-router-dom'
import FleonLogo from './FleonLogo.jsx'
import SkipStory from './SkipStory.jsx'
import { driveAt, chapterAt, END, QUARRY, FUEL_DEPOT, TUNNEL } from '../road.js'
import { useScrollScene, setText } from '../scrollScene.js'

const STILL_AT = 0.3 // the frame shown when motion is turned off: stopped beside EXC-12
const share = (d) => `${(d / END) * 100}%`
const units = (n) => `calc(${n.toFixed(2)} * var(--u))`

/** The fleet page's opening: scrolling drives one truck along a road, sideways, and ends on the map. */
export default function RoadTrip({ service: s }) {
  const [chapter, setChapter] = useState(0)

  const { track, stage } = useScrollScene((st) => {
    const $ = (sel) => st.querySelector(sel)
    const el = { hills: $('.hills'), trees: $('.trees'), dashes: $('.dashes'), world: $('.world'), speed: $('.r-speed'), fuel: $('.r-fuel'), signal: $('.r-signal'), done: $('.trip-done'), dot: $('.trip-dot'), fill: $('.trip-fill') }
    const wheels = [...st.querySelectorAll('.wheel')]
    const move = (node, n) => { node.style.transform = `translateX(${units(-n)})` }
    return (p) => {
      const { d, inTunnel, sent, stored, speed, fuel } = driveAt(p)
      // each layer repeats, so it only ever moves by one tile
      move(el.hills, (d * 0.15) % 240)
      move(el.trees, (d * 0.6) % 130)
      move(el.dashes, d % 16)
      move(el.world, d)
      for (const w of wheels) w.style.transform = `rotate(${((d / 4) * 57.3).toFixed(1)}deg)`
      setText(el.speed, `${speed} km/h`)
      setText(el.fuel, `fuel ${fuel}%`)
      setText(el.signal, inTunnel ? `No signal, ${stored} readings stored` : stored ? `Sending ${stored} stored readings` : 'Live over 4G')
      st.classList.toggle('offline', inTunnel)
      el.done.style.transform = `scaleX(${(d / END).toFixed(4)})`
      el.dot.style.transform = `translateX(${((d / END) * 100).toFixed(2)}%)`
      el.fill.style.transform = `scaleX(${sent.toFixed(4)})`
      setChapter(chapterAt(p))
    }
  }, STILL_AT)

  const on = (i) => `caption${chapter === i ? ' on' : ''}`
  return (
    <section className="story" id="story" ref={track} aria-labelledby="svc-h">
      <div className="story-stage road" ref={stage} data-chapter={chapter}>
        <div className="wrap road-top">
          <div className="captions">
            <div className={`${on(0)} wide`}>
              <FleonLogo />
              <div>
                <h1 id="svc-h"><Metal text={s.headline} phrase={s.metal} /></h1>
                <p>{s.lead}</p>
                <div className="btns">
                  <Link className="btn" to="/contact">Contact us</Link>
                  <Link className="btn secondary" to="/configurator">Open the fleet configurator</Link>
                  <SkipStory />
                </div>
              </div>
            </div>
            {s.story.map((c, i) => (
              <div className={on(i + 1)} key={c.title}>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="scene" aria-hidden="true">
          <div className="hills" />
          <div className="trees" />
          <div className="tarmac" />
          <div className="world">
            <div className="stop" style={{ left: `calc(${QUARRY} * var(--u) + var(--at))` }}>
              <span className="reading warn">EXC-12 · hydraulic pressure low · 3rd time</span>
              <img src="/img/excavator.svg" alt="" width="1000" height="409" />
            </div>
            <div className="stop" style={{ left: `calc(${FUEL_DEPOT} * var(--u) + var(--at))` }}>
              <span className="reading warn">TNK-04 · coolant 104 °C</span>
              <img src="/img/tanker.svg" alt="" width="1000" height="301" />
            </div>
            <div className="tunnel" style={{ left: `calc(${TUNNEL[0]} * var(--u) + var(--truck-mid))`, width: units(TUNNEL[1] - TUNNEL[0]) }}><i /></div>
          </div>
          <div className="dashes" />
          <div className="truck">
            <span className="tag"><b>TRK-31</b><span className="r-speed" /><span className="r-fuel" /></span>
            <span className="beam" />
            <img src="/img/tipper.svg" alt="" width="956" height="376" />
            <i className="wheel" style={{ left: '13.3%' }} />
            <i className="wheel" style={{ left: '29.2%' }} />
            <i className="wheel" style={{ left: '75.6%' }} />
          </div>
          <div className="device">
            <img src="/img/fleon-device.webp" alt="" width="720" height="800" />
            <span>Read-only CAN, GNSS, IMU</span>
          </div>
        </div>

        <ul className="fleet-map" aria-label="Units on the map">
          <li className="roads" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <path className="r1" d="M-150 60C-60 50 -10 62 14 52C38 42 46 24 58 13C70 2 110 -10 200 -30" />
              <path className="r1" d="M-6 -40C-4 -10 -2 8 6 21S40 60 62 75S130 110 200 104" />
              <path className="r2" d="M-150 104C-40 96 -10 92 4 83S52 58 60 43S90 34 200 40" />
              <path className="r2" d="M28 -40C24 0 22 60 36 140M82 -40C86 20 74 60 84 140" />
              <path className="trip" d="M14 52C38 42 46 24 58 13" />
            </svg>
          </li>
          {s.map.map((m, i) => (
            <li key={m.id} className={m.warn ? 'warn' : undefined} style={{ left: `${m.x}%`, top: `${m.y}%`, '--i': i }}>
              <b>{m.id}</b>{m.text}
            </li>
          ))}
        </ul>

        <div className="trip-bar" aria-hidden="true">
          <div className="wrap">
            <div className="trip-key">
              <span className="r-signal">Live over 4G</span>
              <span>Illustrative route, simulated data</span>
            </div>
            <div className="trip-line">
              <div className="trip-done" />
              <div className="trip-gap" style={{ left: share(TUNNEL[0]), width: share(TUNNEL[1] - TUNNEL[0]) }}><div className="trip-fill" /></div>
              <div className="trip-dot" />
            </div>
            <div className="trip-stops">
              <span style={{ left: share(QUARRY) }}>Quarry</span>
              <span style={{ left: share(FUEL_DEPOT) }}>Fuel depot</span>
              <span style={{ left: share((TUNNEL[0] + TUNNEL[1]) / 2) }}>Tunnel</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
