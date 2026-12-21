# Prompt: rebuild the Autonoma Solutions website from scratch

Copy everything below the line into the LLM. Attach the files listed under "Assets you are given".

---

You are a senior front-end engineer and product designer. Build the Autonoma Solutions website from scratch, as a new project. Do not reuse or patch any existing site code. Work in small, verifiable steps: scaffold, design tokens, layout shell, home page, then each inner page, then the configurator. Run the dev server and check each page in a browser before moving on.

## 1. The company

Autonoma Solutions is a UK engineering company (Autonoma Solutions Ltd, 124 City Road, London EC1V 2NX, contact@autonomasolutions.uk). It connects vehicles, chargers and warehouse equipment to the software teams use every day, then builds and operates what it recommends. Tagline: "Where software meets the physical world."

Services, each with its own page:

1. **Fleet management systems (FLEON).** The FLEON platform puts cars, buses, excavators, trucks and tankers on one map. A read-only CAN telematics device (SAE J1939 or UDS, GNSS and IMU, encrypted 4G LTE, local storage when coverage drops) feeds real-time monitoring, dispatch, predictive maintenance, driver scores, equipment health and over-the-air updates. AI analysis turns machine data into alerts: each alert gives the evidence, likely cause, confidence level and suggested action. Reports and work orders come in Arabic and English. More than 4,000 vehicle models are in the compatibility database.
2. **Warehouse robots (Robotics & Smart Logistics).** One live view of every robot on the floor, whoever built it. Robot position, battery, missions and tote scans are matched, so a team can see when a robot finished its trip but the order is still waiting.
3. **Software systems (Software & Digital Products).** Web, mobile and data products connected to the systems a client already runs. The problem we solve is "three dashboards and no answer".
4. **Mobility & Energy Systems.** Chargers, battery telemetry and depot energy as one system, for example knowing whether a bus is charging or just plugged in (OCPP 2.0.1). *(Delete this service if the company no longer offers it.)*

## 2. Voice and copy

- Write all copy yourself, in our voice. Do **not** copy any wording, structure of sentences, product names or claims from starlingtechs.com. That site is a reference for interaction design only.
- British English. Plain, specific, a little dry. Name the machine, the protocol and the role. Avoid words like "revolutionary", "cutting-edge", "seamless", "next-gen" or "unlock". No exclamation marks or emoji.
- Never invent clients, testimonials, logos, certifications, awards, team sizes or performance figures. The only figure you may use is "4,000+ vehicle models in our compatibility database". Where social proof would normally go, use plain explanations of how the work is done.
- Headings in sentence case.

## 3. Visual style: the "hand hero" deck style

Match the style of the attached Excavators KSA presentation and the "Hand hero" mock-up:

- **Background and surfaces:** a white background (`#FFFFFF`), with alternate sections in very pale blue (`#F2F8FF`). Large, soft, blurred blue glows sit in the corners of some sections: radial gradients of indigo `#2B4596` → loop blue `#1A72B0` → sky `#7DB7E8` → transparent, blurred about 30–40 px. Draw them in CSS, not images.
- **Colours** (all from the logo):
  - navy `#0A2F5C` for big figures and dark text on cards
  - loop blue `#1A72B0` for headings, links, icons and primary buttons
  - indigo `#2B4596`
  - sky `#7DB7E8`
  - pale blue `#D6E6F7`
  - slate `#0F172A` for body text
  - mid blue `#375D9E` for secondary text
  - no other hues, except amber and red for system warnings only
- **Type:** Bricolage Grotesque Bold (supplied TTF) for headings and the logo name, at tight but near-normal letter-spacing (about −0.01em). Use Segoe UI or the system sans for body text, and a system monospace only for IDs and live readings (for example `AMR-07 · battery 18% · docking`).
- **Cards:** 12 px radius, a vertical gradient from `#F2F8FF` to `#D6E6F7`, and a soft shadow (`0 10px 30px rgba(10,47,92,.08)`). Process steps are cards joined by → arrows.
- **Section labels:** small spaced capitals in loop blue, placed top right of each section as a breadcrumb, for example `FLEON / DISPATCH CHECKLIST / 02`.
- **Buttons:** 8 px radius. The primary button is loop blue with white text; the secondary button is white with a loop blue outline.
- **Icons and drawings:** outline icons on a 24 px grid with 1.7 px lines in loop blue. Vehicles and machines are blue line drawings, in the style of the supplied excavator, truck, tanker, bus and car drawings.
- **Imagery:** the robotic hand (hero only), the FLEON device render, the line drawings and real photos of working sites. No stock handshakes and no holograms.
- **Layout:** content column up to 1,220 px with 24 px gutters; sections spaced 120 / 88 / 56 px on desktop and 84 / 64 / 44 px on phones.
- **Logo:** use the supplied SVGs, never redrawn. Use the colour mark on light backgrounds and the dark mark on dark ones.

## 4. Technology

