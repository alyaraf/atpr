import { useEffect, useRef, useState } from 'react'

const reducedQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)')

// Fingertip position in hand.webp (720x1080), as % of the image.
const TIP = { x: 33, y: 10.5 }
// One cycle, in ms: lean in, press, touch, release, rest.
const T = { press: 1200, touch: 1550, release: 4600, off: 7000, cycle: 8000 }

/** Hero visual: the rendered hand photo pressing the glass, with the touch overlay on top. */
export default function HandHero() {
  const stage = useRef(null)
  const timers = useRef([])
  const [reduced, setReduced] = useState(() => reducedQuery().matches)
  const [active, setActive] = useState(true)
  const [press, setPress] = useState(0) // 0 resting, 1 pressed into the glass
  const [scrub, setScrub] = useState(false) // true while scroll is driving the press
  const [touch, setTouch] = useState({ on: false, n: 0 })

  useEffect(() => {
    const q = reducedQuery()
    const on = () => setReduced(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])

  // Pause when the hero is off screen or the tab is hidden.
  useEffect(() => {
    let visible = true
    const update = () => setActive(visible && !document.hidden)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update() })
    io.observe(stage.current)
    document.addEventListener('visibilitychange', update)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update) }
  }, [])

  const stop = () => { timers.current.forEach(clearTimeout); timers.current = [] }

  // from: ms into the cycle to start at (a click jumps straight to the press).
  const run = (from = 0) => {
    stop()
    const at = (ms, fn) => timers.current.push(setTimeout(fn, Math.max(0, ms - from)))
    if (from > 0) { setPress(0); setTouch((t) => ({ ...t, on: false })) }
    at(T.press, () => setPress(1))
    at(T.touch, () => setTouch((t) => ({ on: true, n: t.n + 1 })))
    at(T.release, () => setPress(0))
    at(T.off, () => setTouch((t) => ({ ...t, on: false })))
    at(T.cycle, () => run(0))
  }

  useEffect(() => {
    if (reduced || !active || scrub) { stop(); return }
    run(0)
    return stop
  }, [reduced, active, scrub])

  // Scrolling plays the same press: in over the first part of the hero, touch at the bottom of it.
  useEffect(() => {
    if (reduced) return
    let raf = 0
    let touched = false
    const pinned = window.matchMedia('(min-width: 901px)')
    const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
    const frame = () => {
      raf = 0
      // desktop pins the hero for 60vh of scroll (see .hero in styles.css); phones just scroll past
      const range = pinned.matches ? window.innerHeight * 0.6 : stage.current.offsetHeight * 0.55
      const p = Math.min(1, window.scrollY / range)
      if (p < 0.01) { setScrub(false); setPress(0); touched = false; setTouch((t) => ({ ...t, on: false })); return }
      setScrub(true)
      setPress(smooth(0.05, 0.4, p))
      const on = p > 0.35
      if (on !== touched) { touched = on; setTouch((t) => ({ on, n: on ? t.n + 1 : t.n })) }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [reduced])

  // The hand tilts a little towards the pointer.
  const tilt = (e) => {
    if (reduced) return
    const r = stage.current.getBoundingClientRect()
    stage.current.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`)
    stage.current.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`)
  }
  const untilt = () => { stage.current.style.setProperty('--rx', '0deg'); stage.current.style.setProperty('--ry', '0deg') }

  const onClick = () => { if (!reduced && !scrub) run(T.press - 150) }

  return (
    <div className="hero-visual">
      <div ref={stage} className="hand-stage" onClick={onClick} onPointerMove={tilt} onPointerLeave={untilt}>
        <div className={`hand-fig${scrub ? ' scrub' : ''}${reduced ? ' still' : ''}`} style={{ '--press': press }}>
          <img src="/img/hand.webp" alt="" width="720" height="1080" fetchpriority="high" />
          {/* outside the tilted image, so the 3D transform never rasterises the logo */}
          {(touch.on || reduced) && <Glass key={touch.n} still={reduced} />}
        </div>
        <p className="sr-only">
          A white robotic hand presses a glass screen. Where it touches, the Autonoma logo appears with a live reading from a warehouse robot.
        </p>
      </div>
    </div>
  )
}

/** Ripples, the logo drawing itself, and a few live tiles, placed at the fingertip. */
function Glass({ still }) {
  const at = (dx, dy) => ({ left: `calc(${TIP.x}% + ${dx}px)`, top: `calc(${TIP.y}% + ${dy}px)` })
  return (
    <div className={`touch ${still ? 'still' : 'on'}`} aria-hidden="true">
      <span className="ring" style={at(0, 0)} />
      <span className="ring" style={at(0, 0)} />
      <span className="ring" style={at(0, 0)} />
      <svg className="mark" viewBox="0 0 32 32" style={at(-120, -10)}>
        <defs>
          <linearGradient id="hgl" gradientUnits="userSpaceOnUse" x1="3" y1="29" x2="29" y2="3">
            <stop offset="0" stopColor="#0A2F5C" />
            <stop offset=".6" stopColor="#1A72B0" />
            <stop offset="1" stopColor="#2B4596" />
          </linearGradient>
          <mask id="hk" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
            <rect width="32" height="32" fill="#fff" />
            <circle cx="26.95" cy="5.05" r="4.5" fill="#000" />
          </mask>
        </defs>
        {/* geometry from the supplied mark-colour.svg */}
        <g mask="url(#hk)" fill="none" strokeWidth="3">
          <path className="lp" pathLength="80" stroke="url(#hgl)" d="M16 3 L10 3 A7 7 0 0 0 3 10 L3 22 A7 7 0 0 0 10 29 L22 29 A7 7 0 0 0 29 22 L29 16" />
          <path className="rn" stroke="#1A72B0" d="M16 3 L22 3 A7 7 0 0 1 29 10 L29 16" />
        </g>
        <circle className="dot" cx="26.95" cy="5.05" r="3" fill="#2B4596" />
      </svg>
      <span className="tile" style={at(-250, 60)}><span className="status-dot" />AMR-07 · docking</span>
      <span className="tile" style={at(70, 40)}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1A72B0" strokeWidth="2"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z" /></svg>
        Bay 4 · aisle C
      </span>
      <span className="tile" style={at(-210, 110)}>battery 18% · charging</span>
    </div>
  )
}
