import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* Scroll stories: a blueprint-style 3D world per page, driven by a camera script.
   Everything is drawn as lines, so there are no model files to load.
   k runs from -0.5 (section entering) to n + 0.5 (section gone);
   chapter i is centred at k = i + 0.5. */

// Each chapter: a camera shot [position, look-at] and the world's layers drawn
// in it. Layer names belong to the world of the same key in WORLDS below.
export const SCRIPTS = {
  home: [   // one robot's job, followed through the four services
    { shot: [[-3.4, 2.3, -3.2], [-8.4, 0.6, -4.8]], on: 'task' },                   // AMR-07 fetches a tote
    { shot: [[12.8, 3, -3.4], [9.2, 0.7, -8.4]], on: 'task power' },                // it docks to charge
    { shot: [[2.5, 3.6, 3.2], [2.5, 3.5, -9.5]], on: 'task power data' },          // the live view of it all
    { shot: [[13, 34, 36], [15, 0, -1]], on: 'task power data plan' },              // phase two, planned
  ],
  'robotics-logistics': [
    { shot: [[4.5, 3.2, 6], [0, 1, 0]], on: 'explode' },          // one robot, in parts
    { shot: [[0, 13, 19], [0, 0, 0]], on: 'fleet' },              // a mixed-vendor fleet
    { shot: [[13, 11, 15], [0, 0, 0]], on: 'fleet flow' },        // work flowing to the pick station
    { shot: [[0, 30, 10], [0, 0, 0]], on: 'fleet flow heat' },    // throughput, from above
  ],
  'mobility-energy': [
    { shot: [[4.5, 3, 6.5], [0, 1.2, -0.4]], on: 'charge' },      // one vehicle charging
    { shot: [[6, 7, -1], [-3, 2, -9]], on: 'load' },              // chargers sharing one supply
    { shot: [[5, 6, 9], [0, 3, 1]], on: 'charge cells' },         // the pack, cell by cell
    { shot: [[2, 28, 26], [0, 0, -3]], on: 'load depart' },       // the depot running
  ],
  'software-digital': [
    { shot: [[12, 7, 13], [0, 1, 0]], on: 'links' },              // existing systems into one hub
    { shot: [[9, 7, 13], [0, 3.8, 0]], on: 'links cloud' },       // backend tiers
    { shot: [[0, 9, 17], [0, 7.5, 0]], on: 'links cloud apps' },  // the applications
    { shot: [[18, 17, 24], [0, 5, 0]], on: 'links cloud apps harden' }, // hardened end to end
  ],
  'engineering-consultancy': [
    { shot: [[4, 32, 22], [2, 0, 0]], on: 'survey' },             // the site, measured
    { shot: [[0, 11, 20], [0, 6, 0]], on: 'arch' },               // current and target architecture
    { shot: [[12, 9, 22], [0, 2, 9]], on: 'options' },            // options, costed
    { shot: [[9, 7, 20], [1, 2, 10]], on: 'options decision' },   // the recommendation
  ],
}
const clamp01 = v => Math.min(1, Math.max(0, v))
const ease = t => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t

// Pure, so it is testable without WebGL. Each chapter's shot and layers hold
// through its middle and blend to the next in the margins. The camera never
// stops at the edges: it glides down into the first shot as the section
// arrives and rises out of the last as it leaves, so pinning isn't a jolt.
export function storyAt(script, k) {
  const steps = SCRIPTS[script], n = steps.length
  const u = Math.min(Math.max(k - 0.5, 0), n - 1)
  const i = Math.min(Math.floor(u), n - 2)
  const t = ease(clamp01((u - i - 0.25) / 0.5)), enter = ease(clamp01(k + 0.5))
  const pull = ease(clamp01(0.5 - k)) + ease(clamp01(k - n + 0.5))   // 1 at either edge, 0 once pinned
  const a = steps[i], b = steps[i + 1]
  const mix = (x, y) => x.map((v, j) => lerp(v, y[j], t))
  const has = (s, L) => (s.on.split(' ').includes(L) ? 1 : 0)
  const names = [...new Set(steps.flatMap(s => s.on.split(' ')))]
  const look = mix(a.shot[1], b.shot[1])
  const pos = mix(a.shot[0], b.shot[0]).map((v, j) => !pull ? v : look[j] + (v - look[j]) * (1 + 0.5 * pull) + (j === 1 ? 4 * pull : 0))
  return {
    chapter: Math.min(Math.max(Math.floor(k), 0), n - 1),
    pos, look,
    layers: Object.fromEntries(names.map(L => [L, enter * lerp(has(a, L), has(b, L), t)])),
  }
}

/* ---------- drawing helpers ---------- */

// materials remember their full opacity, so a layer can fade as a group
const keep = (m, max) => { m.userData.max = max; return m }
const mat = (color, max = 1) => keep(new THREE.LineBasicMaterial({ color, transparent: true, opacity: max }), max)
const dashed = (color, max = 1) => keep(new THREE.LineDashedMaterial({ color, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: max }), max)
const solid = (color, max = 0.85) => keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: max }), max)
function fadeGroup(g, v) {
  g.visible = v > 0.005
  g.traverse(o => { if (o.material) o.material.opacity = o.material.userData.max * v })
}

