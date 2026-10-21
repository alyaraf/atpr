import { useState, useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SERVICES, byPath, HUB_SECTIONS } from '../services.js'
import { whenPresent } from './Section.jsx'

const NONE = []

export default function Navbar() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const menuRef = useRef(null)

  const active = byPath[pathname]
  const sections = pathname === '/' ? HUB_SECTIONS : (active?.sections ?? NONE)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const away = e => { if (!menuRef.current?.contains(e.target)) setOpen(false) }
    const esc = e => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('pointerdown', away); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc) }
  }, [open])

  // Highlights whichever section is under the navbar. rootMargin puts the trip
  // line just below the 64px bar so the active item matches what you're reading.
  useEffect(() => {
    setCurrent('')
    if (!sections.length) return
    let io
    // the last section is the latest to mount, so it gates the whole set
    const cancel = whenPresent(sections[sections.length - 1][0], () => {
      const els = sections.map(([id]) => document.getElementById(id)).filter(Boolean)
      if (!els.length) return
      io = new IntersectionObserver(entries => {
        const hit = entries.filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (hit) setCurrent(hit.target.id)
      }, { rootMargin: '-72px 0px -55% 0px' })
      els.forEach(el => io.observe(el))
    })
    return () => { cancel(); io?.disconnect() }
  }, [pathname, sections])

  return (
    <nav><div className="wrap nav-in">
      <Link className="brand" to="/">
        <img className="mark" src="/autonoma-mark.svg" alt="Autonoma Solutions" width="28" height="28" />
        <span className="brandtext">Autonoma&nbsp;Solutions</span>
      </Link>

      <div className="nav-links">
        <div className="menu" ref={menuRef}>
          <button
            className={'menu-btn' + (active ? ' on' : '')}
            aria-expanded={open}
            aria-haspopup="true"
            onClick={() => setOpen(o => !o)}
          >
            <span className="mb-label">{active ? active.short : 'Services'}</span>
            <svg className={'caret' + (open ? ' up' : '')} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          <div className={'menu-pop' + (open ? ' in' : '')} role="menu">
            {SERVICES.map(s => (
              <Link
                key={s.slug}
                to={'/' + s.slug}
                role="menuitem"
                className={'menu-item' + (pathname === '/' + s.slug ? ' active' : '')}
              >
                <span className="dot" />
                <span className="mi-name">{s.name}</span>
                <span className="mi-tag">{s.tag}</span>
              </Link>
            ))}
          </div>
        </div>

        {sections.map(([id, label]) => (
          <a
            key={id}
            href={'#' + id}
            className={current === id ? 'sec-on' : undefined}
          >{label}</a>
        ))}
      </div>

      <a className="btn primary" href="#contact">Contact Us</a>
    </div></nav>
  )
}
