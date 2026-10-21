import * as THREE from 'three'

/* Scroll stories: one blueprint-style facility, a camera script per page.
   Everything is drawn as lines, so there are no model files to load.
   k runs from -0.5 (section entering) to n - 0.5 (last chapter centred);
   chapter i is centred at k = i + 0.5. */

// Each chapter: a camera shot [position, look-at] and the layers drawn in it.
// Layers: routes (robot paths), power (feeder and gauges), data (links and the
// dashboard), drawing (envelope and dimensions), explode (zones pulled apart).
const WIDE = [[3, 36, 42], [1, 4, -1]], RACKS = [[-4, 10, 16], [-7, 0.5, -1]]
const DEPOT = [[19, 8, 15], [11, 0.5, -1]], RISE = [[4, 12, 24], [1, 5, -3]], DASH = [[1, 10, 5], [1, 9, -7]]
export const SCRIPTS = {
  home: [
    { shot: RACKS, on: 'routes' },
    { shot: DEPOT, on: 'routes power' },
    { shot: RISE, on: 'routes power data' },
    { shot: WIDE, on: 'routes power data drawing explode' },
  ],
  'robotics-logistics': [
    { shot: [[-5, 4, 7], [-8, 0.5, -1]], on: '' },            // the fleet, up close
    { shot: [[-8, 15, 13], [-8, 0, -1]], on: 'routes' },      // tasks sequenced as routes
    { shot: RISE, on: 'routes data' },                        // telemetry into one view
    { shot: DASH, on: 'routes data' },                        // the KPIs themselves
  ],
  'mobility-energy': [
    { shot: [[13, 4, 7], [10, 1, -2]], on: '' },              // the chargers
    { shot: DEPOT, on: 'power' },                             // load shared under the limit
    { shot: [[13, 11, 19], [8, 5, -4]], on: 'power data' },   // battery state streamed out
    { shot: [[11, 26, 26], [11, 0, -1]], on: 'power drawing' }, // the estate as a whole
  ],
  'software-digital': [
    { shot: [[3, 22, 30], [1, 1, -1]], on: '' },              // what already runs
    { shot: RISE, on: 'data' },                               // integration
    { shot: DASH, on: 'data' },                               // the application
    { shot: WIDE, on: 'routes power data explode' },          // the platform under it
  ],
  'engineering-consultancy': [
    { shot: RACKS, on: 'routes' },                            // where automation pays
    { shot: RISE, on: 'routes power data' },                  // the architecture
    { shot: WIDE, on: 'drawing' },                            // options measured up
    { shot: [[24, 28, 30], [1, 2, -1]], on: 'drawing explode data' }, // the case, taken apart
  ],
}
const LAYERS = ['routes', 'power', 'data', 'drawing', 'explode']
const clamp01 = v => Math.min(1, Math.max(0, v))
const ease = t => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t

// Pure, so it is testable without WebGL. Each chapter's shot and layers hold
// through its middle and blend to the next in the margins; the first chapter
// fades in as the section arrives.
export function storyAt(script, k) {
  const steps = SCRIPTS[script], n = steps.length
  const u = Math.min(Math.max(k - 0.5, 0), n - 1)
  const i = Math.min(Math.floor(u), n - 2)
  const t = ease(clamp01((u - i - 0.25) / 0.5)), enter = clamp01(k + 0.5)
  const a = steps[i], b = steps[i + 1]
  const mix = (x, y) => x.map((v, j) => lerp(v, y[j], t))
  const has = (s, L) => (s.on.split(' ').includes(L) ? 1 : 0)
  return {
    chapter: Math.min(Math.max(Math.floor(k), 0), n - 1),
    pos: mix(a.shot[0], b.shot[0]), look: mix(a.shot[1], b.shot[1]),
    layers: Object.fromEntries(LAYERS.map(L => [L, enter * lerp(has(a, L), has(b, L), t)])),
  }
}

const mat = (color, opacity = 1) => new THREE.LineBasicMaterial({ color, transparent: true, opacity })
const edges = (geo, m) => new THREE.LineSegments(new THREE.EdgesGeometry(geo), m)
const v3 = p => new THREE.Vector3(...p)
const polyline = (pts, m) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(v3)), m)
function path(pts, closed) {
  const c = new THREE.CurvePath(), v = pts.map(v3)
  for (let i = 0; i < v.length - (closed ? 0 : 1); i++) c.add(new THREE.LineCurve3(v[i], v[(i + 1) % v.length]))
  return c
}
// a moving dot per entry; positions written each frame
function dots(n, m) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  return new THREE.Points(g, m)
}
// dimension line with end ticks, the drafting kind
function dimension(a, b, tick, m) {
  const g = new THREE.Group(), A = v3(a), B = v3(b), T = v3(tick)
  g.add(polyline([a, b], m))
  for (const p of [A, B]) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p.clone().sub(T), p.clone().add(T)]), m))
  return g
}