const v3 = p => new THREE.Vector3(...p)
const place = (o, p) => { o.position.set(...p); o.computeLineDistances?.(); return o }
const edges = (geo, m, angle = 1) => new THREE.LineSegments(new THREE.EdgesGeometry(geo, angle), m)
const box = (w, h, d, m, p) => place(edges(new THREE.BoxGeometry(w, h, d), m), p)
const cyl = (r, h, m, p) => place(edges(new THREE.CylinderGeometry(r, r, h, 24), m, 30), p)   // rims only
function slab(w, d, m, p) {   // a flat rectangle on the floor plane
  const e = edges(new THREE.PlaneGeometry(w, d), m); e.rotation.x = -Math.PI / 2
  return place(e, p)
}
const polyline = (pts, m) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(v3)), m); l.computeLineDistances(); return l }
const ring = (r, m, p) => place(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
  Array.from({ length: 48 }, (_, i) => new THREE.Vector3(Math.cos(i / 48 * Math.PI * 2) * r, 0, Math.sin(i / 48 * Math.PI * 2) * r))), m), p)
function gauge(m, p, w, h) {   // a solid bar that grows upward from p via scale.y
  const g = new THREE.BoxGeometry(w, h, w); g.translate(0, h / 2, 0)
  return place(new THREE.Mesh(g, m), p)
}
function dimension(a, b, tick, m) {   // a drafting dimension line with end ticks
  const g = new THREE.Group(), T = v3(tick)
  g.add(polyline([a, b], m))
  for (const p of [v3(a), v3(b)]) g.add(polyline([p.clone().sub(T).toArray(), p.clone().add(T).toArray()], m))
  return g
}
function path(pts, closed) {
  const c = new THREE.CurvePath(), v = pts.map(v3)
  for (let i = 0; i < v.length - (closed ? 0 : 1); i++) c.add(new THREE.LineCurve3(v[i], v[(i + 1) % v.length]))
  return c
}
// CurvePath returns null at t≈1 when its summed lengths drift, so wrap and stop short
const wrap = t => Math.min(((t % 1) + 1) % 1, 0.9999)
const at = (c, t) => c.getPointAt(wrap(t))
function ride(o, c, t) {   // place o on curve c, facing along it
  o.position.copy(at(c, t))
  const d = c.getTangentAt(wrap(t)); o.rotation.y = Math.atan2(d.x, d.z)
}
function dots(n, color, size) {   // points whose positions are written each frame
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
  return new THREE.Points(g, keep(new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity: 0 }), 1))
}
// spread a set of dots over several curves and move them along
function stream(pts, curves, t0) {
  const a = pts.geometry.attributes.position, per = Math.ceil(a.count / curves.length)
  for (let i = 0; i < a.count; i++) {
    const c = i % curves.length, k = Math.floor(i / curves.length)
    a.setXYZ(i, ...at(curves[c], t0 + k / per + c * 0.13).toArray())
  }
  a.needsUpdate = true
}

/* ---------- worlds: build(scene, colours, { renderer, grid }) => update(layers, now, dt, k) ---------- */

// Home: a solid, lit warehouse, and one robot's job through it. Scroll drives
// AMR-07 along ROUTE as [k, x, z]: down aisle B to its tote, to the pick
// station, then into charging bay 2. Each leg eases to a stop.
const ROUTE = [[-0.5, 0, -4], [0.3, -8.15, -4], [0.6, -8.15, -4], [0.95, 1.6, -4], [1.05, 1.6, -4], [1.3, 9, -4.4], [1.45, 9, -8.2]]
const turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
export function routeAt(k) {
  let j = 0
  while (j < ROUTE.length - 2 && k >= ROUTE[j + 1][0]) j++
  const [k0, x0, z0] = ROUTE[j], [k1, x1, z1] = ROUTE[j + 1], raw = clamp01((k - k0) / (k1 - k0)), t = ease(raw)
  const moving = s => ROUTE[s + 1][1] !== ROUTE[s][1] || ROUTE[s + 1][2] !== ROUTE[s][2]
  const dir = s => Math.atan2(ROUTE[s + 1][1] - ROUTE[s][1], ROUTE[s + 1][2] - ROUTE[s][2])
  let s = j; while (s > 0 && !moving(s)) s--           // a stop keeps the heading it arrived with
  let p = s - 1; while (p > 0 && !moving(p)) p--
  const h1 = dir(s), h0 = p >= 0 && moving(p) ? dir(p) : h1
  return { x: lerp(x0, x1, t), z: lerp(z0, z1, t), heading: s === j ? turnTo(h0, h1, clamp01(raw / 0.3)) : h1 }
}
const rnd = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x) }
// canvases exist only in the browser; the tests build worlds without them
const paper = (w, h) => (typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }))
function instances(geo, m, list) {   // list of [x, y, z, sx, sy, sz]
  const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D()
  list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix) })
  im.castShadow = im.receiveShadow = true
  return im
}