- React 18, Vite and React Router, with one route per page. Use plain CSS with custom properties for the tokens above. Add no UI framework.
- For 3D, use three.js through @react-three/fiber and @react-three/drei, loaded lazily so the 3D code is not in the first bundle.
- Each page gets its own `<title>`, meta description and Open Graph tags. Add a sitemap.xml, a 404 page, and a favicon from the logo.
- **Performance:** the target machine is a laptop with integrated graphics (Intel Iris Xe) at a device pixel ratio of 2.
  - Cap the WebGL pixel ratio at 1.5.
  - Render on demand, and pause rendering when the hero is off screen or the tab is hidden.
  - Keep the hero model under about 3 MB, Draco- or meshopt-compressed.
  - Aim for a Lighthouse performance score of at least 90 on desktop, and no dropped frames while scrolling past the hero.
- **Accessibility:** WCAG 2.1 AA, a full keyboard path through every flow including the configurator, visible focus states, and `prefers-reduced-motion` respected everywhere.

## 5. Home page: a typical company landing page

Use these sections in order:

1. **Navigation:** the logo on the left; Services (a dropdown listing the service pages), Fleet configurator, About and Contact; a "Contact us" button. On white, the bar becomes slightly solid when you scroll.
2. **Hero with the 3D hand** (specified in section 6). On the left: a small breadcrumb label, the headline, one line of supporting copy, and two buttons ("Contact us" and "Explore our services"). The 3D scene is on the right. The headline is about the whole company (for example "We connect industrial hardware to the people who run it."), not about fleet management alone.
3. **About strip:** the line drawings of machines on one side; on the other, what the company does in two short paragraphs and the 4,000+ figure.
4. **Services:** a card per service with an icon or line drawing, a one-line description and a link to its page.
5. **How we work:** three or four process cards joined by arrows, from finding out what the existing systems say, through getting them talking, to handing over something the client can run. Fixed scope and a fixed date are agreed before work starts.
6. **Fleet configurator teaser:** a short pitch and a preview card (a vehicle line drawing with two or three module callouts) that links to the configurator.
7. **Field questions:** three cards with real operational questions, for example "Is the bus charging or just plugged in?", each linking to the relevant service.
8. **Call to action:** "Tell us what is on the floor." with a contact button, on a pale section with a corner glow.
9. **Footer:** the logo, a one-sentence company description, links to services and company pages, the contact email and address, and the legal name.

## 6. The 3D hand hero

Build an interactive 3D version of the supplied robotic hand render: a white and pale grey robotic hand with dark blue joints, and a glowing blue ring around the knuckle.

- **Model.** Use a rigged glTF/GLB hand that matches the reference: segmented white shell plates, dark navy joints, and a loop blue emissive ring on the back of the hand. If no model is supplied, build a simplified one from primitives (capsules and rounded boxes per finger segment, with a separate bone per segment) so it can animate. Keep the material smooth and slightly glossy. Don't add a cartoon look.
- **Scene.**
  - The hand comes in from the lower right, index finger pointing up and to the left, toward a vertical glass "screen" plane in front of it.
  - The screen is almost invisible until touched: a faint pale blue edge and a very light frosted surface.
  - Light it with soft studio lighting: a key light, a cool rim light, and an environment map for reflections.
  - The background is transparent, so the page's white background and blue glow show through.
- **Animation loop** (about 4–5 s, then a calm idle):
  1. **Open:** the fingers relax and spread slightly, with a gentle idle float.
  2. **Close to point:** the middle, ring and little fingers curl and the thumb tucks, leaving the index finger extended. Ease with a soft landing; nothing should snap.
  3. **Press:** the hand moves forward until the fingertip touches the screen plane, with a slight squash of the fingertip pad.
  4. **Touch:** on contact the screen reacts:
     - concentric loop blue ripples spread from the contact point across the glass
     - the fingertip's ring briefly glows brighter
     - the Autonoma logo draws itself where the finger touched: the loop traces as a line, then the live dot lands top right and pulses once
     - a few small UI tiles fade in around it (a live reading such as `AMR-07 · docking`, a map pin, a status dot), suggesting the moment of connection
  5. **Release:** the hand pulls back and reopens, the screen fades back to clear, and the loop repeats after a pause.
- **Interaction:**
  - The hand follows the pointer slightly, rotating a few degrees.
  - Clicking or tapping the scene triggers a press immediately.
  - Moving the pointer over the screen plane makes the fingertip lean toward it.
- **Fallbacks:**
  - With `prefers-reduced-motion` on, show a single still frame of the touch moment, with the logo on the screen.
  - Show the supplied hand PNG as a poster until the model loads, then fade to the 3D scene.
  - If WebGL is unavailable, keep the poster.

## 7. Service pages (one per service)

Every service page uses one template:

1. a hero, with a breadcrumb, headline, short lead and a relevant visual (a line drawing, device render or photo)
2. "What it does": four to six icon features in a two-column grid
3. how it works: a system diagram drawn with line art, for example machine → onboard device → FLEON for fleet management
4. the questions it answers on the floor
5. how a project runs: a pilot with agreed priorities, then checking the alerts, then comparing similar shifts
6. FAQs
7. a call to action

Content for each page:

