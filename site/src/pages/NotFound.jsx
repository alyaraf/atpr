import { Link } from 'react-router-dom'
import { useHead } from '../components/Layout.jsx'
import Drawing from '../components/Drawing.jsx'

export default function NotFound() {
  useHead({ title: 'Page not found | Autonoma Solutions', description: 'This page does not exist.' })
  return (
    <section className="section" aria-labelledby="nf-h">
      <div className="glow tr" aria-hidden="true" />
      <div className="wrap split">
        <div>
          <p className="label">Error / 404</p>
          <h1 id="nf-h">This page has left the geofence.</h1>
          <p className="lead">The address may be old or mistyped. The rest of the site is where you left it.</p>
          <p className="reading" style={{ marginTop: 8 }}>PAGE-404 · last seen: unknown</p>
          <div className="btns">
            <Link className="btn" to="/">Back to the home page</Link>
            <Link className="btn secondary" to="/contact">Contact us</Link>
          </div>
        </div>
        <Drawing name="site" />
      </div>
    </section>
  )
}
