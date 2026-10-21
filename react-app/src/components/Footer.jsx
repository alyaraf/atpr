import { Link } from 'react-router-dom'
import { SERVICES } from '../services.js'

export default function Footer() {
  return (
    <footer><div className="wrap">
      <div className="foot-top">
        <div>
          <Link className="brand" to="/">
            <img className="mark" src="/autonoma-mark.svg" alt="" width="26" height="26" />
            Autonoma Solutions
          </Link>
          <p className="foot-blurb">
            Engineering the connective layer between industrial hardware and the people who run it.
          </p>
          <a className="foot-mail" href="mailto:contact@autonomasolutions.uk">contact@autonomasolutions.uk</a>
        </div>

        <nav className="foot-links" aria-label="Services">
          <h3>Services</h3>
          {SERVICES.map(s => (
            <Link key={s.slug} to={'/' + s.slug}>
              <span className="dot" />{s.name}
            </Link>
          ))}
        </nav>

        <div className="foot-links">
          <h3>Registered office</h3>
          <address>Autonoma Solutions Ltd<br />124 City Road<br />London EC1V 2NX<br />United Kingdom</address>
        </div>
      </div>

      <div className="status-row foot-bottom">
        <span>&copy; 2026 Autonoma Solutions Ltd</span>
        <span>Incorporated 2026 in England and Wales &middot; Company No. 17416230</span>
      </div>
    </div></footer>
  )
}
