import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import Contact from './Contact.jsx'
import { whenPresent } from './Section.jsx'
import { byPath } from '../services.js'

/* Hub copy is read out of index.html once, before any route rewrites it, so the
   homepage title and description are still defined in exactly one place. */
const SITE = 'https://autonomasolutions.uk'
const HUB_TITLE = document.title
const HUB_DESC = document.querySelector('meta[name="description"]').content
const meta = sel => document.querySelector(sel)

export default function Layout() {
  const { pathname } = useLocation()

  // Five routes served from one index.html; without this every one of them
  // reports the homepage title, description and canonical URL.
  useEffect(() => {
    const s = byPath[pathname]
    const known = Boolean(s) || pathname === '/'
    document.title = s ? `${s.name} · Autonoma Solutions`
      : known ? HUB_TITLE : `Page not found · Autonoma Solutions`
    meta('meta[name="description"]').content = s ? s.blurb : HUB_DESC
    meta('link[rel="canonical"]').href = SITE + (known ? pathname : '/')
    // the SPA rewrite answers unknown URLs with 200, so say noindex explicitly
    meta('meta[name="robots"]').content = known ? 'index,follow' : 'noindex,follow'
  }, [pathname])

  // Router keeps scroll position across navigations, so a new page starts at the
  // top. In-page #links are the browser's job - stay out of their way, or this
  // fights the native smooth scroll and lands halfway.
  useEffect(() => { if (!location.hash) scrollTo({ top: 0 }) }, [pathname])

  /* The one case the browser cannot do itself: landing on /route#section where
     the route is code-split, so the section is not in the DOM when the browser
     goes looking. Waits on the display face as well - it arrives after first
     paint and moves every heading under it, which is what made this land short.
     Mount only; whenPresent gives up on its own after 4s. */
  useEffect(() => {
    const id = location.hash.slice(1)
    if (id) document.fonts.ready.then(() => whenPresent(id, el => el.scrollIntoView()))
  }, [])

  return (
    /* Plain div: a transform here would break the sticky navbar. */
    <div>
      <Navbar />
      <main>
        <Outlet />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