function home(scene, C, { renderer, grid } = {}) {
  if (renderer) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const pm = new THREE.PMREMGenerator(renderer)
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose()
  }
  if (grid) grid.visible = false
  const std = (color, roughness = 0.7, metalness = 0, envMapIntensity = 0.35) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity })
  const M = {
    floor: std(C.BG.clone().multiplyScalar(0.95), 0.9), wall: std(0xe9e6dc, 0.95), tape: std(0xe2b23a, 0.8),
    upright: std(0x2f5d8a, 0.5, 0.3), beam: std(0xdf7a2c, 0.5, 0.2), card: std(0xffffff, 0.9),
    shell: std(0xf2f3ef, 0.4, 0, 0.6), dark: std(0x2a302e, 0.6), tote: std(0x2f6fb3, 0.45),
    bench: std(0xc8ccc5, 0.6, 0.2), bay: std(C.A, 0.8), glow: new THREE.MeshBasicMaterial({ color: C.A }),
  }

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0bf, 0.9))
  const sun = new THREE.DirectionalLight(0xfff3df, 2.4)
  sun.position.set(14, 26, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 24, bottom: -24, far: 80 }); sun.shadow.normalBias = 0.03
  scene.add(sun)

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), M.floor)
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor)
  const wall = new THREE.Mesh(new THREE.BoxGeometry(35, 6.5, 0.3), M.wall)
  wall.position.set(-1.5, 3.25, -9.65); wall.receiveShadow = true; scene.add(wall)

  // pallet racking: four rows, six bays, cartons on every level
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const ROWS = [-6, -2, 2, 6], X0 = -17.6, BAY = 2.7, LEVELS = [0, 1.05, 2.15, 3.25]
  const ups = [], beams = [], cartons = []
  ROWS.forEach((z, r) => {
    for (let b = 0; b <= 6; b++) for (const dz of [-0.5, 0.5]) ups.push([X0 + b * BAY, 0, z + dz, 0.09, 4.3, 0.09])
    for (let b = 0; b < 6; b++) {
      const x = X0 + (b + 0.5) * BAY
      for (const y of LEVELS.slice(1)) for (const dz of [-0.5, 0.5]) beams.push([x, y - 0.11, z + dz, BAY, 0.11, 0.07])
      LEVELS.forEach((y, l) => {
        if (r === 0 && b === 3 && l === 0) return   // AMR-07's tote shelf goes here
        for (const dx of [-0.66, 0.66]) {
          const i = r * 100 + b * 10 + l * 2 + (dx > 0), v = rnd(i)
          if (v < 0.12) continue
          cartons.push([x + dx, y, z, 1.05 + 0.1 * rnd(i + 7), 0.45 + 0.4 * v, 0.85 + 0.1 * rnd(i + 3)])
        }
      })
    }
  })
  const cartonMesh = instances(unit, M.card, cartons)
  cartons.forEach((_, i) => cartonMesh.setColorAt(i, new THREE.Color().setHSL(0.08 + 0.02 * rnd(i), 0.38, 0.5 + 0.12 * rnd(i + 1))))
  scene.add(instances(unit, M.upright, ups), instances(unit, M.beam, beams), cartonMesh)

  // painted aisle edges, the pick station, charging bays
  const lines = []
  for (const z of [-4, 0, 4]) for (const dz of [-1.32, 1.32]) lines.push([-8.9, 0.005, z + dz, 17.4, 0.01, 0.08])
  scene.add(instances(unit, M.tape, lines))
  const bench = new THREE.Mesh(unit, M.bench); bench.scale.set(1.9, 0.92, 0.8); bench.position.set(1.6, 0, -5.3)
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.04), M.dark); monitor.position.set(2.2, 1.25, -5.6)
  const shelf = new THREE.Mesh(unit, M.beam); shelf.scale.set(1.5, 0.06, 0.65); shelf.position.set(-8.15, 0.46, -5.25)
  for (const o of [bench, monitor, shelf]) { o.castShadow = o.receiveShadow = true; scene.add(o) }

  const DOCKS = [7, 9, 11, 13], chargers = DOCKS.map(x => {
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.7, 1.1, 0.26, 2, 0.05), M.shell); box.position.set(x, 1, -9.36)
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.02), M.glow.clone()); led.position.set(x, 1.38, -9.22)
    const bar = new THREE.Mesh(unit, M.glow); bar.scale.set(0.08, 0.5, 0.02); bar.position.set(x + 0.22, 0.7, -9.22)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.3), M.dark); pad.position.set(x, 0.015, -8.95)
    box.castShadow = true
    scene.add(box, led, bar, pad, ...[[-0.8, 0], [0.8, 0], [0, -1]].map(([dx, dz]) => {   // painted bay outline
      const s = new THREE.Mesh(unit, M.bay); s.scale.set(dz ? 1.68 : 0.08, 0.01, dz ? 0.08 : 2.2); s.position.set(x + dx, 0.004, dz ? -7.1 : -8.2); return s
    }))
    return { led, bar }
  })

  // the robots: one shared shape, a light strip at the front
  const G = {
    body: new RoundedBoxGeometry(0.95, 0.34, 1.25, 3, 0.08), skirt: new THREE.BoxGeometry(0.97, 0.08, 1.27),
    strip: new THREE.BoxGeometry(0.6, 0.04, 0.02), lidar: new THREE.CylinderGeometry(0.09, 0.1, 0.1, 20),
    plate: new THREE.BoxGeometry(0.8, 0.03, 0.8), tote: new RoundedBoxGeometry(0.6, 0.32, 0.42, 2, 0.03),
  }
  const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o }
  const amr = (load) => {
    const g = new THREE.Group()
    g.add(part(G.body, M.shell, 0, 0.27, 0), part(G.skirt, M.dark, 0, 0.13, 0), part(G.strip, M.glow, 0, 0.3, 0.63),
      part(G.lidar, M.dark, 0, 0.49, 0.42), part(G.plate, M.dark, 0, 0.455, -0.08))
    if (load) g.add(part(G.tote, M.tote, 0, 0.63, -0.08))
    scene.add(g); return g
  }
  const hero = amr(false), tote = part(G.tote, M.tote, 0, 0, 0); scene.add(tote)
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.97, 48), keep(new THREE.MeshBasicMaterial({ color: C.A, transparent: true }), 0.9))
  marker.rotation.x = -Math.PI / 2; scene.add(marker)
  for (const x of [11, 13]) { const r = amr(x === 11); r.position.set(x, 0, -8.2); r.rotation.y = Math.PI }   // already charging
  const loops = [[[-18.6, 0.003, 0], [0.4, 0.003, 0], [0.4, 0.003, 4], [-18.6, 0.003, 4]], [[3.5, 0.003, -2], [14.5, 0.003, -2], [14.5, 0.003, 6], [3.5, 0.003, 6]]].map(p => path(p, true))
  const fleet = [0, 1, 2, 3, 4].map(n => Object.assign(amr(n % 2 === 0), { userData: { loop: loops[n < 3 ? 0 : 1], t: n * 0.31, speed: n < 3 ? 0.012 : 0.02 } }))

  // the live view: a wall display drawn from the scene's own state
  const W = 1280, H = 720, cv = paper(W, H), ctx = cv?.getContext('2d')
  const tex = cv ? new THREE.CanvasTexture(cv) : null
  if (tex) tex.colorSpace = THREE.SRGBColorSpace
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, toneMapped: false })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), screenMat); screen.position.set(2.5, 3.6, -9.48)
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 0.1), M.dark); bezel.position.set(2.5, 3.6, -9.54)
  scene.add(screen, bezel)
  const mapX = x => 600 + ((x + 19) / 48) * 640, mapZ = z => 130 + ((z + 10) / 18) * 540
  function draw(now, status, L) {
    ctx.fillStyle = '#0e1715'; ctx.fillRect(0, 0, W, H)
    ctx.font = '600 28px "Segoe UI", sans-serif'; ctx.fillStyle = '#7fd1c5'; ctx.fillText('SITE OVERVIEW  ·  LIVE', 48, 70)
    const kpis = [['Orders this hour', String(1240 + Math.floor(now / 4000) % 40)], ['Robots available', '7 of 8'], ['Site load', `${212 + Math.round(6 * Math.sin(now / 1300))} / 250 kW`], ['AMR-07', status]]
    kpis.forEach(([label, value], i) => {
      ctx.fillStyle = '#16241f'; ctx.fillRect(48, 110 + i * 140, 500, 120)
      ctx.font = '24px "Segoe UI", sans-serif'; ctx.fillStyle = '#8fa39b'; ctx.fillText(label, 72, 150 + i * 140)
      ctx.font = '600 44px "Segoe UI", sans-serif'; ctx.fillStyle = i === 3 ? '#7fd1c5' : '#f2f3ef'; ctx.fillText(value, 72, 205 + i * 140)
    })
    ctx.fillStyle = '#16241f'; ctx.fillRect(590, 110, 650, 580)
    ctx.fillStyle = '#2d3d38'
    for (const z of ROWS) ctx.fillRect(mapX(X0), mapZ(z - 0.5), mapX(-1.4) - mapX(X0), mapZ(z + 0.5) - mapZ(z - 0.5))
    if (L.plan > 0.01) {
      ctx.setLineDash([10, 8]); ctx.strokeStyle = `rgba(127,209,197,${L.plan})`; ctx.lineWidth = 3
      ctx.strokeRect(mapX(16.5), mapZ(-9), mapX(27) - mapX(16.5), mapZ(7) - mapZ(-9)); ctx.setLineDash([])
    }
    ctx.fillStyle = '#f2f3ef'
    for (const r of fleet) { ctx.beginPath(); ctx.arc(mapX(r.position.x), mapZ(r.position.z), 8, 0, 7); ctx.fill() }
    for (const x of [11, 13]) { ctx.beginPath(); ctx.arc(mapX(x), mapZ(-8.2), 8, 0, 7); ctx.fill() }
    ctx.fillStyle = '#7fd1c5'; ctx.strokeStyle = '#7fd1c5'; ctx.lineWidth = 3
    const hx = mapX(hero.position.x), hz = mapZ(hero.position.z)
    ctx.beginPath(); ctx.arc(hx, hz, 10, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(hx, hz, 20 + 4 * Math.sin(now / 300), 0, 7); ctx.stroke()
    tex.needsUpdate = true
  }

  // phase two: the extension, marked out and ghosted in before it is built
  const plan = new THREE.Group(); scene.add(plan)
  const tapeMat = keep(new THREE.MeshBasicMaterial({ color: C.A, transparent: true }), 1), dashes = []
  const edge = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < len - 0.5; d += 1.3) { const t = (d + 0.4) / len; dashes.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), a[0] === b[0]]) } }
  const Z = [[16.5, -9], [27, -9], [27, 7], [16.5, 7]]; Z.forEach((p, i) => edge(p, Z[(i + 1) % 4]))
  for (const [x, z, vertical] of dashes) { const d = new THREE.Mesh(unit, tapeMat); d.scale.set(vertical ? 0.12 : 0.8, 0.01, vertical ? 0.8 : 0.12); d.position.set(x, 0.006, z); plan.add(d) }
  const ghostMat = keep(new THREE.MeshStandardMaterial({ color: C.A, transparent: true, depthWrite: false }), 0.16), ghostEdge = mat(C.A, 0.8)
  for (const z of [-5, -1, 3]) {
    const g = new THREE.Mesh(unit, ghostMat); g.scale.set(8.6, 4.3, 1.1); g.position.set(21.75, 0, z)
    plan.add(g, place(edges(new THREE.BoxGeometry(8.6, 4.3, 1.1), ghostEdge), [21.75, 2.15, z]))
  }
  plan.add(dimension([16.5, 0.05, 8.2], [27, 0.05, 8.2], [0, 0, 0.4], mat(C.A)), dimension([28.2, 0.05, -9], [28.2, 0.05, 7], [0.4, 0, 0], mat(C.A)))
  const tag = paper(1024, 128)
  if (tag) {
    const g = tag.getContext('2d'); g.font = '600 52px "Segoe UI", sans-serif'; g.fillStyle = '#' + C.A.getHexString(); g.textAlign = 'center'; g.fillText('PHASE 2 · PLANNED', 512, 84)
    const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tag), transparent: true }), 1))
    sp.scale.set(12, 1.5, 1); sp.position.set(21.75, 6.2, -1); plan.add(sp)
  }

  let drawn = -1e9
  const shelfSpot = new THREE.Vector3(-8.15, 0.68, -5.25), benchSpot = new THREE.Vector3(1.6, 1.08, -5.25), top = new THREE.Vector3()
  return (L, now, dt, k) => {
    const r = routeAt(k)
    hero.position.set(r.x, 0, r.z); hero.rotation.y = r.heading
    top.set(r.x, 0.63, r.z)
    if (k < 0.3) tote.position.copy(shelfSpot)
    else if (k < 0.6) { const t = ease((k - 0.3) / 0.3); tote.position.lerpVectors(shelfSpot, top, t); tote.position.y += 0.3 * Math.sin(Math.PI * t) }
    else if (k < 0.95) tote.position.copy(top)
    else if (k < 1.05) { const t = ease((k - 0.95) / 0.1); tote.position.lerpVectors(top, benchSpot, t); tote.position.y += 0.3 * Math.sin(Math.PI * t) }
    else tote.position.copy(benchSpot)
    tote.rotation.y = k < 0.3 || k > 1.05 ? 0 : hero.rotation.y
    marker.position.set(r.x, 0.008, r.z); marker.material.opacity = 0.9 * L.task * (0.75 + 0.25 * Math.sin(now / 400))
    marker.visible = L.task > 0.005

    for (const b of fleet) { b.userData.t += b.userData.speed * dt; ride(b, b.userData.loop, b.userData.t) }
    const charge = k < 1.45 ? 0.18 : Math.min(0.8, 0.18 + (k - 1.45) * 0.31)
    chargers.forEach(({ led, bar }, i) => {
      const level = [0, charge, 0.55, 0.85][i], live = i > 0
      bar.scale.y = 0.02 + 0.5 * level * (live ? 1 : 0)
      led.material.color.copy(C.A).multiplyScalar(live ? 0.5 + 0.5 * L.power * (i === 1 ? 0.6 + 0.4 * Math.sin(now / 350) : 1) : 0.15)
    })

    screenMat.color.setScalar(L.data)
    if (ctx && L.data > 0.01 && now - drawn > 200) {
      drawn = now
      draw(now, k < 0.6 ? 'Fetching tote' : k < 1.05 ? 'To pick station' : k < 1.45 ? 'Going to charge' : `Charging ${Math.round(charge * 100)}%`, L)
    }
    fadeGroup(plan, L.plan)
  }
}

