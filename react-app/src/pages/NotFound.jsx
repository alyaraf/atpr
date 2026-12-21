import { Link } from 'react-router-dom'
import { SERVICES } from '../services.js'

/* Unknown URLs used to redirect to the hub, which reads to a visitor as a
   broken link and to a crawler as a soft 404. Layout marks this route noindex. */
export default function NotFound() {
  return (
    <header className="wrap"><div className="svc-hero reveal in">
      <div>
        <h1>That page does not exist</h1>
        <p className="lead">
          The link may be out of date, or the address mistyped. Everything we publish is
          reachable from the five service pages below.
        </p>
        <div className="hero-cta">
          <Link className="btn primary" to="/">Back to the hub</Link>
        </div>
      </div>
      <ul className="hub-index" aria-label="Service index">
        {SERVICES.map((s, i) => (
          <li key={s.slug} style={{ '--i': i }}>
            <Link to={'/' + s.slug}>
              <span className="nm">{s.short}</span>
              <span className="dot" />
            </Link>
          </li>
        ))}
      </ul>
    </div></header>
  )
}
