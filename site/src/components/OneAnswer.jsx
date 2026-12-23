import { useState } from 'react'
import { Metal } from './Layout.jsx'
import { Link } from 'react-router-dom'
import SkipStory from './SkipStory.jsx'
import { chapterAt, moving } from '../ledger.js'
import { mountLedger } from '../ledgerScene.js'
import { useScrollScene } from '../scrollScene.js'

const STILL_AT = 1 // the frame shown when motion is turned off: the laptop with the last word on it

/** The software page's opening: scrolling goes into the laptop, where one app turns into the next. */
export default function OneAnswer({ service: s }) {
  const [chapter, setChapter] = useState(0)

  const { track, stage } = useScrollScene((st) => {
    const ledger = mountLedger(st.querySelector('.desk-view'))
    const draw = (p) => {
      ledger.draw(p)
      st.classList.toggle('moving', moving(p))
      setChapter(chapterAt(p))
    }
    draw.stop = ledger.stop
    return draw
  }, STILL_AT)

  const on = (i) => `caption${chapter === i ? ' on' : ''}`
  return (
    <section className="story" id="story" ref={track} aria-labelledby="svc-h">
      <div className="story-stage desk" ref={stage} data-chapter={chapter}>
        <div className="wrap desk-top">
          <div className="captions">
            <div className={`${on(0)} wide`}>
              <h1 id="svc-h"><Metal text={s.headline} phrase={s.metal} /></h1>
              <p>{s.lead}</p>
              <div className="btns"><Link className="btn" to="/contact">Contact us</Link><SkipStory /></div>
            </div>
            {s.story.map((c, i) => (
              <div className={on(i + 1)} key={c.title}>
                <p className="label">{c.label}</p>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="desk-view" aria-hidden="true">
          <canvas />
          <div className="desk-box" />
        </div>
        <p className="desk-note">Illustrative screens, simulated data</p>
      </div>
    </section>
  )
}
