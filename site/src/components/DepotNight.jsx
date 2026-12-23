import { useState } from 'react'
import { Metal } from './Layout.jsx'
import { Link } from 'react-router-dom'
import SkipStory from './SkipStory.jsx'
import { buses, night, unmanaged, stateAt, timeAt, chapterAt, clock, LIMIT, END } from '../depot.js'
import { useScrollScene, clamp, setText as text } from '../scrollScene.js'

const STILL_AT = 0.42 // the frame shown when motion is turned off: bus 214 plugged in at 0 kW

/* Load chart, drawn once in minutes by kW; the scene only uncovers it. */
const TOP = 380
const line = (rows) => rows.slice(0, -1).map((r, i) => `${i ? 'L' : 'M'}${i * 5} ${(TOP - r.load).toFixed(1)}`).join('')
const LOAD = line(night)
const UNMANAGED = line(unmanaged)
const HOURS = [0, 120, 240, 360, 480, 600]

/** The energy page's opening: one night in a depot, played by scrolling. */
export default function DepotNight({ service: s }) {
  const [chapter, setChapter] = useState(0)

  const { track, stage } = useScrollScene((st) => {
    const $ = (sel) => st.querySelector(sel)
    const bays = [...st.querySelectorAll('.bay')].map((el) => ({
      el, bus: el.querySelector('.bus'), fill: el.querySelector('.charge'), soc: el.querySelector('.soc'), kw: el.querySelector('.kw'),
    }))
    const el = { clock: $('.night-clock'), dawn: $('.sky-dawn'), dusk: $('.sky-dusk'), stars: $('.stars'), moon: $('.moon'), load: $('.load-now'), done: $('.chart-done'), head: $('.playhead') }

    return (p) => {
      const t = timeAt(p)
      const { soc, kw, load } = stateAt(t)
      const leave = clamp((p - 0.93) / 0.07)
      bays.forEach((b, i) => {
        const { plug, id } = buses[i]
        // drives in over the 22 minutes before it is plugged in, easing to a stop
        const away = plug ? 1 - clamp((t - plug + 24) / 22) : 0
        const out = id === '214' ? leave * leave : 0
        b.bus.style.transform = `translateX(${(-away * away * 110 + out * 60).toFixed(2)}vw)`
        b.fill.style.transform = `scaleX(${(soc[i] / 100).toFixed(4)})`
        b.el.classList.toggle('plugged', t >= plug && out === 0)
        b.el.classList.toggle('charging', kw[i] > 0)
        text(b.soc, t >= plug ? `${Math.round(soc[i])}%` : 'on route')
        text(b.kw, out ? 'departed' : t >= END ? 'ready' : t >= plug ? `${Math.round(kw[i])} kW` : '')
      })
      text(el.clock, clock(t))
      text(el.load, `${Math.round(load)} kW`)
      const x = t / END
      el.dusk.style.opacity = clamp(1 - t / 150)
      el.dawn.style.opacity = clamp((t - 560) / 140)
      el.stars.style.opacity = Math.min(clamp((t - 60) / 120), clamp((660 - t) / 100))
      el.moon.style.transform = `translate(${(x * 50).toFixed(2)}cqw, ${(-Math.sin(x * Math.PI) * 7).toFixed(2)}cqh)`
      el.done.style.clipPath = `inset(0 ${((1 - x) * 100).toFixed(2)}% 0 0)`
      el.head.style.transform = `translateX(${(x * 100).toFixed(2)}%)`
      setChapter(chapterAt(p))
    }
  }, STILL_AT)

  const on = (i) => `caption${chapter === i ? ' on' : ''}`
  return (
    <section className="story" id="story" ref={track} aria-labelledby="svc-h">
      <div className="story-stage depot" ref={stage} data-chapter={chapter}>
        <div className="sky" aria-hidden="true">
          <div className="sky-dusk" />
          <div className="sky-dawn" />
          <div className="stars" />
          <div className="moon" />
        </div>

        <div className="wrap night-top">
          <div className="captions">
            <div className={on(0)}>
              <h1 id="svc-h"><Metal text={s.headline} phrase={s.metal} /></h1>
              <p>{s.lead}</p>
              <div className="btns"><Link className="btn" to="/contact">Contact us</Link><SkipStory /></div>
            </div>
            {s.story.map((c, i) => (
              <div className={on(i + 1)} key={c.title}>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
              </div>
            ))}
          </div>
          <div className="night-clock" aria-hidden="true">18:00</div>
        </div>

        <div className="yard" aria-hidden="true">
          {buses.map((b) => (
            <div className={`bay bay-${b.id}`} key={b.id}>
              <div className="charger"><i />Charger {b.charger}</div>
              <div className="cable"><i /><i /></div>
              <div className="bus">
                <div className="hull"><div className="charge" /></div>
                <div className="lines" />
              </div>
              <div className="plate"><span>Bus {b.id}</span><span className="soc" /><span className="kw" /></div>
              {b.id === '214' && (
                <div className="verdict">
                  <p><span>Charger 4 says</span><b>Session active</b></p>
                  <p className="v-now"><span>Battery says</span><b>31%, 0 kW</b></p>
                  <p className="v-next"><span>At 05:40</span><b>31%, needs 86%</b></p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="chart" aria-hidden="true">
          <div className="wrap">
            <div className="chart-key">
              <span>Depot load <b className="load-now" /></span>
              <span className="k-limit">Site limit {LIMIT} kW</span>
              <span className="k-un">If every bus charged on arrival</span>
              <span className="k-note">Illustrative depot, simulated data</span>
            </div>
            <div className="chart-plot">
              <svg viewBox={`0 0 ${END} ${TOP}`} preserveAspectRatio="none">
                <path className="un" d={UNMANAGED} />
                <path className="limit" d={`M0 ${TOP - LIMIT}H${END}`} />
              </svg>
              <svg className="chart-done" viewBox={`0 0 ${END} ${TOP}`} preserveAspectRatio="none">
                <path className="area" d={`${LOAD}V${TOP}H0Z`} />
                <path className="load" d={LOAD} />
              </svg>
              <div className="playhead" />
            </div>
            <div className="chart-hours">
              {HOURS.map((h) => <span key={h} style={{ left: `${(h / END) * 100}%` }}>{clock(h)}</span>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
