import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LIVE_3D } from './Section.jsx'

/* Chapters scroll over one pinned 3D facility (facility.js), which runs the
   camera script named by `script`. Each chapter is a full screen tall; k is how
   far through them we are, with chapter i centred at k = i + 0.5.
   chapters: [{ label, title, text, to?, cta?, extra? }]. Reduced-motion visitors get
   the chapters as plain text, without the scene. */
export default function FacilityStory({ script, kicker, chapters }) {
  const root = useRef(null), stage = useRef(null), bar = useRef(null)
  const [chapter, setChapter] = useState(0)
  const n = chapters.length

  useEffect(() => {
    if (!LIVE_3D) return
    let scene = null, alive = true
    // --k lives on the progress bar only: on the section it restyled every card on every scroll event
    const onScroll = () => {
      // a frame with no height yet (a hidden tab or pane) gives 0 / 0, and a NaN k never recovers
      const k = Math.min(Math.max(-root.current.getBoundingClientRect().top / Math.max(innerHeight, 1) + 0.5, -0.5), n + 0.5)
      bar.current.style.setProperty('--k', k)
      setChapter(Math.min(Math.max(Math.floor(k), 0), n - 1))
      scene?.setProgress(k)
    }
    import('../facility.js').then(m => { if (alive) { scene = m.mountFacility(stage.current, script); onScroll() } })
    addEventListener('scroll', onScroll, { passive: true }); onScroll()
    return () => { alive = false; removeEventListener('scroll', onScroll); scene?.dispose() }
  }, [script, n])

  const num = i => String(i + 1).padStart(2, '0')
  const goTo = i => document.getElementById('story-' + i)?.scrollIntoView()

  return (
    <section id="story" ref={root} className={'story' + (LIVE_3D ? '' : ' flat')} aria-label={kicker}>
      {LIVE_3D && <div className="story-stage" ref={stage}>
        <ol className="story-progress" ref={bar} style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
          {chapters.map((c, i) => (
            <li key={c.title} className={i === chapter ? 'on' : ''} style={{ '--i': i }}>
              <button type="button" onClick={() => goTo(i)}><span>{num(i)}</span>{c.label}</button>
              <i aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>}
      <div className="story-steps">
        {chapters.map((c, i) => (
          <article key={c.title} id={'story-' + i} className="story-step">
            <div className="story-copy">
              <p className="story-num">{num(i)} <span>/ {num(n - 1)}</span></p>
              <h2>{c.title}</h2>
              <p>{c.text}</p>
              <div className="story-actions">
                {c.extra}
                {c.to && <Link to={c.to} className="story-link">{c.cta} <span aria-hidden="true">&rarr;</span></Link>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
