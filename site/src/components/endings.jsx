// What follows the scroll scene on each service page. The four are laid out differently on purpose; only the questions are shared.
import { Link } from 'react-router-dom'
import FleonLogo from './FleonLogo.jsx'
import Drawing from './Drawing.jsx'
import BandPhoto from './BandPhoto.jsx'
import DeviceView from './DeviceView.jsx'
import LoopVideo from './LoopVideo.jsx'
import { minuteAt, clock, PICKED, STOPPED, ARRIVED, SCANNED, UNPLUGGED, DOCKED, ALERT_MIN } from '../floor.js'
import { buses, clock as nightClock, FAULT_FIXED } from '../depot.js'

/** Questions and answers as open text. */
function Answers({ items, className = '' }) {
  return (
    <dl className={`answers ${className}`}>
      {items.map((f) => <div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>)}
    </dl>
  )
}
const HowLink = () => <Link to="/#how">how a project runs</Link>

/* ---------- fleet: the device, one alert, the configurator ---------- */

const SPEC = [
  ['Reads', 'All available CAN bus signals, over SAE J1939 and UDS: engine, hydraulics, transmission, fuel, battery, emissions and fault codes'],
  ['Adds', 'Position (GNSS) and motion (IMU)'],
  ['Sends to the vehicle', 'Nothing, it is read-only'],
  ['Connection', 'Encrypted 4G'],
  ['With no signal', 'Stores the readings and uploads them later'],
  ['Updates', 'Over the air'],
]

// each vehicle's length in metres, so the row is drawn to one scale
const LINE_UP = [['car', 4.6], ['van', 6], ['bus', 12], ['tipper', 8.6], ['tanker', 11], ['excavator', 9.5], ['loader', 8.3]]

// the marked vehicles in photo-highway, in pixels of the picture
const TRACKED = [[777, 118], [543, 283], [310, 580]]

