import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* A deck of an EV parking house. Two things run on it: ANPR decides who is
   allowed to draw at all, and the site supply decides which of the permitted
   cars draws first. Everything that lights up is downstream of those two. */

export const BAY_KW = 50
export const SITE_LIMIT_KW = 100

// 5 bays across the back of the deck, nose-in. null = empty bay.
export const BAYS = [42, 61, 18, null, 77]
export const PLATES = ['AU21 NMA', 'EV70 RBT', 'LX19 KDS', null, 'BD24 PWZ']
// the permit list the cameras check against; the last plate is deliberately not on it
export const PERMITS = ['AU21 NMA', 'EV70 RBT', 'LX19 KDS']
export const SCAN_DWELL = 2.8

export const granted = plate => plate != null && PERMITS.includes(plate)

/* Which bay the camera is reading now. Occupied bays only - a camera sweeping
   empty tarmac is a camera nobody believes. */
export function scanTarget(elapsed, plates, dwell = SCAN_DWELL) {
  const seats = plates.flatMap((p, i) => (p == null ? [] : [i]))
  if (!seats.length) return -1
  return seats[Math.floor(elapsed / dwell) % seats.length]
}

/* Who gets power. Lowest state of charge first, because that is the car closest
   to being late, and stop when the site supply runs out. Bays ANPR refused come
   in as null, same as an empty bay: no permit, no session. Pass limit = Infinity
   for the unmanaged estate, where every permitted car simply draws. */
export function allocate(socs, limit = SITE_LIMIT_KW, bayKw = BAY_KW) {
  const out = socs.map(() => 0)
  const queue = socs
    .map((soc, i) => [soc, i])
    .filter(([soc]) => soc != null && soc < 100)
    .sort((a, b) => a[0] - b[0])
  let left = limit
  for (const [, i] of queue) {
    const kw = Math.min(bayKw, left)
    if (kw <= 0) break
    out[i] = kw
    left -= kw
  }
  return out
}

const BAY_X = [-5.2, -2.6, 0, 2.6, 5.2]
const CAR_Z = -3.4          // nose 2.3 ahead of centre, so it stops short of the back wall
const FLANK = 1.60 / 2 + 0.08
const PORT = [FLANK, 0.80, 1.35]        // inlet, relative to the car it is on
const PLATE = [0, 0.58, 2.12]           // rear plate, ditto - what the cameras read
const POST_DX = 1.3, POST_DZ = 2.1      // post sits on the bay divider, aisle end

/* Cable control points from a post nozzle to the inlet beside it. Pure and
   three-free so the sag can be asserted in a test. */
export function cablePath(bayX) {
  const nozzle = [bayX + POST_DX - 0.2, 0.95, CAR_Z + POST_DZ - 0.06]
  const end = [bayX + PORT[0], PORT[1], CAR_Z + PORT[2]]
  const mid = [(nozzle[0] + end[0]) / 2, 0.56, (nozzle[2] + end[2]) / 2 + 0.1]
  return [nozzle, mid, end]
}

// the site accent, matching --accent in index.css
const ACCENT = 0x2B9CFF

