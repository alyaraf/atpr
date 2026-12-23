// Copy for the service pages: headings, scene captions and questions.
// The text of the sections below each scene is in components/endings.jsx, next to the layout it belongs to.

export const company = {
  name: 'Autonoma Solutions',
  legal: 'Autonoma Solutions Ltd',
  address: '124 City Road, London EC1V 2NX',
  email: 'contact@autonomasolutions.uk',
  tagline: 'Where software meets the physical world.',
  oneLine:
    'Autonoma Solutions connects vehicles, chargers and warehouse equipment to the software teams use every day. We build it, and we can run it for you.',
}

/**
 * @typedef {{
 *   slug: string, short: string, name: string, menu: string, icon: string,
 *   title: string, description: string, crumb: string, headline: string, metal: string, lead: string,
 *   story: { label?: string, title: string, text: string }[],
 *   map?: { id: string, text: string, warn?: boolean, x: number, y: number }[],
 *   faqs: { q: string, a: string }[]
 * }} Service
 */

/** @type {Service[]} */
export const services = [
  {
    slug: 'fleet-management',
    short: 'FLEON',
    name: 'FLEON',
    menu: 'Our fleet management system for cars, buses, trucks and plant.',
    icon: 'map',
    title: 'FLEON fleet management system | Autonoma Solutions',
    description:
      'FLEON puts cars, buses, excavators, trucks and tankers on one map, reading all available CAN bus signals through a read-only device and turning them into alerts with evidence.',
    crumb: 'FLEON',
    headline: 'Every vehicle and machine on one map, with its CAN bus data behind it.',
    metal: 'one map',
    lead:
      'FLEON is our fleet management system. A small device in each vehicle reads all the available CAN bus signals, not just the engine, so dispatchers can see where everything is, what condition it is in and what needs attention before the shift starts.',
    // Captions for the road scene (components/RoadTrip.jsx)
    story: [
      { title: 'The device reads all available CAN bus signals', text: 'Engine, hydraulics, transmission, fuel, battery and fault codes, over SAE J1939 and UDS. It adds position and motion, and it is read-only, so it sends no commands to the vehicle.' },
      { title: 'EXC-12 has had the same hydraulic fault three times', text: 'Pressure, coolant temperature and fuel use come from the machine itself, so the workshop can plan from engine hours and fault codes as well as the calendar.' },
      { title: 'TNK-04 is overheating, so the job goes to another tanker', text: 'Dispatchers assign work from the map, where they can see which unit is closest, fuelled and fit to go.' },
      { title: 'With no signal in the tunnel, the device stores its readings', text: 'They stay on the device until the 4G connection comes back.' },
      { title: 'Back in coverage, the stored readings upload', text: 'They go over encrypted 4G and fill the gap in the trip history.' },
      { title: 'The whole fleet on one map', text: 'Open an alert to see the reading behind it. FLEON also scores braking, idling and speeding for each driver, and updates the devices over the air.' },
    ],
    // Units on the map at the end of the scene. x and y are percentages of the map area.
    map: [
      { id: 'EXC-12', text: 'Hydraulic fault, 3rd time', warn: true, x: 4, y: 12 },
      { id: 'TRK-31', text: 'Fuel 9%, 40 km to go', warn: true, x: 54, y: 4 },
      { id: 'TNK-04', text: 'Coolant 104 °C', warn: true, x: 12, y: 42 },
      { id: 'EXC-07', text: 'Service due in 20 h', x: 58, y: 34 },
      { id: 'LDR-05', text: 'Workshop 2,310 h, engine 2,402 h', x: 2, y: 74 },
      { id: 'BUS-18', text: 'On route, on time', x: 60, y: 66 },
    ],
    faqs: [
      { q: 'Can the device affect how the vehicle drives?', a: 'No. It reads the CAN bus and never sends commands on it, so the vehicle behaves exactly as it did before fitting.' },
      { q: 'Will it work with our mix of makes and models?', a: 'Send us the list. We check each model against our compatibility database, and test any that are not in it before we quote.' },
      { q: 'Are reports available in Arabic?', a: 'Yes. Reports and work orders come in Arabic and English, and each user chooses their language.' },
    ],
  },
  {
    slug: 'robotics-logistics',
    short: 'Robotics',
    name: 'Warehouse Intelligence',
    menu: 'One live view of every robot on the floor.',
    icon: 'robot',
    title: 'Warehouse Intelligence (Robotics & Smart Logistics) | Autonoma Solutions',
    description:
      'One live view of every robot on the warehouse floor, whoever built it, with robot trips matched to tote scans so you can see where orders wait.',
    crumb: 'Robotics & smart logistics',
    headline: 'One live view of every robot on the floor, whoever built it.',
    metal: 'every robot',
    lead:
      'Warehouses with robots from several suppliers usually have a separate screen for each one. We put position, battery and missions on a single screen and match them with the scans at your packing stations.',
    faqs: [
      { q: 'Do we have to replace our robot supplier’s software?', a: 'No. We read from the fleet manager each supplier already provides, and it stays in charge of the robots.' },
      { q: 'What if we add a new supplier next year?', a: 'We write a connector for that supplier. The floor view and the matching stay as they are.' },
      { q: 'Which warehouse systems can you connect?', a: 'The WMS and ERP you run today, through their APIs or exports. We confirm which in the first week of a pilot.' },
    ],
  },
  {
    slug: 'software-digital',
    short: 'Software',
    name: 'Software systems',
    menu: 'Apps, platforms and AI tools. Some are ours, the rest we build for clients.',
    icon: 'code',
    title: 'Software development (Software & Digital Products) | Autonoma Solutions',
    description:
      'We build web, mobile and AI software for other companies, and make products of our own: FLEON for fleets, Warehouse Intelligence for warehouses, AIVIU for hiring and Jahizz for restaurants and cafés.',
    crumb: 'Software & digital products',
    headline: 'We build web, mobile and AI software for other companies.',
    metal: 'AI software',
    lead:
      'We also make four products of our own: FLEON for fleets, Warehouse Intelligence for warehouses, AIVIU for hiring and Jahizz for restaurants and cafés. Scroll down to see each one.',
    // Captions for the laptop scene (components/OneAnswer.jsx). The numbers live in ledger.js.
    story: [
      { label: 'Our product: FLEON', title: 'How many buses can run tomorrow?', text: 'The fleet register says 42, FLEON heard from 39 today and the workshop says 36, because each one is counting something different.' },
      { label: 'Our product: FLEON', title: 'Joining the three lists gives 37', text: '0217, B-217 and 217/1 turn out to be the same bus. With the lists joined, we can also see that two buses have been sold and three are in repair.' },
      { label: 'Our product: Warehouse Intelligence', title: 'The next pick goes to a robot', text: 'Our warehouse management system shows each worker the zone, the shelf and the quantity. They scan the items and send them with a robot that is free.' },
      { label: 'Our product: AIVIU', title: 'AI runs the first interview', text: 'AIVIU is a job board that gives every applicant the same assessment and interview. The report shows each rating with the answer it came from, and the employer makes the decision.' },
      { label: 'Our product: Jahizz', title: 'Customers get an alert when their order is ready', text: 'They scan a code at the counter, and their phone tells them when staff mark order 118 as ready. Jahizz works alongside the till a restaurant already has.' },
      { label: 'Your project', title: 'The next one could be yours', text: 'At the end of the project you own the code, the infrastructure scripts and the documentation.' },
    ],
    faqs: [
      { q: 'Who owns the code?', a: 'You do. The repository is in your organisation’s account from the start, or transferred at handover.' },
      { q: 'Do you replace our existing systems?', a: 'Rarely. Most projects connect to what is there and add the part that is missing.' },
      { q: 'Can you run it after launch?', a: 'Yes. We can operate and support what we build, or hand it to your own team with documentation.' },
    ],
  },
  {
    slug: 'mobility-energy',
    short: 'Energy',
    name: 'Mobility & energy systems',
    menu: 'Chargers, batteries and depot energy as one system.',
    icon: 'bolt',
    title: 'Mobility & Energy Systems | Autonoma Solutions',
    description:
      'Chargers, battery telemetry and depot energy as one system: know whether a bus is charging or just plugged in, and whether it will be ready for its next route.',
    crumb: 'Mobility & energy',
    headline: 'Is the bus charging, or just plugged in?',
    metal: 'just plugged in',
    lead:
      'We connect chargers, vehicle battery data and depot energy, so the people planning tomorrow’s routes know the night before which vehicles will be ready.',
    // Captions for the depot scene (components/DepotNight.jsx).
    story: [
      { title: 'All the chargers report to one place', text: 'They connect over OCPP 2.0.1, so each session start, stop and fault appears as it happens.' },
      { title: 'Bus 214 has been plugged in since 18:50 and is still at 31%', text: 'The charger reports an active session, but the battery reading from the bus has not changed.' },
      { title: 'The depot team gets an alert at 23:15', text: 'It shows both readings, the charge needed for the first route, and a note that charger 4 has dropped its session around this time on three nights this week.' },
      { title: 'Charging is spread out to stay under the site limit', text: 'The dashed line shows the load if every bus charged on arrival. The solid line shows it when each bus takes only what it needs by the morning.' },
      { title: 'Bus 214 leaves at 05:40 with 86%', text: 'Each bus is checked against the route it is booked for, so the planner can still change the plan during the night.' },
    ],
    faqs: [
      { q: 'Do our chargers need to be replaced?', a: 'Not if they support OCPP. We connect to them as they are and check older protocol versions during the pilot.' },
      { q: 'Can this cover a mix of diesel and electric vehicles?', a: 'Yes. It works with FLEON, our fleet system, so diesel and electric vehicles appear on the same map.' },
    ],
  },
]

export const serviceBySlug = Object.fromEntries(services.map((s) => [s.slug, s]))

export const fieldQuestions = [
  { q: 'Is the bus charging or just plugged in?', slug: 'mobility-energy', reading: 'BUS-214 · plugged in · 0 kW' },
  { q: 'The robot finished its trip. Why is the order still waiting?', slug: 'robotics-logistics', reading: 'AMR-07 · arrived 14:02 · no scan' },
  { q: 'Which machines need a service before the next shift?', slug: 'fleet-management', reading: 'EXC-12 · hydraulic fault · 3rd time' },
]