- **Fleet management systems (FLEON):**
  - the device, read-only CAN access, GNSS/IMU and 4G
  - platform features: monitoring, dispatch, predictive maintenance, driver score, equipment health and OTA updates
  - the AI alert flow: machine data → data checks → anomaly detection → alerts
  - a dispatch checklist: hydraulic faults, overheating, low fuel, recurring fault codes, service due and conflicting records
  - Arabic and English reporting
  - a prominent link to the configurator
- **Warehouse robots:**
  - one view across mixed robot fleets
  - matching robot arrivals with tote scans at packing stations
  - battery and charging status
  - adapters per robot vendor and per enterprise system
- **Software systems:**
  - web, mobile and data products built on the systems clients already have
  - one schema for every source, then a view per role ("a picker and a finance director want different things from the same data")
  - the client owns the repository at the end
- **Mobility & Energy** (if kept): chargers, OCPP 2.0.1, battery telemetry, depot energy, and whether each vehicle will be ready for its next route.

## 8. Fleet configurator (its own page, linked from home and the FLEON page)

Use starlingtechs.com/configurator as the interaction reference. Rebuild it in our style with our copy, modules and vehicles. Copy none of their text, names or images.

- **Stepper:** four numbered steps across the top (1 Vehicle, 2 Modules, 3 What you get, 4 Enquiry). The current step is loop blue, finished steps are ticked, and steps ahead are muted. The choices are kept in the URL, so a configuration can be shared or reloaded.
- **Step 1, Vehicle:**
  - Show a grid of cards, each with a blue line drawing and a label with a one-line description.
  - Vehicle types: cars, vans, pickup trucks, minibuses, buses, electric buses, freight trucks, tankers, refrigerated vehicles, trailers, excavators, loaders and other heavy equipment, and site vehicles.
  - Selecting a card opens a small dialog: "Essentials" (location, trip history, alerts) or "Full platform" (adds CAN data, maintenance, driver score and AI alerts). The full platform is marked as recommended.
- **Step 2, Modules:** a two-column layout.
  - **Left column:**
    - Chips for "what do you need to know?": location, fuel or charge, engine health, driver behaviour, cargo and temperature, video, maintenance, and dispatch. These filter and highlight the recommended modules.
    - Below the chips, selectable module cards. Each has an icon, a name, one line of description, a few feature tags and a tick in the corner.
    - Our modules: live tracking and geofences; CAN engine data; predictive maintenance; fuel monitoring; EV charge monitoring; driver score; AI dash camera; cargo temperature; dispatch planning; equipment hours and utilisation; OTA device management.
  - **Right column:**
    - A sticky preview panel shows the chosen vehicle as a large line drawing.
    - Each selected module adds an animated callout: a small dot on the vehicle where the hardware is fitted, a curved leader line drawn on, and a labelled pill (for example "Telematics unit: behind the dashboard, read-only CAN").
    - Removing a module retracts its callout.
    - Under the drawing, a running count reads "3 modules added".
    - A "Change vehicle" link returns to step 1 and keeps the module choices that still apply.
- **Step 3, What you get:** a summary of the outcomes the selected modules deliver, written as operational answers ("Know which machines need service before the shift"), next to the final vehicle drawing with every callout.
- **Step 4, Enquiry:**
  - Fields: name, work email, company, fleet size (a range), location (UK, Gulf, other) and notes.
  - A read-only summary of the configuration.
  - Validation, plus a clear success state.
  - Nothing is sent to a third party without consent.
  - Leave the submission handler as a clearly marked stub for the real backend.
- **Motion:** 200–350 ms transitions with `cubic-bezier(.2,.9,.25,1)`; callout lines draw with a stroke-dash animation. Respect reduced motion.
- **Data:** vehicles, modules, needs and the install points per vehicle (x/y positions on each drawing) live in one typed data file, so content can change without touching components.

## 9. Other pages

- **About:** what the company does, its mission ("take the integration tax out of industrial operations, so the people running a site can act on what their own systems already know"), its vision (operators owning their data outright and able to change vendors without rewriting their stack), and how it works.
- **Contact:** a form, the email address and the office address.
- **404:** a friendly page in the house style.

## 10. Assets you are given

- logo SVGs: colour, dark, white and ink, each as a mark alone and as a lockup
- the Bricolage Grotesque Bold TTF
- the robotic hand render (PNG, transparent background), as the reference for the 3D model and as the poster
- the line drawings: excavator, tipper truck, tanker, bus, car
- the FLEON device render
- the Excavators KSA presentation and the "Hand hero" mock-up, as visual references

Where a line drawing is missing for a vehicle type, draw one in the same style: a single loop blue stroke on white, side view.

## 11. Definition of done

- Every route renders without console errors and passes an automated accessibility check (axe) with no serious issues.
- The hero animation runs smoothly on a mid-range laptop, stops when off screen, and falls back correctly with reduced motion or without WebGL.
- The configurator can be completed with the keyboard alone, keeps its state in the URL, and shows the right callouts for each vehicle and module combination.
- No copy, images or brand names from the reference site appear anywhere.
- Report what was built, any assumptions made, and anything left as a stub.
