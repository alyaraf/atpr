/* Single source of truth for the four pillars. Navbar, Footer, MainHub and
   every spoke page render from this array; each entry routes at '/' + slug.
   Warehouse Intelligence is not a pillar - it is a section of the AMR page,
   so it is exported on its own below. */

export const SERVICES = [
  {
    slug: 'robotics-logistics',
    sections: [
      ['problem', 'Problem'], ['architecture', 'Architecture'], ['modules', 'Capabilities'],
      ['consoles', 'Consoles'], ['warehouse-intelligence', 'Intelligence'], ['about', 'About'],
    ],
    name: 'Robotics & Smart Logistics',
    short: 'Robotics & Logistics',
    tag: 'Core platform and analytics',
    blurb: 'One live view of every robot on the floor, whoever built it, in the shape each role actually needs.',
    cardDetails: [['Designed for', 'Mixed-vendor AMR fleets'], ['Interfaces', 'REST, MQTT, WebSocket']],
    contactLead: 'Running more than one fleet vendor? Tell us what is on the floor and we will say what joining it up involves.',
  },
  {
    slug: 'mobility-energy',
    sections: [
      ['capabilities', 'Capabilities'], ['difference', 'Difference'], ['about', 'About'],
    ],
    name: 'Mobility & Energy Systems',
    short: 'Mobility & Energy',
    tag: 'Hardware and software',
    blurb: 'Charging infrastructure, battery telemetry, and fleet energy management as one controllable system.',
    cardDetails: [['Protocol focus', 'OCPP 1.6J and 2.0.1'], ['Application', 'Depot charging and battery telemetry']],
    contactLead: 'Planning a depot, a charger rollout, or a battery data problem? Reach out for a site and estate review.',
    about: {
      lead: 'We came to electrification through fleet telemetry, and it shows in what we build.',
      body: [
        'Depot electrification usually arrives as three separate purchases: chargers from one supplier, vehicles from another, and a telematics subscription that reports on neither. Each has its own portal, its own definition of a session, and no interest in the other two. The site ends up with three dashboards and no answer to whether the vans will be ready at six.',
        'We treat the charging estate and the vehicles as one system under one contract, the same way we treat mixed AMR fleets. That means OCPP adapters written per charger vendor, battery data captured continuously, and a schedule that respects both the site\u2019s supply limit and tomorrow\u2019s first departure.',
      ],
    },
    hero: {
      title: 'Mobility & Energy Systems',
      lead: 'Charge point control, battery state telemetry, and depot energy management engineered as a single system.',
    },
    capabilities: [
      ['Charge Point Management', 'OCPP-native control of mixed-vendor chargers with firmware and session state in one view.'],
      ['Battery Telemetry', 'State of charge and state of health streamed per pack, with degradation trending.'],
      ['Smart Load Balancing', 'Depot draw held under site capacity by scheduling charge against tariff and departure time.'],
      ['Depot Scheduling', 'Vehicle rotation planned around charge availability and departure windows.'],
      ['Energy Reporting', 'Cost per kWh, per vehicle, per route, reconciled against supplier billing.'],
      ['Onboard Integration', 'CAN and telematics data mapped into the same contract as the charging estate.'],
    ],
    matrix: [
      ['Charger control', 'One portal per vendor', 'Single OCPP layer'],
      ['Battery visibility', 'Dashboard snapshot', 'Continuous SOC / SOH stream'],
      ['Peak demand', 'Uncontrolled draw', 'Scheduled under capacity'],
      ['Energy cost', 'Invoice-level only', 'Attributed per vehicle'],
    ],
  },
  {
    slug: 'software-digital',
    sections: [
      ['blueprint', 'Blueprint'], ['capabilities', 'Capabilities'], ['about', 'About'],
    ],
    name: 'Software & Digital Products',
    short: 'Software & Digital',
    tag: 'Engineering',
    blurb: 'Web, mobile and machine learning applications, plus the architecture and integration work that connects them to what you already run.',
    cardDetails: [['Delivery', 'Web, mobile, ML and cloud'], ['Ownership', 'Client-owned repository']],
    contactLead: 'Have a product to build or a system to integrate? Reach out with the scope and we will come back with a plan.',
    about: {
      lead: 'A delivery team that came out of industrial integration work, which is a different school from agency web development.',
      body: [
        'Most of what we build talks to something that already exists and cannot be switched off: an ERP a finance team depends on, a WMS running a live shift, a machine that does not care that a deployment is in progress. That constraint shaped how we work. Architecture and integration contracts get agreed in writing before the first sprint, because discovering them halfway through is how projects lose a quarter.',
        'Teams are small and stay with the work from scope through to running it. Infrastructure is provisioned as code, the coverage floor is agreed with you at kick-off, and the repository is yours at the end. Take it in-house from there, or keep us on under an SLA. Both are normal.',
      ],
    },
    hero: {
      title: 'Software & Digital Products',
      lead: 'Product engineering teams that ship: fullstack web builds, Android and iOS apps, machine learning services, and the architecture and integration work that connects them to the systems already running your business.',
    },
    capabilities: [
      ['Web Applications', 'Fullstack products and operational tooling: the front end and the services behind it.'],
      ['Android and iOS Apps', 'Native and React Native builds where the shop floor or the field needs a device in hand.'],
      ['Machine Learning and AI', 'Forecasting, classification and decision support trained on your own operational data.'],
      ['System Architecture and Integration', 'ERP, WMS, hardware and third-party APIs joined behind a contract you own.'],
      ['Cloud Backends', 'Services, queues, and data stores provisioned as code on AWS or Azure.'],
      ['Platform Hardening', 'Observability, access control, and disaster recovery treated as delivery scope.'],
    ],
  },
  {
    slug: 'engineering-consultancy',
    sections: [
      ['assessment', 'Assessment'], ['capabilities', 'Capabilities'], ['delivery', 'Delivery'],
      ['about', 'About'],
    ],
    name: 'Engineering & Consultancy',
    short: 'Engineering & Consultancy',
    tag: 'Advisory',
    blurb: 'Robotics integration strategy, enterprise architecture, and vendor selection grounded in delivery experience.',
    cardDetails: [['Engagement', 'Fixed scope and timetable'], ['Output', 'Written decision pack']],
    contactLead: 'Weighing an automation case or a vendor shortlist? Reach out for a review and a written recommendation.',
    about: {
      lead: 'An advisory service run by people who deliver. That is the whole reason our cost estimates are worth anything.',
      body: [
        'Most robotics and automation advice comes from somewhere with a stake in the answer, either a vendor channel or a partner margin. We sell no hardware and take no commission, so a recommendation to do nothing is available to us.',
        'Engagements are fixed in scope and fixed in date, and end with a written pack: the options considered, what each costs, what breaks if the assumptions are wrong, and the reasoning in full so your team can challenge it. The people who write the feasibility numbers are the people who would have to hit them. That tends to keep the numbers honest.',
      ],
    },
    hero: {
      title: 'Engineering & Consultancy',
      lead: 'Robotics integration strategy, enterprise architecture review, and vendor selection. Advice from a team that builds the systems it recommends.',
    },
    capabilities: [
      ['Robotics Integration Strategy', 'Where automation pays back in your operation, and where it demonstrably does not.'],
      ['Enterprise Architecture', 'Current-state review and a target architecture your teams can actually reach.'],
      ['Vendor Selection', 'Requirements, scored evaluation, and reference checks run without a resale interest.'],
      ['Feasibility and Business Case', 'Costed options with payback modelling that survives a finance review.'],
    ],
    pipeline: [
      ['Scoping Call', 'The decision you need to make, and the date you need to make it by.'],
      ['Discovery and Analysis', 'Site visits, system access, and stakeholder interviews, then options modelled against cost, risk, and operational disruption.'],
      ['Decision Pack', 'Draft walked through with your team, then a written recommendation with the working shown.'],
    ],
  },
]