// Robotics & Logistics: one AMR, then the fleet, the work, and the floor's throughput
function robotics(scene, C) {
  const a = mat(C.A)
  const chassis = box(2.4, 0.6, 3, a, [0, 0.55, 0]), battery = box(1.6, 0.3, 1.4, a, [0, 0.55, 0])
  const lift = box(2.1, 0.12, 2.6, a, [0, 0.95, 0]), lidar = cyl(0.35, 0.3, a, [0, 1.25, 0])
  const wheels = [[-1.25, -1], [1.25, -1], [-1.25, 1], [1.25, 1]].map(([x, z]) => {
    const w = cyl(0.28, 0.2, a, [x, 0.3, z]); w.rotation.z = Math.PI / 2; return w
  })
  scene.add(chassis, battery, lift, lidar, ...wheels)

  // three vendors, three shapes: a tugger, a goods-to-person lift, a picking arm
  const fleet = new THREE.Group(); scene.add(fleet)
  const fleetMat = mat(C.MID, 0.9)
  const lapPts = [[-11, 0.05, -7], [11, 0.05, -7], [11, 0.05, 7], [-11, 0.05, 7]], lap = path(lapPts, true)
  fleet.add(polyline([...lapPts, lapPts[0]], mat(C.MID, 0.35)))
  const kinds = [
    () => [box(1.2, 0.35, 1.6, fleetMat, [0, 0.25, 0])],
    () => [box(1.2, 0.35, 1.6, fleetMat, [0, 0.25, 0]), box(1, 1.6, 1, fleetMat, [0, 1.25, 0])],
    () => [box(1.2, 0.35, 1.6, fleetMat, [0, 0.25, 0]), polyline([[0, 0.45, 0], [0, 1.4, 0.2], [0.5, 1.8, 0.7]], fleetMat)],
  ]
  const bots = Array.from({ length: 6 }, (_, n) => {
    const g = new THREE.Group(); g.add(...kinds[n % 3]()); g.userData.t = n / 6; fleet.add(g); return g
  })

  // racks along the back, a pick station at the front, totes travelling between
  const flow = new THREE.Group(); scene.add(flow)
  const rackMat = mat(C.MID, 0.55), laneMat = mat(C.A, 0.5), toteMat = mat(C.A)
  for (let x = -8; x <= 8; x += 4) flow.add(box(2.4, 2.2, 1, rackMat, [x, 1.1, -11]))
  flow.add(box(3, 1.2, 1.4, rackMat, [0, 0.6, 11.6]), polyline([[-6, 0.9, 10.6], [6, 0.9, 10.6]], laneMat))
  const lanes = [-8, -4, 0, 4, 8].map(x => {
    const pts = [[x, 0.05, -10.3], [x, 0.05, 9], [x * 0.3, 0.05, 10.4]]
    flow.add(polyline(pts, laneMat)); return path(pts)
  })
  const totes = lanes.flatMap((c, i) => [0, 0.5].map(o => {
    const t = box(0.5, 0.35, 0.5, toteMat, [0, 0, 0]); t.userData = { c, o: o + i * 0.13 }; flow.add(t); return t
  }))

  // the floor as a heatmap of where the work actually happens
  const heat = new THREE.Group(); scene.add(heat)
  const tiles = []
  for (let x = -10; x <= 10; x += 2) for (let z = -6; z <= 6; z += 2) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), solid(C.A, 0))
    t.rotation.x = -Math.PI / 2; heat.add(place(t, [x, 0.02, z])); tiles.push(t)
  }

  return (L, now, dt) => {
    const e = L.explode
    lift.position.y = 0.95 + 1.4 * e; lidar.position.y = 1.25 + 2.6 * e; battery.position.x = 2.8 * e
    for (const w of wheels) w.position.x = Math.sign(w.position.x) * 1.25 * (1 + 0.6 * e)
    fadeGroup(fleet, L.fleet)
    for (const b of bots) { b.userData.t += dt * 0.025; ride(b, lap, b.userData.t) }
    fadeGroup(flow, L.flow)
    for (const t of totes) { t.position.copy(at(t.userData.c, now / 7000 + t.userData.o)); t.position.y = 0.25 }
    heat.visible = L.heat > 0.005
    for (const t of tiles) t.material.opacity = L.heat * 0.4 * (0.5 + 0.5 * Math.sin(now / 1500 + t.position.x * 0.5 + t.position.z * 0.8))
  }
}

