// All site copy for the service pages lives here, so wording can change without touching components.

export const company = {
  name: 'Autonoma Solutions',
  legal: 'Autonoma Solutions Ltd',
  address: '124 City Road, London EC1V 2NX',
  email: 'contact@autonomasolutions.uk',
  tagline: 'Where software meets the physical world.',
  oneLine:
    'Autonoma Solutions connects vehicles, chargers and warehouse equipment to the software teams use every day, then builds and operates what it recommends.',
}

/**
 * @typedef {{ icon: string, title: string, text: string }} Feature
 * @typedef {{ q: string, a: string }} Faq
 * @typedef {{ label: string, sub: string }} DiagramNode
 * @typedef {{
 *   slug: string, short: string, name: string, menu: string, icon: string,
 *   title: string, description: string, crumb: string, headline: string, lead: string,
 *   visual: { kind: 'img' | 'drawing', src?: string, alt?: string, name?: string },
 *   features: Feature[], diagram: DiagramNode[], diagramNote: string,
 *   questions: string[], process: { title: string, text: string }[], faqs: Faq[],
 *   extra?: string, configurator?: boolean
 * }} Service
 */

/** @type {Service[]} */
export const services = [
  {
    slug: 'fleet-management',
    short: 'FLEON',
    name: 'Fleet management systems',
    menu: 'Cars, buses, trucks, tankers and plant on one map.',
    icon: 'map',
    title: 'Fleet management systems (FLEON) | Autonoma Solutions',
    description:
      'FLEON puts cars, buses, excavators, trucks and tankers on one map, reading engine data through a read-only CAN device and turning it into alerts with evidence.',
    crumb: 'FLEON',
    headline: 'Every vehicle and machine on one map, with the engine data behind it.',
    lead:
      'FLEON reads each vehicle through a small read-only device on its CAN bus and puts cars, buses, excavators, trucks and tankers in one place. Dispatchers see location, condition and what needs attention before the shift starts.',
    visual: { kind: 'img', src: '/img/fleon-device.webp', alt: 'The FLEON telematics device, shown opened up with its circuit board between the two halves of the case' },
    features: [
      { icon: 'map', title: 'Real-time monitoring', text: 'Position, speed, ignition and engine state for every unit, refreshed while it moves.' },
      { icon: 'route', title: 'Dispatch', text: 'Assign jobs from the map and see which unit is closest, fuelled and fit to go.' },
      { icon: 'wrench', title: 'Predictive maintenance', text: 'Service planned from engine hours, fault codes and wear, not from the calendar alone.' },
      { icon: 'user', title: 'Driver score', text: 'Harsh braking, idling and speeding per driver, so coaching starts from the same facts.' },
      { icon: 'gauge', title: 'Equipment health', text: 'Hydraulic pressure, coolant temperature and fuel use for plant, read from the machine itself.' },
      { icon: 'download', title: 'Over-the-air updates', text: 'Device firmware and configuration updated remotely, without bringing the vehicle in.' },
    ],
    diagram: [
      { label: 'Vehicle or machine', sub: 'SAE J1939 · UDS' },
      { label: 'FLEON device', sub: 'read-only CAN · GNSS · IMU' },
      { label: 'Encrypted 4G LTE', sub: 'stored locally if offline' },
      { label: 'FLEON platform', sub: 'map · alerts · reports' },
    ],
    diagramNote:
      'The device listens to the CAN bus and never writes to it. When coverage drops it keeps recording and sends the backlog once the signal returns.',
    questions: [
      'Which excavators have a hydraulic fault that has come back three times this month?',
      'Which tanker is running hot, and is it the one booked for the morning run?',
      'Which trucks will need fuel before they reach the next site?',
      'Which units are due a service this week, and which can wait?',
      'Why do the workshop record and the engine hours disagree on this loader?',
    ],
    process: [
      { title: 'Pilot with agreed priorities', text: 'A group of vehicles, a short list of problems that matter to you, and a date to review them.' },
      { title: 'Check the alerts', text: 'We go through every alert with your team and tune what is noise and what is useful.' },
      { title: 'Compare similar shifts', text: 'Like-for-like shifts before and after, so any change is measured on your own fleet.' },
    ],
    faqs: [
      { q: 'Can the device affect how the vehicle drives?', a: 'No. It reads the CAN bus and never sends commands on it. The vehicle behaves exactly as it did before fitting.' },
      { q: 'Will it work with our mix of makes and models?', a: 'Our compatibility database covers more than 4,000 vehicle models across cars, buses, trucks and plant. If a model is not listed we test it before quoting.' },
      { q: 'What happens where there is no mobile signal?', a: 'The device stores readings locally and uploads them when the 4G connection returns, so trip history has no gaps.' },
      { q: 'Are reports available in Arabic?', a: 'Yes. Reports and work orders come in Arabic and English, and each user chooses their language.' },
      { q: 'How does an AI alert explain itself?', a: 'Each alert shows the readings behind it, the likely cause, how confident the model is and the action we suggest. Your team decides what happens next.' },
    ],
    configurator: true,
  },
  {
    slug: 'robotics-logistics',
    short: 'Robotics',
    name: 'Warehouse robots',
    menu: 'One live view of every robot on the floor.',
    icon: 'robot',
    title: 'Warehouse robots (Robotics & Smart Logistics) | Autonoma Solutions',
    description:
      'One live view of every robot on the warehouse floor, whoever built it, with robot trips matched to tote scans so you can see where orders wait.',
    crumb: 'Robotics & smart logistics',
    headline: 'One live view of every robot on the floor, whoever built it.',
    lead:
      'Mixed fleets usually mean one console per vendor. We bring robot position, battery and missions into a single view and match them with the scans at your packing stations.',
    visual: { kind: 'drawing', name: 'amr', alt: 'Line drawing of an autonomous mobile robot carrying a tote' },
    features: [
      { icon: 'layers', title: 'One view across vendors', text: 'Robots from different manufacturers on one floor plan, with the same status names for all of them.' },
      { icon: 'scan', title: 'Trips matched to tote scans', text: 'A robot arriving at a station is matched with the scan that follows, so you can see when an order is still waiting.' },
      { icon: 'battery', title: 'Battery and charging', text: 'Charge level, charging state and time to the next dock for each robot.' },
      { icon: 'plug', title: 'Adapters per vendor and system', text: 'One adapter per robot vendor and one per enterprise system, so adding either does not touch the rest.' },
    ],
    diagram: [
      { label: 'Robot fleet managers', sub: 'one adapter per vendor' },
      { label: 'Event matching', sub: 'trips · scans · missions' },
      { label: 'Live floor view', sub: 'AMR-07 · docking' },
      { label: 'WMS and ERP', sub: 'one adapter per system' },
    ],
    diagramNote: 'Each robot event and each scan carries a station and a time. Matching them shows the gap between a robot arriving and the order moving on.',
    questions: [
      'The robot finished its trip. Why is the order still waiting at the station?',
      'Which robots will need to dock before the evening peak?',
      'Which station is waiting longest for a tote, and which vendor’s robots serve it?',
      'Is AMR-07 slow, or is the aisle it uses always blocked?',
    ],
    process: [
      { title: 'Pilot with agreed priorities', text: 'One zone, the robots in it and the questions your shift leads ask most often.' },
      { title: 'Check the alerts', text: 'We review mismatches between trips and scans with the people who work the stations.' },
      { title: 'Compare similar shifts', text: 'Peak against peak, so changes in wait times are measured fairly.' },
    ],
    faqs: [
      { q: 'Do we have to replace our robot vendor’s software?', a: 'No. We read from the fleet manager each vendor already provides and leave it in charge of the robots.' },
      { q: 'What if we add a new robot vendor next year?', a: 'We write one new adapter for that vendor. The floor view and the matching logic stay as they are.' },
      { q: 'Which warehouse systems can you connect?', a: 'We connect to the WMS and ERP you run today through their APIs or exports. We confirm the method in the first week of a pilot.' },
    ],
  },
  {
    slug: 'software-digital',
    short: 'Software',
    name: 'Software systems',
    menu: 'Web, mobile and data products on the systems you have.',
    icon: 'code',
    title: 'Software systems (Software & Digital Products) | Autonoma Solutions',
    description:
      'Web, mobile and data products built on the systems a client already runs: one schema for every source, then a view for each role. You own the repository.',
    crumb: 'Software & digital products',
    headline: 'Three dashboards and no answer. We build the one that answers.',
    lead:
      'We build web, mobile and data products on top of the systems you already run. Every source goes into one schema first, then each role gets a view of what it needs.',
    visual: { kind: 'drawing', name: 'screens', alt: 'Line drawing of a laptop and a phone showing the same data' },
    features: [
      { icon: 'monitor', title: 'Web products', text: 'Operational tools that run in the browser your team already uses.' },
      { icon: 'phone', title: 'Mobile apps', text: 'Apps for drivers, technicians and floor staff, built to work with poor signal.' },
      { icon: 'database', title: 'One schema for every source', text: 'Telematics, robots, chargers and business systems described the same way before anything is drawn.' },
      { icon: 'users', title: 'A view per role', text: 'A picker and a finance director want different things from the same data, so each gets their own view.' },
      { icon: 'key', title: 'You own the repository', text: 'The code, the infrastructure scripts and the documentation are yours at the end of the project.' },
    ],
    diagram: [
      { label: 'Your systems', sub: 'ERP · WMS · telematics' },
      { label: 'Connectors', sub: 'API · export · database' },
      { label: 'One schema', sub: 'shared names and units' },
      { label: 'Views per role', sub: 'web · mobile · reports' },
    ],
    diagramNote: 'Connectors read from what you run today. Nothing is migrated until there is a reason to migrate it.',
    questions: [
      'Three systems give three numbers for the same depot. Which one is right?',
      'Can a technician close a job on a phone in a yard with weak signal?',
      'What does the finance team need to see that the shift lead does not?',
    ],
    process: [
      { title: 'Pilot with agreed priorities', text: 'One team, one question they cannot answer today, and a fixed date for a working version.' },
      { title: 'Check the alerts', text: 'We sit with the people using it and correct what the data or the screens get wrong.' },
      { title: 'Compare similar shifts', text: 'The same task timed with the old tools and the new one.' },
    ],
    faqs: [
      { q: 'Who owns the code?', a: 'You do. The repository is in your organisation’s account from the start, or transferred at handover.' },
      { q: 'Do you replace our existing systems?', a: 'Rarely. Most projects connect to what is there and add the missing view on top.' },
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
    lead:
      'We connect chargers, vehicle battery data and depot energy so the people planning tomorrow’s routes can see which vehicles will be ready, and which will not.',
    visual: { kind: 'img', src: '/img/photo-ebus.webp', alt: 'An electric bus on a city street with office towers behind it' },
    features: [
      { icon: 'plug', title: 'Charger management', text: 'Chargers connected over OCPP 2.0.1, with session start, stop and faults in one place.' },
      { icon: 'battery', title: 'Battery telemetry', text: 'State of charge and battery temperature read from the vehicle, not estimated from the charger.' },
      { icon: 'bolt', title: 'Depot energy', text: 'Total depot load against the site connection limit, so charging is spread across the night.' },
      { icon: 'clock', title: 'Ready for the next route', text: 'Each vehicle’s expected charge at departure, set against the route it is booked for.' },
    ],
    diagram: [
      { label: 'Chargers', sub: 'OCPP 2.0.1' },
      { label: 'Vehicles', sub: 'battery telemetry' },
      { label: 'Depot energy', sub: 'site limit · tariffs' },
      { label: 'Route readiness', sub: 'bus 214 · 86% at 05:40' },
    ],
    diagramNote: 'A charger reports a session. The vehicle reports its battery. Only together do they say whether the bus is actually charging.',
    questions: [
      'Is the bus charging, or just plugged in?',
      'Which vehicles will not reach the charge their first route needs?',
      'Which charger keeps dropping sessions, and at what time of night?',
    ],
    process: [
      { title: 'Pilot with agreed priorities', text: 'One depot, its chargers and vehicles, and the morning departures that matter most.' },
      { title: 'Check the alerts', text: 'We review each missed charge with the depot team and find where the signal went wrong.' },
      { title: 'Compare similar shifts', text: 'Nights with similar loads and routes, compared before and after.' },
    ],
    faqs: [
      { q: 'Do our chargers need to be replaced?', a: 'Not if they support OCPP. We connect to them as they are and check older protocol versions during the pilot.' },
      { q: 'Can this cover mixed diesel and electric fleets?', a: 'Yes. It sits alongside FLEON, so diesel and electric vehicles appear on the same map.' },
    ],
  },
]

export const serviceBySlug = Object.fromEntries(services.map((s) => [s.slug, s]))

export const fieldQuestions = [
  { q: 'Is the bus charging or just plugged in?', slug: 'mobility-energy', reading: 'BUS-214 · plugged in · 0 kW' },
  { q: 'The robot finished its trip. Why is the order still waiting?', slug: 'robotics-logistics', reading: 'AMR-07 · arrived 14:02 · no scan' },
  { q: 'Which machines need a service before the next shift?', slug: 'fleet-management', reading: 'EXC-12 · hydraulic fault · 3rd time' },
]
