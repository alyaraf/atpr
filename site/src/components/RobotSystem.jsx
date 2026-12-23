import { useRef, useState } from 'react'
import { Metal } from './Layout.jsx'
import { Link } from 'react-router-dom'

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Screens captured from our Warehouse Intelligence system. How they were made is in site/PHOTOS.md.
const SCREENS = [
  { img: 'fleet', alt: 'A list of robots with status, battery and time of last report', title: 'Every robot in one list', text: 'We read status, battery and position from the fleet manager your robots already use. It stays in control of them.' },
  { img: 'map', alt: 'A floor map with paths, stations and parked robots', title: 'Your floor plan, live', text: 'Paths, stations, shelves and lifts are drawn from your own site map, one floor at a time, in 2D or 3D.' },
  { img: 'perf', alt: 'Robot performance: orders done, average executing time and a row for each robot', title: 'How each robot is doing', text: 'Orders done, driving time, waiting time and faults for every robot over the last seven days.' },
]

/** The robots page's opening: our own system, recorded while it runs. */
export default function RobotSystem({ service: s }) {
  const video = useRef(null)
  const [playing, setPlaying] = useState(!still)
  return (
    <>
      <section className="section system" aria-labelledby="svc-h">
        <div className="wrap">
          <div>
            <h1 id="svc-h"><Metal text={s.headline} phrase={s.metal} /></h1>
            <p className="lead">{s.lead}</p>
            <div className="btns">
              <Link className="btn" to="/contact">Contact us</Link>
              <a className="btn secondary" href="#screens">See the screens</a>
            </div>
          </div>
          <figure>
            <div className="laptop">
              <video ref={video} src="/video/robots-3d.mp4" poster="/img/system-3d.webp" width="1280" height="690" autoPlay={!still} muted loop playsInline
                onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
                aria-label="Screen recording: eight robots driving to their stations on a 3D floor map, each with its name above it" />
            </div>
            <figcaption>
              <span>Our Warehouse Intelligence system, recorded with simulated robots</span>
              <button className="textlink" type="button" onClick={() => (playing ? video.current.pause() : video.current.play())}>{playing ? 'Pause' : 'Play'}</button>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="section pale screens" id="screens" aria-labelledby="screens-h">
        <div className="wrap">
          <h2 id="screens-h">What your team sees</h2>
          <ol>
            {SCREENS.map((c) => (
              <li key={c.img}>
                <img src={`/img/system-${c.img}.webp`} alt={c.alt} width="1040" height="780" loading="lazy" />
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}