function build() {
  const canvas = document.createElement('canvas')
  let viewport = null, onState = null
  const accent = new THREE.Color(ACCENT)
  const idle = new THREE.Color(0x97a29b)
  const deny = new THREE.Color(0xa13848)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0xfcfbf7, 45, 90)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
  const camR = 20, camH = 9
  const START = Math.PI * 0.14
  let camAngle = START, baseAngle = START, sway = 0

  scene.add(new THREE.AmbientLight(0xffffff, 1.5))
  const key = new THREE.DirectionalLight(0xffffff, 1.3)
  key.position.set(8, 15, 9); scene.add(key)
  // the accent rim sits over the bay row, so the charging half of the deck reads warmest
  const rim = new THREE.PointLight(ACCENT, 1.4, 34)
  rim.position.set(0, 4.5, -3); scene.add(rim)
  const fill = new THREE.PointLight(0xe6ebe4, 0.6, 34)
  fill.position.set(9, 5, 8); scene.add(fill)

  const pmrem = new THREE.PMREMGenerator(renderer)
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = envRT.texture
  pmrem.dispose()

  const world = new THREE.Group(); scene.add(world)

  /* ---------- the deck ---------- */
  const concrete = new THREE.MeshStandardMaterial({ color: 0xaeaca2, roughness: 0.94, metalness: 0.04 })
  const kerb = new THREE.MeshStandardMaterial({ color: 0xacaa9f, roughness: 0.9, metalness: 0.05 })
  const capMat2 = new THREE.MeshStandardMaterial({ color: 0x6f7a72, roughness: 0.5, metalness: 0.3 })

  const slab = new THREE.Mesh(new THREE.BoxGeometry(17, 0.34, 12.4), concrete)
  slab.position.set(0, -0.17, -0.6); world.add(slab)

  // parapets: back and sides closed, the camera side left open bar two stubs
  const wall = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.86, d), kerb)
    m.position.set(x, 0.43, z); world.add(m)
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.07, d + 0.06), capMat2)
    cap.position.set(x, 0.89, z); world.add(cap)
  }
  wall(17, 0.28, 0, -6.66)
  wall(0.28, 12.4, -8.36, -0.6)
  wall(0.28, 12.4, 8.36, -0.6)
  // no wall on the camera side: at eye level it stood between the lens and the bays

  /* A cutaway leaves the charging equipment visible from the raised camera.
     The rear slab and perimeter beams indicate the deck above without covering it. */
  const CEIL = 2.9
  const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.16, 1.1), concrete)
  roof.position.set(0, CEIL + 0.08, -6.25); world.add(roof)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(17, 0.14, 0.14), kerb)
  beam.position.set(0, CEIL - 0.07, 0.62); world.add(beam)
  const colGeo = new THREE.BoxGeometry(0.16, CEIL, 0.16)
  for (const x of [-6.5, -1.3, 1.3, 6.5]) {
    const c = new THREE.Mesh(colGeo, kerb)
    c.position.set(x, CEIL / 2, -0.95); world.add(c)
  }
  for (const x of [-6.5, 6.5]) {
    const rearPost = new THREE.Mesh(colGeo, kerb)
    rearPost.position.set(x, CEIL / 2, -6.25); world.add(rearPost)
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(.14, .14, 6.87), kerb)
    sideBeam.position.set(x, CEIL - .07, -2.815); world.add(sideBeam)
  }

  // Strip lights retained beneath the rear portion of the deck.
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xf3f0dc })
  const lampGeo = new THREE.PlaneGeometry(3.4, 0.16)
  for (const x of [-5.2, 0, 5.2]) {
    const lamp = new THREE.Mesh(lampGeo, lampMat)
    lamp.rotation.x = Math.PI / 2; lamp.position.set(x, CEIL - 0.02, -6.25); world.add(lamp)
  }

  // stair core, tucked against the side wall so it never crosses the bay row
  const core = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.6, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x9d9b91, roughness: 0.85 }))
  core.position.set(-7.0, 1.3, 3.4); world.add(core)
  const coreGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x7d908d, roughness: 0.1, metalness: 0.4 }))
  coreGlass.position.set(-7.0, 1.4, 4.61); world.add(coreGlass)

  const paintMat = new THREE.MeshBasicMaterial({ color: 0xfbfaf2, transparent: true, opacity: 0.95 })
  const lineGeo = new THREE.PlaneGeometry(0.1, 5.2)
  for (const x of [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5]) {
    const l = new THREE.Mesh(lineGeo, paintMat)
    l.rotation.x = -Math.PI / 2; l.position.set(x, 0.015, CAR_Z - 0.4); world.add(l)
  }
  // aisle edge line, so the bays read as a row rather than five loose rectangles
  const aisle = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 0.09), paintMat)
  aisle.rotation.x = -Math.PI / 2; aisle.position.set(0, 0.015, 2.4); world.add(aisle)

  /* ---------- car ---------- */
  /* Roadster proportions: 4.5m long, 1.26m tall, wheels pushed to the corners, no
     grille. Extruded from a side profile rather than assembled from boxes - one
     Shape carries the whole silhouette and the bevel rounds every edge, which is
     the difference between reading as a car and reading as a crate. Geometry is
     built once and shared by every bay; only the paint material differs. */
  const extrude = (shape, depth, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: 4, curveSegments: 24,
    })
    g.translate(0, 0, -depth / 2)
    return g
  }

  const profile = new THREE.Shape()
  profile.moveTo(-2.16, 0.26)
  profile.lineTo(1.94, 0.26)
  profile.quadraticCurveTo(2.30, 0.28, 2.34, 0.48)     // low blunt nose, no grille
  profile.quadraticCurveTo(2.28, 0.66, 1.86, 0.78)     // long flat bonnet
  profile.lineTo(1.16, 0.86)
  profile.quadraticCurveTo(0.46, 0.92, 0.10, 1.20)     // fast raked screen
  profile.lineTo(-0.62, 1.26)                          // low roof
  profile.quadraticCurveTo(-1.42, 1.20, -1.88, 0.96)   // long fastback
  profile.lineTo(-2.02, 0.90)                          // ducktail lip
  profile.lineTo(-2.08, 0.60)                          // near-vertical kammback
  profile.lineTo(-2.04, 0.26)
  const bodyGeo = extrude(profile, 1.60, 0.08)

  /* The glass is the daylight opening only - a band under the roofline and down
     the rear screen. Run it over the roof instead and the car wears a white slab:
     the bevel thickens whatever the shape encloses, so the band stays thin. */
  const canopy = new THREE.Shape()
  canopy.moveTo(0.16, 1.16)
  canopy.lineTo(-0.62, 1.23)
  canopy.quadraticCurveTo(-1.40, 1.17, -1.82, 0.92)
  canopy.lineTo(-1.72, 0.82)
  canopy.quadraticCurveTo(-1.34, 1.06, -0.62, 1.11)
  canopy.lineTo(0.10, 1.05)
  canopy.lineTo(0.16, 1.16)
  const canopyGeo = extrude(canopy, 1.70, 0.04)

  // metalness near 1 hands the colour entirely to the environment map, and the
  // room env is dim - the greenhouse just went black. Keep it mostly dielectric
  // so the base tone survives and the glass stays a distinct band on the flank.
  const glass = new THREE.MeshStandardMaterial({
    color: 0x55666c, roughness: 0.1, metalness: 0.4, envMapIntensity: 1.0,
  })
  const tyre = new THREE.CylinderGeometry(0.44, 0.44, 0.34, 32)
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.95 })
  const hubGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.38, 24)
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x53607a, roughness: 0.22, metalness: 0.9, envMapIntensity: 0.7,
  })
  const headGeo = new THREE.BoxGeometry(0.09, 0.055, 1.42)
  const headMat = new THREE.MeshBasicMaterial({ color: 0xc2d6ea })
  const tailGeo = new THREE.BoxGeometry(0.07, 0.06, 1.5)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xc4404a })
  const diffGeo = new THREE.BoxGeometry(0.22, 0.2, 1.34)
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x14191c, roughness: 0.7, metalness: 0.2 })
  const portGeo = new THREE.CircleGeometry(0.13, 20)
  const ringGeo = new THREE.RingGeometry(0.15, 0.2, 24)
  const plateGeo = new THREE.PlaneGeometry(0.56, 0.14)
  const lockGeo = new THREE.PlaneGeometry(0.68, 0.26)

  // Roadster palette: two reds, a silver, a graphite, a plum
  const PAINTS = [0x9c2b2b, 0x8f959c, 0x1f2933, 0x6d3f6a, 0xb4442f]

  /* The plate is the whole point of an ANPR demo, so it has to be legible rather
     than a white rectangle: one 2D canvas per car, uploaded as a texture. */
  function plateTexture(text) {
    const c = document.createElement('canvas')
    c.width = 256; c.height = 64
    const g = c.getContext('2d')
    g.fillStyle = '#f1f0e4'; g.fillRect(0, 0, 256, 64)
    g.fillStyle = '#16191d'
    g.font = 'bold 40px "Segoe UI", system-ui, sans-serif'
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(text, 128, 35)
    const t = new THREE.CanvasTexture(c)
    t.anisotropy = 4
    return t
  }

  function buildCar(colour, plateText) {
    const car = new THREE.Group()
    const paint = new THREE.MeshStandardMaterial({
      color: colour, roughness: 0.28, metalness: 0.55, envMapIntensity: 0.8,
    })
    car.add(new THREE.Mesh(bodyGeo, paint))
    car.add(new THREE.Mesh(canopyGeo, glass))

    for (const [x, z] of [[1.46, 0.9], [1.46, -0.9], [-1.42, 0.9], [-1.42, -0.9]]) {
      const w = new THREE.Mesh(tyre, rubber)
      w.rotation.x = Math.PI / 2; w.position.set(x, 0.44, z); car.add(w)
      const hub = new THREE.Mesh(hubGeo, hubMat)
      hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); car.add(hub)
    }

    // full-width light bars, the cheapest signal that this is not a 2005 hatchback
    const head = new THREE.Mesh(headGeo, headMat)
    head.position.set(2.30, 0.56, 0); car.add(head)
    const tail = new THREE.Mesh(tailGeo, tailMat)
    tail.position.set(-2.11, 0.80, 0); car.add(tail)
    const diffuser = new THREE.Mesh(diffGeo, trimMat)
    diffuser.position.set(-2.02, 0.34, 0); car.add(diffuser)

    // charge inlet: the one part of the car that lights up, so the eye lands on it
    const portMat = new THREE.MeshBasicMaterial({ color: idle.clone() })
    const port = new THREE.Mesh(portGeo, portMat)
    port.position.set(-1.35, PORT[1], FLANK + 0.015); car.add(port)
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0, side: THREE.DoubleSide,
    })
    const portRing = new THREE.Mesh(ringGeo, ringMat)
    portRing.position.copy(port.position); car.add(portRing)

    // rear plate, facing the aisle the camera looks down
    const plate = new THREE.Mesh(plateGeo,
      new THREE.MeshBasicMaterial({ map: plateTexture(plateText) }))
    plate.position.set(-PLATE[2], PLATE[1], 0); plate.rotation.y = -Math.PI / 2; car.add(plate)
    const lockMat = new THREE.MeshBasicMaterial({
      color: accent, transparent: true, opacity: 0, side: THREE.DoubleSide,
    })
    const lock = new THREE.Mesh(lockGeo, lockMat)
    lock.position.set(-PLATE[2] - 0.01, PLATE[1], 0); lock.rotation.y = -Math.PI / 2; car.add(lock)

    return { car, portMat, portRing, ringMat, lockMat }
  }

  /* ---------- bays ---------- */
  const plinthGeo = new THREE.CylinderGeometry(0.3, 0.36, 0.1, 20)
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x0c0f16, roughness: 0.7, metalness: 0.3 })
  const columnGeo = new THREE.BoxGeometry(0.4, 1.2, 0.28)
  const columnMat = new THREE.MeshStandardMaterial({
    color: 0x66776e, roughness: 0.35, metalness: 0.7, envMapIntensity: 0.5,
  })
  const capGeo = new THREE.BoxGeometry(0.44, 0.34, 0.32)
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x2b3444, roughness: 0.3, metalness: 0.75, envMapIntensity: 0.5,
  })
  const screenGeo = new THREE.PlaneGeometry(0.3, 0.2)
  const barGeo = new THREE.PlaneGeometry(0.26, 0.055)
  const barBgMat = new THREE.MeshBasicMaterial({ color: 0x1d232e })
  const ledGeo = new THREE.SphereGeometry(0.05, 12, 12)
  const padGeo = new THREE.PlaneGeometry(2.3, 5.0)
  const poolGeo = new THREE.RingGeometry(0.4, 1.1, 32)
  const pulseGeo = new THREE.SphereGeometry(0.06, 10, 10)
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x3b4453, roughness: 0.8 })
  const v3 = p => new THREE.Vector3(p[0], p[1], p[2])

  const bays = BAYS.map((soc, i) => {
    const x = BAY_X[i]
    const denied = soc != null && !granted(PLATES[i])

    // the EV pad tints the whole bay, so an empty EV bay still reads as an EV bay
    const padMat = new THREE.MeshBasicMaterial({
      color: denied ? deny : accent, transparent: true, opacity: 0.14,
    })
    const pad = new THREE.Mesh(padGeo, padMat)
    pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.003, CAR_Z - 0.4); world.add(pad)

    const post = new THREE.Group(); post.position.set(x + POST_DX, 0, CAR_Z + POST_DZ); world.add(post)
    const plinth = new THREE.Mesh(plinthGeo, plinthMat); plinth.position.y = 0.05; post.add(plinth)
    const column = new THREE.Mesh(columnGeo, columnMat); column.position.y = 0.65; post.add(column)
    const cap = new THREE.Mesh(capGeo, capMat); cap.position.y = 1.4; post.add(cap)

    const screenMat = new THREE.MeshBasicMaterial({ color: idle.clone() })
    const screen = new THREE.Mesh(screenGeo, screenMat)
    screen.position.set(0, 1.4, 0.162); post.add(screen)

    // SOC bar on the post face, the only literal readout in the scene
    const barBg = new THREE.Mesh(barGeo, barBgMat)
    barBg.position.set(0, 1.05, 0.142); post.add(barBg)
    const barMat = new THREE.MeshBasicMaterial({ color: idle.clone() })
    const bar = new THREE.Mesh(barGeo, barMat)
    bar.position.set(0, 1.05, 0.144); post.add(bar)

    const ledMat = new THREE.MeshBasicMaterial({ color: idle.clone() })
    const led = new THREE.Mesh(ledGeo, ledMat); led.position.set(0, 1.64, 0); post.add(led)

    // pool of light under the post; brightens only while power flows
    const poolMat = new THREE.MeshBasicMaterial({
      color: denied ? deny : accent, transparent: true, opacity: 0.05, side: THREE.DoubleSide,
    })
    const pool = new THREE.Mesh(poolGeo, poolMat)
    pool.rotation.x = -Math.PI / 2; pool.position.set(x + POST_DX, 0.012, CAR_Z + POST_DZ); world.add(pool)

    const bay = { soc, denied, padMat, screenMat, barMat, bar, ledMat, led, poolMat, kw: 0, flow: 0 }

    if (soc == null) return bay

    // nose-in: the profile is built along +x, so a quarter turn points it at the wall
    const built = buildCar(PAINTS[i % PAINTS.length], PLATES[i])
    built.car.position.set(x, 0, CAR_Z); built.car.rotation.y = Math.PI / 2; world.add(built.car)
    Object.assign(bay, built)

    // the cars never move, so the cable is built once rather than per frame
    const curve = new THREE.CatmullRomCurve3(cablePath(x).map(v3))
    world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.045, 7, false), cableMat))

    // energy pulses ride the cable curve; faded out entirely while the bay waits
    bay.curve = curve
    bay.pulses = [0, 0.5].map(t => {
      const p = new THREE.Mesh(pulseGeo,
        new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0 }))
      p.userData.t = t; world.add(p); return p
    })
    return bay
  })

  /* ---------- ANPR ---------- */
  /* One camera on the downstand beam, sweeping the bay row. It is the gate: a
     plate that is not on the permit list never gets a charging session, whatever
     the supply has spare. Its beam is a cone stretched from the lens to the plate
     being read, so the link is visible rather than implied. */
  const anpr = new THREE.Group()
  anpr.position.set(0, CEIL - 0.52, 0.46); world.add(anpr)
  anpr.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x2b3444, roughness: 0.35, metalness: 0.7 })))
  // the group is aimed with lookAt, which points its -z at the target, so the lens
  // has to sit on -z or the camera reads as facing backwards
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: 0x11161c, roughness: 0.2, metalness: 0.6 }))
  lens.rotation.x = Math.PI / 2; lens.position.z = -0.2; anpr.add(lens)
  const eyeMat = new THREE.MeshBasicMaterial({ color: accent })
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), eyeMat)
  eye.position.set(0, 0.14, -0.05); anpr.add(eye)
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x5b665f, roughness: 0.5, metalness: 0.6 }))
  bracket.position.set(0, CEIL - 0.26, 0.46); world.add(bracket)

  // apex at the origin, base one unit along +y, so scale.y is the beam's length
  const beamGeo = new THREE.ConeGeometry(0.3, 1, 16, 1, true)
  beamGeo.rotateX(Math.PI); beamGeo.translate(0, 0.5, 0)
  const beamMat = new THREE.MeshBasicMaterial({
    color: accent, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
  })
  const scanBeam = new THREE.Mesh(beamGeo, beamMat)
  scanBeam.visible = false; world.add(scanBeam)
  const UP = new THREE.Vector3(0, 1, 0)
  const aim = new THREE.Vector3(), plateAt = new THREE.Vector3()

  /* ---------- interaction ---------- */
  let dragging = false, lastX = 0
  const onDown = e => { dragging = true; lastX = e.clientX }
  const onUp = () => { dragging = false }
  const onMove = e => {
    if (dragging) { baseAngle -= (e.clientX - lastX) * 0.006; lastX = e.clientX }
  }
  // a phone frame is nearly square and crops the bay row off the sides, so back
  // the camera off there rather than widening the lens into a fisheye
  let radius = camR
  function resize() {
    const w = viewport.clientWidth, h = viewport.clientHeight
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
    radius = camR * Math.min(1.45, Math.max(1, 1.9 / camera.aspect))
  }
  const ro = new ResizeObserver(resize)

  /* ---------- state ---------- */
  let balanced = true
  let reported = ''
  let elapsed = 0

  const clock = new THREE.Clock()
  let raf
  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05)
    const now = performance.now()
    elapsed += dt

    if (!dragging) sway += dt * 0.16
    // kept narrow on purpose: a wider arc swings the bay row away from the camera
    camAngle += (baseAngle + Math.sin(sway) * 0.14 - camAngle) * 0.06
    camera.position.set(Math.sin(camAngle) * radius, camH * (radius / camR), Math.cos(camAngle) * radius)
    camera.lookAt(0, 0.9, -3.0)

    // every permitted bay is full: start the morning again rather than sit dead
    if (bays.every(b => b.soc == null || b.denied || b.soc >= 100)) {
      for (const [i, b] of bays.entries()) if (b.soc != null) b.soc = BAYS[i]
    }

    // a refused plate reaches the allocator as an empty bay: no permit, no session
    const kw = allocate(
      bays.map(b => (b.denied ? null : b.soc)),
      balanced ? SITE_LIMIT_KW : Infinity,
    )
    const beat = 0.5 + 0.5 * Math.sin(now * 0.004)
    let draw = 0, live = 0

    /* the read: swing to the plate, hold the beam through the middle of the dwell,
       drop it before moving on, so each bay gets a visible start and finish */
    const scan = scanTarget(elapsed, PLATES)
    const held = Math.max(0, Math.sin(((elapsed % SCAN_DWELL) / SCAN_DWELL - 0.12) / 0.72 * Math.PI))
    if (scan >= 0) {
      plateAt.set(BAY_X[scan] + PLATE[0], PLATE[1], CAR_Z + PLATE[2])
      anpr.lookAt(plateAt)
      aim.subVectors(plateAt, anpr.position)
      scanBeam.position.copy(anpr.position)
      scanBeam.scale.set(1, aim.length(), 1)
      scanBeam.quaternion.setFromUnitVectors(UP, aim.normalize())
      scanBeam.visible = held > 0.02
      beamMat.color.copy(bays[scan].denied ? deny : accent)
      beamMat.opacity = held * 0.22
      eyeMat.color.copy(bays[scan].denied ? deny : accent)
    }

    for (const [i, b] of bays.entries()) {
      b.kw = kw[i]
      draw += b.kw
      if (b.kw > 0) live++
      // eased so a bay handing power to its neighbour fades rather than snaps
      b.flow += ((b.kw > 0 ? 1 : 0) - b.flow) * Math.min(dt * 3.5, 1)
      const f = b.flow
      // a refused bay sits red and steady; a permitted one lights with its flow
      const tone = b.denied ? deny : accent
      const lit = b.denied ? 0.85 : f

      if (b.soc != null) b.soc = Math.min(100, b.soc + dt * (b.kw / BAY_KW) * 0.55)

      b.ledMat.color.copy(idle).lerp(tone, lit)
      b.led.scale.setScalar(1 + (b.denied ? 0 : f * beat * 0.7))
      b.screenMat.color.copy(idle).lerp(tone, b.denied ? 0.7 : f * 0.9)
      b.barMat.color.copy(idle).lerp(tone, b.denied ? 0.5 : f)
      b.poolMat.opacity = 0.05 + (b.denied ? 0.06 : f * (0.1 + 0.08 * beat))
      b.padMat.opacity = 0.14 + f * 0.12

      // the bar fills from its left edge, so scale and shift by the same half-width
      const level = b.soc == null ? 0 : b.soc / 100
      b.bar.scale.x = Math.max(level, 0.001)
      b.bar.position.x = 0.13 * (1 - b.bar.scale.x)

      if (b.portMat) {
        b.portMat.color.copy(idle).lerp(tone, b.denied ? 0.7 : f)
        b.ringMat.opacity = f * (0.25 + 0.4 * beat)
        b.portRing.scale.setScalar(1 + f * beat * 0.35)
        // the plate frame lights only while this bay is the one being read
        b.lockMat.color.copy(tone)
        b.lockMat.opacity = i === scan ? held * 0.6 : 0
      }
      for (const p of b.pulses ?? []) {
        p.userData.t = (p.userData.t + dt * 0.5) % 1
        b.curve.getPoint(p.userData.t, p.position)
        p.material.opacity = f * (0.35 + 0.65 * Math.sin(p.userData.t * Math.PI))
      }
    }

    rim.intensity = 0.5 + (live / bays.length) * 1.6

    const state = `${live}|${draw}|${scan}|${bays.map(b => b.soc == null ? '' : Math.round(b.soc)).join()}`
    if (state !== reported) {
      reported = state
      onState?.({
        live, draw,
        over: draw > SITE_LIMIT_KW,
        plate: scan >= 0 ? PLATES[scan] : null,
        permitted: scan >= 0 && !bays[scan].denied,
        occupied: bays.filter(b => b.soc != null).length,
        total: bays.length,
      })
    }

    renderer.render(scene, camera)
    raf = requestAnimationFrame(tick)
  }

  function detach() {
    cancelAnimationFrame(raf); ro.disconnect()
    removeEventListener('pointerup', onUp)
    viewport.removeEventListener('pointerdown', onDown)
    viewport.removeEventListener('pointermove', onMove)
    canvas.remove(); viewport = null; onState = null
  }

  function attach(host, cb) {
    viewport = host; onState = cb
    reported = ''          // a remounted readout starts back at its defaults
    host.prepend(canvas)
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointermove', onMove)
    addEventListener('pointerup', onUp)
    resize()               // size up front, so no frame is drawn at the 300x150 default
    ro.observe(host)
    clock.getDelta()       // drop the time spent detached, or every bar jumps
    tick()
    return detach
  }

  // shaders compile on first draw otherwise, which is most of the stall
  renderer.compile(scene, camera)
  return { attach, setBalanced: v => { balanced = v } }
}

/* One WebGL context and one scene for the whole page load, same as the warehouse.
   Building this costs the empty frame on a route change - the env map, the
   extruded car, five plate textures and the shader compile - so the canvas is
   parked and re-parented rather than rebuilt.
   ponytail: never disposed - one context, one scene, one page. */
let live = null
export const mountParking = (host, onState) => {
  const scene = live = live || build()
  return { detach: scene.attach(host, onState), setBalanced: scene.setBalanced }
}
// pay the build on an idle page instead of on the navigation itself
export const warmParking = () => { live = live || build() }