// Mobility & Energy: one charge, the shared supply, the battery, the depot running
function energy(scene, C) {
  const mid = mat(C.MID, 0.7)
  const car = (m, p) => {
    const g = new THREE.Group(); g.add(box(2, 0.7, 4.2, m, [0, 0.55, 0]), box(1.7, 0.6, 2.2, m, [0, 1.2, 0.2]))
    return place(g, p)
  }
  scene.add(box(1, 2.6, 0.7, mid, [0, 1.3, -2.6]), car(mid, [0, 0, 1.2]))

  const charge = new THREE.Group(); scene.add(charge)
  const chargeMat = mat(C.A, 0.9)
  const cablePts = [[0.3, 1.7, -2.25], [0.6, 0.9, -1.6], [1, 0.95, -0.6], [1, 0.9, 0.2]]
  charge.add(polyline(cablePts, chargeMat), box(0.3, 1.8, 0.3, chargeMat, [1.6, 0.9, 2.6]))
  const cable = [path(cablePts)], pulses = dots(4, C.A, 6), soc = gauge(solid(C.A), [1.6, 0.04, 2.6], 0.22, 1.72)
  charge.add(pulses, soc)

  // five chargers on one feeder; their draw is scaled to stay under the site limit
  const load = new THREE.Group(); scene.add(load)
  const loadMat = mat(C.MID, 0.7), feedMat = mat(C.A, 0.7), barMat = solid(C.A, 0.8)
  const BAYX = [-8, -4, 0, 4, 8], LIMIT = 2.6
  const feedPts = [[-11.5, 2, -9.9], [8, 2, -9.9]]
  load.add(box(2, 2.4, 2, loadMat, [-12.5, 1.2, -9]), polyline(feedPts, feedMat))
  const bars = BAYX.map(x => {
    load.add(box(0.8, 2, 0.6, loadMat, [x, 1, -9]), polyline([[x, 2, -9.9], [x, 2, -9.3]], feedMat))
    const b = gauge(barMat, [x, 2.1, -9], 0.5, 1); load.add(b); return b
  })
  const total = gauge(barMat, [-12.5, 2.5, -9], 0.9, 1)   // site total, beside the transformer
  load.add(total, polyline([[-13.4, 2.5 + LIMIT, -9], [-11.6, 2.5 + LIMIT, -9]], feedMat))   // the supply limit
  const feed = [path(feedPts)], feedDots = dots(6, C.A, 5); load.add(feedDots)

  // the battery pack lifted out of the vehicle, every cell reporting
  const cells = new THREE.Group(); cells.position.set(0, 4.2, 1.2); scene.add(cells)
  const cellMat = mat(C.MID, 0.8), cellFill = solid(C.A, 0.7), fills = []
  cells.add(box(3.4, 1.1, 4.6, mat(C.A, 0.9), [0, 0.35, 0]), polyline([[0, -0.2, 0], [0, -2.6, 0]], mat(C.A, 0.5)))
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
    const x = i - 1, z = -1.75 + j * 0.7
    const f = gauge(cellFill, [x, 0.02, z], 0.36, 0.76); f.userData.k = i * 6 + j
    cells.add(box(0.5, 0.8, 0.5, cellMat, [x, 0.4, z]), f); fills.push(f)
  }

  // vans leaving and returning on the depot loop
  const depart = new THREE.Group(); scene.add(depart)
  const roadPts = [[-15, 0.03, -13], [15, 0.03, -13], [15, 0.03, 7], [-15, 0.03, 7]], road = path(roadPts, true)
  depart.add(polyline([...roadPts, roadPts[0]], mat(C.MID, 0.5)))
  const vans = [0, 0.33, 0.66].map(o => {
    const v = car(mat(C.A, 0.9), [0, 0, 0]); v.scale.setScalar(0.9); v.userData.o = o; depart.add(v); return v
  })

  return (L, now) => {
    fadeGroup(charge, L.charge); stream(pulses, cable, now / 1500)
    soc.scale.y = 0.15 + 0.85 * ((now / 9000) % 1)
    fadeGroup(load, L.load)
    const d = BAYX.map((_, i) => 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 1300 + i * 1.7)))
    const sum = d.reduce((s, v) => s + v, 0), f = Math.min(1, LIMIT / sum)   // balanced: never over the limit
    bars.forEach((b, i) => { b.scale.y = d[i] * f * 1.6 })
    total.scale.y = sum * f
    stream(feedDots, feed, now / 3500)
    fadeGroup(cells, L.cells)
    for (const fl of fills) fl.scale.y = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(now / 2500 + fl.userData.k * 0.9))
    fadeGroup(depart, L.depart)
    for (const v of vans) ride(v, road, now / 30000 + v.userData.o)
  }
}

