import { Link } from 'react-router-dom'
import { useHead } from '../components/Layout.jsx'

export default function NotFound() {
  useHead({ title: 'Page not found | Autonoma Solutions', description: 'This page does not exist.' })
  return (
    <section className="section" aria-labelledby="nf-h">
      <div className="wrap split">
        <div>
          <p className="label">Error 404</p>
          <h1 id="nf-h">We cannot find this page.</h1>
          <p className="lead">The address may be old or mistyped. The rest of the site is where you left it.</p>
          <div className="btns">
            <Link className="btn" to="/">Back to the home page</Link>
            <Link className="btn secondary" to="/contact">Contact us</Link>
          </div>
        </div>
        <img src="/logo/mark-colour.svg" alt="" width="320" height="320" style={{ justifySelf: 'center' }} />
      </div>
    </section>
  )
}