function Fleet({ service: s }) {
  return (
    <>
      <section className="section any-fleet">
        <div className="wrap">
          <div className="any-fleet-text">
            <h2>Whatever is in your fleet, we can manage it</h2>
            <div>
              <p>Cars, vans, buses, trucks, tankers, trailers and heavy machines, whether they run on petrol, diesel or electricity. They all go into the same system. Choose yours to see what FLEON can tell you about each one.</p>
              <Link className="btn" to="/configurator">Open the fleet configurator</Link>
            </div>
          </div>
          <div className="line-up" aria-hidden="true">
            {LINE_UP.map(([name, metres]) => <span key={name} style={{ '--m': metres }}><Drawing name={name} /></span>)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap device-spec">
          <DeviceView />
          <div>
            <h2>The device</h2>
            <table>
              <tbody>{SPEC.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section warning">
        <div className="wrap">
          <div>
            <h2>From a warning to a finished repair</h2>
            <p>Each machine has a health score out of 100 and an estimated chance of breaking down in the next 7, 30 and 90 days. Open the score and you see what lowered it, and by how much.</p>
            <p>One click turns the warning into a work order. The technician does the job from a phone and says whether the problem was real, so you can see how often the warnings are right.</p>
          </div>
          <LoopVideo src="/video/fleon.mp4" poster="/img/fleon-still.webp" width="1080" height="1320"
            label="How FLEON works, with sample data: a wheel loader turns red on the live map, its coolant runs hotter than normal for that machine, FLEON shows its health and the reasons, one click opens a work order, and a report shows the whole fleet" />
        </div>
      </section>

      <section className="section hours">
        <div className="wrap">
          <h2>How many vehicles are due for a service?</h2>
          <div className="hours-pair">
            <p><b>3</b>in the workshop records</p>
            <p><b>7</b>by the vehicles’ own readings</p>
          </div>
          <div className="hours-text">
            <div className="tracked">
              <img className="photo" src="/img/photo-highway.webp" alt="A motorway crossing a railway, seen from above, with rings marking three of the vehicles" width="1200" height="866" loading="lazy" />
              <svg viewBox="0 0 1200 866" aria-hidden="true">
                {TRACKED.map(([x, y]) => (
                  <g key={x} transform={`translate(${x} ${y})`}>
                    <circle r="58" />
                    <path d="M-37 -21A43 43 0 0 1 21 -37M37 21A43 43 0 0 1 -21 37" />
                  </g>
                ))}
              </svg>
            </div>
            <div>
            <p>In this fleet of 42, four vehicles have passed their service and nobody has planned it. The workshop records were last updated at the previous job, and the vehicles have kept working since. It happens with trucks, buses, vans and heavy machines, whether you count kilometres or engine hours.</p>
            <p>FLEON reads the distance and engine hours from each vehicle and compares them with your records. When they disagree, it raises an alert that shows both numbers, the likely cause, how confident it is and what it suggests. Your team decides what to do about it.</p>
            <p className="muted">Example with simulated data.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section fit">
        <div className="wrap">
          <div className="fit-head">
            <div>
              <h2>Work out what your vehicles need</h2>
              <p>Pick a vehicle in the configurator, choose what you want to know about it and see where each sensor goes. You can send the result to us, and we will reply with questions or a quote.</p>
              <Link className="btn" to="/configurator">Open the fleet configurator</Link>
            </div>
            <div className="fit-truck" aria-hidden="true">
              <Drawing name="tipper" />
              <span style={{ left: '93%', top: '-32%', height: '62%' }}>AI dash camera</span>
              <span style={{ left: '80%', top: '-14%', height: '61%' }}>Telematics unit</span>
              <span className="below" style={{ left: '62%', top: '68%', height: '48%' }}>Fuel level sensor</span>
            </div>
          </div>
          <Answers items={s.faqs} className="three" />
        </div>
      </section>
    </>
  )
}

/* ---------- robots: one order's log, drawn to scale ---------- */

const at = (p) => minuteAt(p)
const LOG = [
  [at(0.21), 'robot', 'AMR-07 assigned to order 4471'],
  [at(PICKED[1]), 'robot', 'Tote loaded'],
  [at(STOPPED[0]), 'robot', 'Stopped, aisle blocked by BX-12'],
  [at(STOPPED[1]), 'robot', 'Moving again'],
  [at(ARRIVED), 'robot', 'Arrived at station 3, trip complete'],
  [ALERT_MIN, 'alert', 'Shift lead told that the order is waiting'],
  [at(SCANNED), 'scan', 'Station 3 scans the tote'],
  [at(UNPLUGGED), 'robot', 'Leaves for the charger'],
  [at(DOCKED), 'robot', 'Charging'],
]
const FIRST = LOG[0][0]
const row = (m) => ({ '--m': m - FIRST })

function Robots({ service: s }) {
  return (
    <>
      <section className="section">
        <div className="wrap">
          <div className="log-head">
            <h2>Order 4471, minute by minute</h2>
            <p>The left column comes from the robot supplier’s system and the right one from the warehouse system. Each is correct, but you need both to see that the order stood still for nine minutes. The spacing is to scale.</p>
          </div>
          <div className="log" style={{ '--span': at(DOCKED) - FIRST }}>
            <p className="log-names" aria-hidden="true"><span>Robot system</span><span>Warehouse system</span></p>
            <p className="log-gap" style={{ ...row(at(ARRIVED)), '--len': at(SCANNED) - at(ARRIVED) }} aria-hidden="true">9 min</p>
            <ol>
              {LOG.map(([m, kind, text]) => (
                <li key={text} className={kind} style={row(m)}><time>{clock(m)}</time><span>{text}</span></li>
              ))}
            </ol>
          </div>
          <p className="muted">Example with simulated data.</p>
        </div>
      </section>

      <section className="section aisle">
        <div className="wrap">
          <div>
            <h2>Starting with one zone</h2>
            <p>We usually begin with a single zone and the robots that work in it, and connect them to your warehouse system. After a few weeks we compare similar shifts, peak against peak, to see whether waiting times have changed.</p>
            <p>Tell us which robots you run and which warehouse system you use, and we can say what connecting them would take. You can also read <HowLink />.</p>
            <Link className="btn" to="/contact">Contact us</Link>
            <Answers items={s.faqs} />
          </div>
        </div>
        <img src="/img/photo-robot.webp" alt="A low robot carrying a loaded rack across a factory floor" width="1300" height="867" loading="lazy" />
      </section>
    </>
  )
}

/* ---------- energy: the morning departure sheet ---------- */

// Leaves, bus, route, charge the route needs. The charge each bus will have comes from the simulated night in depot.js.
const SHEET = [['05:40', '214', '12', 86], ['05:55', '207', '4', 71], ['06:10', '211', '31', 83], ['06:20', '209', '4', 71], ['06:35', '218', '18', 79], ['06:50', '222', '7', 66]]
const willHave = Object.fromEntries(buses.map((b) => [b.id, b.target]))

function Energy({ service: s }) {
  return (
    <>
      <section className="section dawn">
        <div className="wrap">
          <div className="sheet">
            <div className="sheet-head">
              <h2>Tomorrow’s departures</h2>
              <p>6 buses<br />Updated {nightClock(FAULT_FIXED)}</p>
            </div>
            <table>
              <thead><tr><th scope="col">Leaves</th><th scope="col">Bus</th><th scope="col">Route</th><th scope="col">Needs</th><th scope="col">Will have</th><th scope="col">Note</th></tr></thead>
              <tbody>
                {SHEET.map(([time, id, route, needs]) => (
                  <tr key={id} className={id === '214' ? 'fixed' : undefined}>
                    <td>{time}</td><th scope="row">{id}</th><td>{route}</td><td>{needs}%</td>
                    <td>{id === '214' && <><del>31%</del> </>}{willHave[id]}%</td>
                    <td>{id === '214' && `Charger 4 restarted ${nightClock(FAULT_FIXED)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sheet-foot">Illustrative depot, simulated data</p>
          </div>
          <div className="sheet-text">
            <p>This is the page a planner cares about. It sets the charge each bus will have against what its first route needs.</p>
            <p>At 23:15 bus 214 was going to leave with 31%. Someone restarted the charger ten minutes later, and there was still enough of the night left to fill it.</p>
          </div>
        </div>
      </section>

      <div className="photo-wide"><BandPhoto name="depot" alt="A row of buses parked at a depot" /></div>

      <section className="section">
        <div className="wrap energy-start">
          <p className="big">We would start with one depot, its chargers and the morning departures that matter most to you.</p>
          <div>
            <p>For the first weeks we go through every missed charge with the depot team, to find out whether the charger, the bus or the plan was at fault. Then we compare nights with similar routes, before and after.</p>
            <p>Send us the make of your chargers and buses to begin with, or read <HowLink />.</p>
            <Link className="btn" to="/contact">Contact us</Link>
          </div>
          <Answers items={s.faqs} />
        </div>
      </section>
    </>
  )
}

/* ---------- software: the products at full size, then what we build ---------- */

// Do not name a client, or show their screens, until they have agreed to it in writing.
const BUILDS = [
  ['Mobile apps', 'For Android and iOS from one codebase, in the languages your customers use. Right-to-left layouts included.'],
  ['Booking and marketplaces', 'Customers, providers and schedules, with the admin tools your own staff need to run them.'],
  ['AI tools', 'Software that reads documents, asks questions or rates answers, and shows a person why before they decide.'],
  ['Ordering and alerts', 'Staff boards, QR codes and notifications that work without installing an app.'],
  ['Dashboards', 'The systems you already have, joined into one record, with a view for each role.'],
]

function Software({ service: s }) {
  return (
    <>
      <section className="section fleon">
        <div className="wrap">
          <LoopVideo src="/video/fleon.mp4" poster="/img/fleon-still.webp" width="1080" height="1320"
            label="How FLEON works, with sample data: a wheel loader turns red on the live map, its coolant runs hotter than normal for that machine, FLEON shows its health and the reasons, one click opens a work order, and a report shows the whole fleet" />
          <div>
            <h2><FleonLogo onView /></h2>
            <p className="lead">Fleet management that reads the vehicle itself.</p>
            <p>A device in each vehicle reports where it is and how its engine is doing. FLEON compares every machine with its own normal, and when something drifts it shows the reasons before the workshop gets the job.</p>
            <Link className="btn" to="/fleet-management">See how FLEON works</Link>
          </div>
        </div>
      </section>

      <section className="section pale stock">
        <div className="wrap">
          <div className="top">
            <div>
              <h2>Warehouse Intelligence</h2>
              <p className="lead">Our warehouse management system, for people and robots.</p>
            </div>
            <div>
              <p>Each worker sees the next pick, with its zone, shelf and quantity. They scan the items and send them with a robot that is free. Team leaders see late tasks and alerts, and managers see stock, orders and how busy each zone is.</p>
              <p>It also works out how long your stock will last and what to reorder. If you already have a warehouse system, we can connect your robots to that one.</p>
              <Link className="btn" to="/robotics-logistics">See how it works with robots</Link>
            </div>
          </div>
          <LoopVideo src="/video/warehouse.mp4" poster="/img/warehouse-still.webp" width="1600" height="1080"
            label="Warehouse Intelligence screens, with sample data: a worker’s next pick in Zone B, the item being scanned, the batch assigned to robot R02, then the traffic in every zone and the manager’s view of orders, alerts and stock accuracy" />
        </div>
      </section>

      <section className="section aiviu">
        <div className="wrap">
          <div>
            <h2>AIVIU</h2>
            <p className="lead">A job board that interviews every applicant.</p>
            <p>An employer posts a role and sets how difficult the assessment should be. Applicants who pass go straight to an interview with an AI, and the employer gets a report on each one.</p>
            <p>Every rating is shown with the answer it came from, so a person can check it and disagree with it.</p>
            <a className="btn" href="https://aiviu.autonomasolutions.uk" target="_blank" rel="noreferrer">Visit AIVIU</a>
          </div>
          <LoopVideo src="/video/aiviu.mp4" poster="/img/aiviu-still.webp" width="1080" height="1320"
            label="How AIVIU works, with sample data: a job post is written, an applicant passes an assessment and answers an AI interviewer, each answer is rated in a report, and the hiring manager moves the applicant to the next round" />
        </div>
      </section>

      <section className="section pale jahizz">
        <div className="wrap">
          <div>
            <h2>Jahizz</h2>
            <p className="lead">Order alerts and a loyalty card for restaurants and cafés.</p>
            <p>Staff type the receipt number and press Ready when the order is done. Customers who scanned the code get an alert on their own phone, in Arabic or English, without installing anything. The same page keeps their loyalty card and adds a stamp for each order.</p>
            <p>The owner has a portal with the orders and waiting times of every branch.</p>
          </div>
          <figure>
            <img src="/img/app-jahizz.webp" alt="The Jahizz owner portal: today’s orders, the average wait, orders by hour and the orders waiting to be collected now" width="2048" height="1107" loading="lazy" />
            <figcaption>The owner portal, with sample data</figcaption>
          </figure>
          <LoopVideo src="/video/jahizz.mp4" poster="/img/jahizz-still.webp" width="1080" height="1320"
            label="How Jahizz works, with sample data: staff type a receipt number, the customer scans a code, their phone rings when staff press Ready, the order adds a stamp to their loyalty card, and the owner sees every branch" />
        </div>
      </section>

      <section className="section offers">
        <div className="wrap">
          <h2>What we can build for you</h2>
          <dl>{BUILDS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        </div>
      </section>

      <section className="section pale brief">
        <div className="wrap">
          <div>
            <h2>Tell us what it should do</h2>
            <p>A few sentences are enough: who will use it, what they do today and what should be different. We agree the first version with you, with a fixed scope and date, before any work starts. Here is <HowLink />.</p>
            <Link className="btn" to="/contact">Contact us</Link>
          </div>
          <Answers items={s.faqs} />
        </div>
      </section>
    </>
  )
}

export const ENDINGS = { 'fleet-management': Fleet, 'robotics-logistics': Robots, 'mobility-energy': Energy, 'software-digital': Software }