export const byPath = Object.fromEntries(SERVICES.map(s => ['/' + s.slug, s]))

/* Rendered as a section of the AMR page rather than a route of its own: same
   operation, same telemetry contract. */
export const WAREHOUSE_INTELLIGENCE = {
  tag: 'Analytics',
  lead: 'Demand forecasting, slotting, and bottleneck detection, running on the same feed that drives your fleets.',
  capabilities: [
    ['Demand Forecasting', 'Order-line forecasts at SKU and zone granularity, refreshed every 15 minutes against live pick data.'],
    ['Slotting Optimization', 'Re-slot recommendations ranked by projected travel-distance reduction per shift.'],
    ['Bottleneck Detection', 'Queue depth and dwell time modelled per station to surface the constraint before it stalls the line.'],
    ['Labour Planning', 'Headcount and shift shape derived from forecast demand volume.'],
    ['Inventory Health', 'Ageing, dead stock, and reconciliation gaps flagged against what the WMS thinks it has.'],
    ['Reporting API', 'Every metric available as a queryable endpoint. No dashboard lock-in.'],
  ],
  matrix: [
    ['Planning inputs', 'Last quarter spreadsheet', 'Live demand signal'],
    ['Slotting cadence', 'Annual re-slot project', 'Per-shift recommendations'],
    ['Bottleneck discovery', 'Found after the backlog', 'Flagged from queue drift'],
    ['Metric access', 'Exported CSV', 'Queryable endpoint'],
  ],
}

export const HUB_SECTIONS = [
  ['pillars', 'All services'], ['about', 'About'], ['purpose', 'Mission'], ['approach', 'Approach'],
]

// Company-level mission and vision, stated once on the hub and nowhere else.
export const HUB_PURPOSE = {
  lead: 'What the company is for, stated plainly enough to be held to.',
  mission: {
    statement: 'Take the integration tax out of industrial operations, so the people running a site can act on what their own systems already know.',
    points: [
      'Flatten every hardware and enterprise source into one schema first',
      'Show a picker what a picker needs, and a board what a board needs',
      'Build and operate what we recommend, so the advice stays honest',
    ],
  },
  vision: {
    statement: 'Industrial operators owning their operational data outright, able to change vendors without rewriting their stack.',
    points: [
      'Telemetry outlives the hardware that produced it',
      'Switching a supplier stays a commercial decision',
      'Integration work gets budgeted as infrastructure',
    ],
  },
}
