import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SERVICES } from '../services.js'
import { LIVE_3D } from './Section.jsx'

/* Four chapters scroll over one pinned 3D facility (facility.js). Each chapter
   is a full screen tall; k is how far through them we are, with chapter i centred
   at k = i + 0.5. Reduced-motion visitors get the cards without the scene. */
export default function FacilityStory() {
  const root = useRef(null), stage = useRef(null)
  const [chapter, setChapter] = useState(0)

  useEffect(() => {
    if (!LIVE_3D) return
    let scene = null, alive = true
    const onScroll = () => {
      const k = Math.min(Math.max(-root.current.getBoundingClientRect().top / innerHeight + 0.5, -0.5), 3.5)
      root.current.style.setProperty('--k', k)
      setChapter(Math.min(Math.max(Math.floor(k), 0), 3))
      scene?.setProgress(k)
    }
    import('../facility.js').then(m => { if (alive) { scene = m.mountFacility(stage.current); onScroll() } })
    addEventListener('scroll', onScroll, { passive: true }); onScroll()
    return () => { alive = false; removeEventListener('scroll', onScroll); scene?.dispose() }
  }, [])

  const goTo = i => document.getElementById('story-' + i)?.scrollIntoView()

  return (
    <section id="story" ref={root} className={'story' + (LIVE_3D ? '' : ' flat')} aria-label="Our four services">
      {LIVE_3D && <div className="story-stage" ref={stage}>
        <p className="story-kicker">One facility, four services</p>
        <ol className="story-progress">
          {SERVICES.map((s, i) => (
            <li key={s.slug} className={i === chapter ? 'on' : ''} style={{ '--i': i }}>
              <button type="button" onClick={() => goTo(i)}>
                <span>{String(i + 1).padStart(2, '0')}</span>{s.short}
              </button>
              <i aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>}
      <div className="story-steps">
        {SERVICES.map((s, i) => (
          <article key={s.slug} id={'story-' + i} className="story-step">
            <div className="story-card">
              <p className="story-num">{String(i + 1).padStart(2, '0')} / {String(SERVICES.length).padStart(2, '0')}</p>
              <h2>{s.name}</h2>
              <p>{s.blurb}</p>
              <Link to={'/' + s.slug} className="btn">Explore {s.short} &rarr;</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