export function mountFacility(host, script = 'home') {
  // colours come from the site's CSS tokens, so the scene follows the theme
  const token = name => new THREE.Color(getComputedStyle(host).getPropertyValue(name).trim())
  const ACCENT = token('--accent'), DIM = token('--line'), MID = token('--ink-3'), BG = token('--bg'), INK = token('--ink')
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setClearColor(BG)
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(BG, 34, 90)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200)

  const grid = new THREE.GridHelper(80, 40, DIM, DIM)
  grid.material.transparent = true; grid.material.opacity = 0.6
  scene.add(grid)

  // 1 · warehouse: racks and a robot fleet on looping routes
  const warehouse = new THREE.Group(); scene.add(warehouse)
  const rackMat = mat(MID, 0.55)
  for (const x of [-14, -10, -6, -2]) for (const z of [-5, -1, 3]) {
    const rack = edges(new THREE.BoxGeometry(3, 2.6, 1.2), rackMat)
    rack.position.set(x, 1.3, z); warehouse.add(rack)
    for (const y of [0.9, 1.8]) {
      const shelf = edges(new THREE.PlaneGeometry(3, 1.2), rackMat)
      shelf.rotation.x = -Math.PI / 2; shelf.position.set(x, y, z); warehouse.add(shelf)
    }
  }
  const routeMat = mat(ACCENT, 0)
  const loops = [[-7.1, -2.9], [-3.1, 1.1], [0.9, 5.1]].map(([a, b]) => {
    const pts = [[-16.2, 0.05, a], [0.2, 0.05, a], [0.2, 0.05, b], [-16.2, 0.05, b]]
    const route = polyline([...pts, pts[0]], routeMat); warehouse.add(route)
    return path(pts, true)
  })
  const robotMat = mat(ACCENT, 1)
  const robots = Array.from({ length: 9 }, (_, n) => {
    const g = new THREE.Group()
    const body = edges(new THREE.BoxGeometry(0.8, 0.35, 1), robotMat); body.position.y = 0.25; g.add(body)
    const top = edges(new THREE.BoxGeometry(0.55, 0.12, 0.6), robotMat); top.position.y = 0.5; g.add(top)
    g.userData = { loop: loops[n % 3], t: (n / 9 + (n % 3) * 0.17) % 1, speed: 0.018 + (n % 4) * 0.004 }
    warehouse.add(g); return g
  })

  // 2 · depot: chargers, parked vehicles, battery gauges, a powered feeder
  const depot = new THREE.Group(); scene.add(depot)
  const kitMat = mat(MID, 0.6), powerMat = mat(ACCENT, 0.15)
  const BAYS = [7, 9.6, 12.2, 14.8]
  const gauges = BAYS.map((x, n) => {
    const post = edges(new THREE.BoxGeometry(0.6, 1.8, 0.5), kitMat); post.position.set(x, 0.9, -3); depot.add(post)
    const car = edges(new THREE.BoxGeometry(1.8, 0.6, 3.6), kitMat); car.position.set(x, 0.45, 0.6); depot.add(car)
    const cab = edges(new THREE.BoxGeometry(1.5, 0.5, 1.8), kitMat); cab.position.set(x, 1, 0.9); depot.add(cab)
    depot.add(polyline([[x, 1.2, -2.75], [x, 1.2, -1.9], [x, 0.75, -1.2]], powerMat))
    const frame = edges(new THREE.BoxGeometry(0.28, 1.6, 0.28), kitMat); frame.position.set(x + 1.3, 0.8, 0.6); depot.add(frame)
    const fill = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.52, 0.2), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.85 }))
    fill.geometry.translate(0, 0.76, 0); fill.position.set(x + 1.3, 0.04, 0.6); depot.add(fill)
    return { fill, base: [0.22, 0.48, 0.15, 0.35][n] }
  })
  const xfmr = edges(new THREE.BoxGeometry(1.6, 2, 1.6), kitMat); xfmr.position.set(18, 1, -4.6); depot.add(xfmr)
  const feederPts = [[17.2, 1.6, -4.6], [6, 1.6, -4.6]]
  depot.add(polyline(feederPts, powerMat))
  for (const x of BAYS) depot.add(polyline([[x, 1.6, -4.6], [x, 1.6, -3.25]], powerMat))
  const feeder = path(feederPts, false)
  const powerDots = dots(6, new THREE.PointsMaterial({ color: ACCENT, size: 5, sizeAttenuation: false, transparent: true, opacity: 0 }))
  depot.add(powerDots)

  // 3 · software: one dashboard every machine reports into
  const dash = new THREE.Group(); dash.position.set(1, 9, -7); scene.add(dash)
  const dashMat = mat(ACCENT, 0)
  dash.add(edges(new THREE.PlaneGeometry(12, 6.4), dashMat))
  dash.add(polyline([[-6, 2.4, 0], [6, 2.4, 0]], dashMat))
  dash.add(polyline([[-5.4, -1.6, 0], [-3.8, -0.4, 0], [-2.4, -0.9, 0], [-0.9, 0.8, 0], [0.4, 0.2, 0]], dashMat))
  ;[1.1, 1.8, 0.9, 2.4, 1.5].forEach((h, n) => {
    const bar = edges(new THREE.PlaneGeometry(0.6, h), dashMat); bar.position.set(1.6 + n * 0.9, -2.6 + h / 2, 0); dash.add(bar)
  })
  const sources = [...robots, ...gauges.map(g => g.fill)]
  const linkGeo = new THREE.BufferGeometry()
  linkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sources.length * 6), 3))
  const linkMat = mat(ACCENT, 0)
  scene.add(new THREE.LineSegments(linkGeo, linkMat))
  const dataDots = dots(sources.length, new THREE.PointsMaterial({ color: INK, size: 4, sizeAttenuation: false, transparent: true, opacity: 0 }))
  scene.add(dataDots)

  // 4 · consultancy: building envelope and dimensions, the whole site as a drawing
  const shellMat = new THREE.LineDashedMaterial({ color: MID, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: 0 })
  const shell = edges(new THREE.BoxGeometry(38, 6, 17), shellMat); shell.position.set(1, 3, -1); shell.computeLineDistances(); scene.add(shell)
  const dimMat = mat(ACCENT, 0)
  scene.add(dimension([-18, 0.05, 10], [20, 0.05, 10], [0, 0, 0.5], dimMat))
  scene.add(dimension([22, 0.05, -9.5], [22, 0.05, 7.5], [0.5, 0, 0], dimMat))
  scene.add(dimension([-20, 0, 7.5], [-20, 6, 7.5], [0.5, 0, 0], dimMat))

  // framing: the scene sits right of the text on wide screens, above it on narrow ones
  let wide = true
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h; wide = w > 900
    if (wide) camera.setViewOffset(w * 1.4, h, 0, 0, w, h)
    else camera.setViewOffset(w, h * 1.2, 0, h * 0.2, w, h)
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  let target = -0.5, k = -0.5, raf = 0, last = performance.now()
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3(), dst = new THREE.Vector3()
  function frame(now) {
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05); last = now   // rAF stamps can predate `last`
    k += (target - k) * Math.min(1, dt * 6)     // a little inertia behind the scrollbar
    const st = storyAt(script, k), { routes, power, data, drawing, explode } = st.layers
    pos.set(...st.pos); look.set(...st.look)
    if (!wide) pos.sub(look).multiplyScalar(1.8).add(look)   // narrow screens need more distance
    const dist = pos.distanceTo(look); scene.fog.near = dist * 0.8; scene.fog.far = dist * 2.4   // fog follows the shot
    camera.position.copy(pos); camera.lookAt(look)

    routeMat.opacity = 0.7 * routes
    for (const r of robots) {
      const u = r.userData; u.t = (u.t + u.speed * dt) % 1
      // CurvePath returns null at t≈1 when its summed lengths drift, so stop short
      r.position.copy(u.loop.getPointAt(Math.min(u.t, 0.9999)))
      const d = u.loop.getTangentAt(Math.min(u.t, 0.9999)); r.rotation.y = Math.atan2(d.x, d.z)
    }

    powerMat.opacity = 0.15 + 0.85 * power
    powerDots.material.opacity = power
    const pp = powerDots.geometry.attributes.position
    for (let n = 0; n < pp.count; n++) pp.setXYZ(n, ...feeder.getPointAt(Math.min((now / 4000 + n / pp.count) % 1, 0.9999)).toArray())
    pp.needsUpdate = true
    for (const g of gauges) g.fill.scale.y = g.base + (1 - g.base) * power * 0.75

    // explode: zones part, the dashboard lifts
    warehouse.position.x = -2.5 * explode; depot.position.x = 2.5 * explode; dash.position.y = 9 + 2 * explode

    dashMat.opacity = data; linkMat.opacity = 0.45 * data; dataDots.material.opacity = data
    const lp = linkGeo.attributes.position, dp = dataDots.geometry.attributes.position
    sources.forEach((s, n) => {
      s.getWorldPosition(tmp); tmp.y += 0.6
      dash.localToWorld(dst.set(-5.4 + (10.8 * n) / (sources.length - 1), -3.2, 0))
      dst.lerpVectors(tmp, dst, data)
      lp.setXYZ(n * 2, tmp.x, tmp.y, tmp.z); lp.setXYZ(n * 2 + 1, dst.x, dst.y, dst.z)
      const t = (now / 1600 + n * 0.37) % 1
      dp.setXYZ(n, tmp.x + (dst.x - tmp.x) * t, tmp.y + (dst.y - tmp.y) * t, tmp.z + (dst.z - tmp.z) * t)
    })
    lp.needsUpdate = true; dp.needsUpdate = true

    shellMat.opacity = 0.8 * drawing; dimMat.opacity = drawing

    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }

  // draw only while the stage is on screen
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf); raf = 0
    if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(frame) }
  })
  io.observe(host)

  return {
    setProgress(v) { target = v },
    dispose() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect()
      scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
      renderer.dispose(); canvas.remove()
    },
  }
}