// Software & Digital: existing systems into one hub, backend tiers, apps, hardening
function software(scene, C) {
  const mid = mat(C.MID, 0.7)
  // what already runs, five systems in an arc: ERP server, WMS racking, a robot, a charger, a database
  const kinds = [
    p => [box(1.6, 3, 1.2, mid, [p.x, 1.5, p.z]), slab(1.6, 1.2, mid, [p.x, 1, p.z]), slab(1.6, 1.2, mid, [p.x, 2, p.z])],
    p => [box(2.6, 2, 1, mid, [p.x, 1, p.z]), slab(2.6, 1, mid, [p.x, 1, p.z])],
    p => [box(1.4, 0.5, 1.8, mid, [p.x, 0.35, p.z])],
    p => [box(0.7, 2, 0.5, mid, [p.x, 1, p.z])],
    p => [cyl(0.9, 1.8, mid, [p.x, 0.9, p.z])],
  ]
  const systems = kinds.map((make, i) => {
    const ang = Math.PI + ((i + 0.5) / kinds.length) * Math.PI, p = { x: 9 * Math.cos(ang), z: 9 * Math.sin(ang) }
    scene.add(...make(p)); return p
  })

  const links = new THREE.Group(); scene.add(links)
  const pipeMat = mat(C.A, 0.6)
  links.add(cyl(1.6, 0.8, mat(C.A), [0, 0.4, 0]))
  const pipes = systems.map(s => {
    const pts = [[s.x, 0.15, s.z], [s.x * 0.5, 0.15, s.z * 0.5], [s.x * 0.18, 0.4, s.z * 0.18]]
    links.add(polyline(pts, pipeMat)); return path(pts)
  })
  const packets = dots(pipes.length * 2, C.A, 5); links.add(packets)

  const cloud = new THREE.Group(); scene.add(cloud)
  const cloudMat = mat(C.A, 0.85), spinePts = [[0, 0.8, 0], [0, 6.3, 0]]
  for (const [r, y] of [[2.2, 3.2], [1.8, 4.6], [1.4, 6]]) cloud.add(cyl(r, 0.5, cloudMat, [0, y, 0]))
  cloud.add(polyline(spinePts, cloudMat))
  const spine = [path(spinePts)], rising = dots(3, C.A, 6); cloud.add(rising)

  // a laptop, a phone and a tablet, each a screen with a few lines of interface
  const apps = new THREE.Group(); scene.add(apps)
  const appMat = mat(C.A)
  const screen = (w, h, p, ry) => {
    const g = new THREE.Group(); g.add(edges(new THREE.PlaneGeometry(w, h), appMat))
    for (let i = 0; i < 3; i++) g.add(polyline([[-w * 0.38, h * (0.25 - i * 0.2), 0], [-w * 0.38 + w * (0.4 + i * 0.15), h * (0.25 - i * 0.2), 0]], appMat))
    g.rotation.y = ry; apps.add(place(g, p)); return g
  }
  const laptop = screen(3.6, 2.2, [-5.5, 8.5, 2], 0.45)
  const keys = edges(new THREE.PlaneGeometry(3.6, 2.2), appMat); keys.rotation.x = -Math.PI / 2; laptop.add(place(keys, [0, -1.1, 1.1]))
  const devices = [laptop, screen(1.1, 2.1, [5.5, 8.3, 2], -0.45), screen(2.8, 1.9, [0, 10.6, -1.5], 0)]
  const feedMat = mat(C.A, 0.45)
  const feeds = devices.map(({ position: d }) => {
    const pts = [[0, 6.3, 0], [d.x * 0.5, 7.4, d.z * 0.5], [d.x, d.y - 1.2, d.z]]
    apps.add(polyline(pts, feedMat)); return path(pts)
  })
  const appDots = dots(3, C.A, 5); apps.add(appDots)

  const harden = new THREE.Group(); scene.add(harden)
  const ringMat = mat(C.A, 0.8)
  harden.add(box(24, 13, 24, dashed(C.MID, 0.8), [0, 6.5, 0]), slab(22, 22, dashed(C.MID, 0.5), [0, 2.6, 0]), slab(22, 22, dashed(C.MID, 0.5), [0, 7.9, 0]))
  const rings = [2.2, 7.4].map(y => { const r = ring(3.4, ringMat, [0, y, 0]); r.rotation.x = 0.25; harden.add(r); return r })

  return (L, now) => {
    fadeGroup(links, L.links); stream(packets, pipes, now / 2500)
    fadeGroup(cloud, L.cloud); stream(rising, spine, now / 2000)
    fadeGroup(apps, L.apps); stream(appDots, feeds, now / 2200)
    fadeGroup(harden, L.harden); rings.forEach((r, i) => { r.rotation.y = (now / 3000) * (i ? -1 : 1) })
  }
}

