import { useState, useEffect, useRef } from 'react'

/* Read once on mount rather than watched.
   ponytail: no resize listener until someone asks for one. */
export const LIVE_3D = !matchMedia('(prefers-reduced-motion: reduce)').matches

function useReveal() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return [ref, seen]
}

export default function Section({ id, children }) {
  const [ref, seen] = useReveal()
  return (
    <section id={id} ref={ref} className={'wrap reveal' + (seen ? ' in' : '')}>
      <div className="section-body">{children}</div>
    </section>
  )
}

// scrolls to a section on the current page; html{scroll-behavior:smooth} does the easing
export const go = id => document.getElementById(id)?.scrollIntoView()

/* Sections belonging to a lazily-loaded route are not in the DOM when a route
   effect first runs, so poll briefly rather than giving up on the first miss.
   Returns a cancel function. */
export function whenPresent(id, cb) {
  const el = document.getElementById(id)
  if (el) { cb(el); return () => {} }
  const started = Date.now()
  const t = setInterval(() => {
    const found = document.getElementById(id)
    if (found) { clearInterval(t); cb(found) }
    else if (Date.now() - started > 4000) clearInterval(t)
  }, 120)
  return () => clearInterval(t)
}

/* Shared content primitives accept tuples from services.js or page-local data. */

export const Capabilities = ({ items }) => (
  <ol className="capabilities">
    {items.map(([title, desc]) => (
      <li key={title}>
        <h3>{title}</h3><p>{desc}</p>
      </li>
    ))}
  </ol>
)

export const Matrix = ({ head, rows, style }) => (
  <div className="matrix" style={style} role="table" aria-label={head.join(' / ')}>
    <div className="mrow mhead" role="row"><div role="columnheader">{head[0]}</div><div role="columnheader">{head[1]}</div><div role="columnheader" className="u">{head[2]}</div></div>
    {rows.map((m, i) => (
      <div className="mrow" key={i} role="row">
        <div className="feat" role="rowheader">{m[0]}</div><div className="legacy" role="cell">{m[1]}</div><div className="unified" role="cell"><b>{m[2]}</b></div>
      </div>
    ))}
  </div>
)
