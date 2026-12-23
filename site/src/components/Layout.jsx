import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { company, services } from '../content.js'
import Icon from './Icon.jsx'

const SITE = 'https://autonomasolutions.uk'

/** Sets the page title, description, canonical and Open Graph tags. */
export function useHead({ title, description }) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = title
    const set = (sel, attr, key, val) => {
      let el = document.head.querySelector(sel)
      if (!el) {
        el = document.createElement(sel.startsWith('link') ? 'link' : 'meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
      }
      el.setAttribute(sel.startsWith('link') ? 'href' : 'content', val)
    }
    set('meta[name="description"]', 'name', 'description', description)
    set('meta[property="og:title"]', 'property', 'og:title', title)
    set('meta[property="og:description"]', 'property', 'og:description', description)
    set('meta[property="og:url"]', 'property', 'og:url', SITE + pathname)
    set('link[rel="canonical"]', 'rel', 'canonical', SITE + pathname)
  }, [title, description, pathname])
}

/** Text with one phrase in the metallic brand blue. Use it on one phrase per page, never on section headings. */
export function Metal({ text, phrase }) {
  const [before, after] = text.split(phrase)
  return <>{before}<span className="metal">{phrase}</span>{after}</>
}

/** A page section with an optional heading and intro. */
export function Section({ title, intro, pale, tight, children, id, headingLevel = 2 }) {
  const H = `h${headingLevel}`
  return (
    <section className={`section${pale ? ' pale' : ''}${tight ? ' tight' : ''}`} id={id} aria-labelledby={id ? `${id}-h` : undefined}>
      <div className="wrap">
        {title && (
          <div className="section-head">
            <H id={id ? `${id}-h` : undefined}>{title}</H>
            {intro && <p className="lead">{intro}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

function Nav() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const [dd, setDd] = useState(false)
  const ddRef = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => { setOpen(false); setDd(false) }, [pathname])
  useEffect(() => {
    if (!dd) return
    const close = (e) => { if (!ddRef.current?.contains(e.target)) setDd(false) }
    const esc = (e) => { if (e.key === 'Escape') { setDd(false); ddRef.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [dd])

  return (
    <header className={`nav${solid || open ? ' solid' : ''}`}>
      <nav className="wrap" aria-label="Main">
        <Link to="/" className="logo" aria-label="Autonoma Solutions, home">
          <img src="/logo/colour.svg" alt="" width="216" height="34" />
        </Link>
        <button className="navbtn menu-toggle" aria-expanded={open} aria-controls="nav-top" onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} className="" /> Menu
        </button>
        <ul className={`top${open ? ' open' : ''}`} id="nav-top">
          <li
            className="dd"
            ref={ddRef}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDd(false) }}
          >
            <button className="navbtn" aria-expanded={dd} aria-controls="nav-services" onClick={() => setDd(!dd)}>
              Services <Icon name="chevron" size={16} className="" />
            </button>
            {dd && (
              <ul className="dd-menu" id="nav-services">
                {services.map((s) => (
                  <li key={s.slug}>
                    <NavLink to={`/${s.slug}`}>
                      {s.name}
                      <small>{s.menu}</small>
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </li>
          <li><NavLink to="/configurator">Fleet configurator</NavLink></li>
          <li><NavLink to="/about">About</NavLink></li>
          <li><Link to="/contact" className="btn">Contact us</Link></li>
        </ul>
      </nav>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="cols">
          <div>
            <Link to="/" className="logo" aria-label="Autonoma Solutions, home">
              <img src="/logo/dark.svg" alt="" width="216" height="34" />
            </Link>
            <p>{company.oneLine}</p>
          </div>
          <div>
            <h2>Services</h2>
            <ul>
              {services.map((s) => <li key={s.slug}><Link to={`/${s.slug}`}>{s.name}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2>Company</h2>
            <ul>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/configurator">Fleet configurator</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h2>Contact</h2>
            <ul>
              <li><a href={`mailto:${company.email}`}>{company.email}</a></li>
              <li>{company.address}</li>
            </ul>
          </div>
        </div>
        <div className="legal">
          <span>© {new Date().getFullYear()} {company.legal}, {company.address}</span>
          <span>{company.tagline}</span>
        </div>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const at = hash && document.getElementById(hash.slice(1))
    if (at) at.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