// Engineering & Consultancy: survey the site, map the architecture, cost the options, decide
function consultancy(scene, C) {
  const mid = mat(C.INK, 0.7), zoneMat = mat(C.MID, 0.45)
  const plan = [[-10, 0.03, -6], [10, 0.03, -6], [10, 0.03, 2], [2, 0.03, 2], [2, 0.03, 6], [-10, 0.03, 6]]
  scene.add(polyline([...plan, plan[0]], mid))
  for (const [x, z, w, d] of [[-6, -2, 6, 6], [4, -2, 8, 6], [-4, 4, 10, 3]]) scene.add(slab(w, d, zoneMat, [x, 0.02, z]))

  const survey = new THREE.Group(); scene.add(survey)
  const sMat = mat(C.A)
  const scan = polyline([[0, 0.05, -6.5], [0, 0.05, 6.5]], mat(C.A, 0.9))
  const marks = dots(plan.length, C.A, 7)
  plan.forEach((p, i) => marks.geometry.attributes.position.setXYZ(i, ...p))
  survey.add(scan, marks, dimension([-10, 0.03, 8], [10, 0.03, 8], [0, 0, 0.5], sMat), dimension([12, 0.03, -6], [12, 0.03, 6], [0.5, 0, 0], sMat),
    dimension([2, 0.03, 7.2], [-10, 0.03, 7.2], [0, 0, 0.3], mat(C.A, 0.5)))

  // current state (tangled point-to-point) beside the target (one hub)
  const arch = new THREE.Group(); arch.position.y = 7; scene.add(arch)
  const oldMat = mat(C.MID, 0.9), oldLink = mat(C.MID, 0.45), newMat = mat(C.A)
  const tangled = [[-9, 0, -1], [-7, 1.2, 1], [-5.5, -0.6, -1.5], [-4, 0.8, 0.8], [-6.5, 1.8, -1], [-3.2, -0.3, -0.5]]
  tangled.forEach((p, i) => {
    arch.add(box(0.7, 0.7, 0.7, oldMat, p))
    tangled.forEach((q, j) => { if (j > i && (i + j) % 2) arch.add(polyline([p, q], oldLink)) })
  })
  const hub = [5.5, 0.5, 0]; arch.add(box(0.9, 0.9, 0.9, newMat, hub))
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, p = [5.5 + Math.cos(a) * 2.6, 0.5 + Math.sin(a) * 1.6, Math.sin(a) * 0.5]
    arch.add(box(0.7, 0.7, 0.7, newMat, p), polyline([hub, p], newMat))
  }
  arch.add(polyline([[-2, 0.5, 0], [1.8, 0.5, 0]], newMat), polyline([[1.3, 0.9, 0], [1.8, 0.5, 0], [1.3, 0.1, 0]], newMat))

  // three options as stacked blocks: cost, risk, payback
  const options = new THREE.Group(); scene.add(options)
  const SCORES = [[1.6, 1.2, 0.8], [1, 0.7, 1.9], [2.1, 1.5, 0.6]], CHOSEN = 1
  const optMats = SCORES.map(() => mat(C.MID, 0.9))
  const columns = SCORES.map((s, i) => {
    const g = new THREE.Group(); let y = 0
    for (const h of s) { g.add(box(1.6, h, 1.6, optMats[i], [0, y + h / 2, 0])); y += h }
    g.userData.top = y; options.add(place(g, [-4 + i * 4, 0, 10])); return g
  })

  // the decision pack, and a tick over the option it recommends
  const decision = new THREE.Group(); scene.add(decision)
  const docMat = mat(C.A), top = columns[CHOSEN].userData.top
  for (let i = 0; i < 3; i++) decision.add(box(2.4, 0.06, 3.2, docMat, [9 + i * 0.15, 0.1 + i * 0.14, 10 - i * 0.15]))
  for (let i = 0; i < 4; i++) decision.add(polyline([[8.4, 0.42, 8.4 + i * 0.5], [9.9 - (i % 2) * 0.6, 0.42, 8.4 + i * 0.5]], docMat))
  decision.add(polyline([[-0.6, top + 1.1, 10], [-0.1, top + 0.6, 10], [0.9, top + 1.7, 10]], docMat))

  return (L, now) => {
    fadeGroup(survey, L.survey); scan.position.x = 9.5 * Math.sin(now / 1800)
    fadeGroup(arch, L.arch)
    fadeGroup(options, L.options)
    for (const c of columns) c.scale.y = Math.max(L.options, 0.001)
    optMats.forEach((m, i) => {
      if (i === CHOSEN) m.color.lerpColors(C.MID, C.A, L.decision)
      else m.opacity *= 1 - 0.75 * L.decision
    })
    fadeGroup(decision, L.decision)
  }
}

export const WORLDS = {
  home, 'robotics-logistics': robotics, 'mobility-energy': energy,
  'software-digital': software, 'engineering-consultancy': consultancy,
}

/* ---------- engine: renderer, camera, framing, loop ---------- */

export function mountFacility(host, script = 'home') {
  // colours come from the site's CSS tokens, so the scene follows the theme
  const token = name => new THREE.Color(getComputedStyle(host).getPropertyValue(name).trim())
  const C = { A: token('--accent'), DIM: token('--line'), MID: token('--ink-3'), BG: token('--bg'), INK: token('--ink') }
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))   // full-screen at 2x was the main frame cost; lines stay crisp at 1.5
  renderer.setClearColor(C.BG)
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(C.BG, 34, 90)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200)
  const grid = new THREE.GridHelper(80, 40, C.DIM, C.DIM)
  grid.material.transparent = true; grid.material.opacity = 0.6
  scene.add(grid)
  const update = WORLDS[script](scene, C, { renderer, grid })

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
  const pos = new THREE.Vector3(), look = new THREE.Vector3()
  function frame(now) {
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05); last = now   // rAF stamps can predate `last`
    k += (target - k) * (1 - Math.exp(-dt * 12))   // a touch of inertia, short enough not to trail the scrollbar
    const st = storyAt(script, k)
    pos.set(...st.pos); look.set(...st.look)
    if (!wide) pos.sub(look).multiplyScalar(1.8).add(look)   // narrow screens need more distance
    const dist = pos.distanceTo(look); scene.fog.near = dist * 0.8; scene.fog.far = dist * 2.4   // fog follows the shot
    camera.position.copy(pos); camera.lookAt(look)
    update(st.layers, now, dt, k)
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
      scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose() })
      scene.environment?.dispose()
      renderer.dispose(); canvas.remove()
    },
  }
}
