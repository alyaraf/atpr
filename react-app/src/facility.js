import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* Scroll stories: a solid, lit 3D world per page, driven by a camera script.
   Everything is built from primitives, so there are no model files to load.
   Each world follows one subject (a robot, a van, a request, a decision)
   through its four chapters, moved by scroll rather than by a clock.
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
  'robotics-logistics': [   // one pallet, from the dock door into its slot
    { shot: [[-3, 2.6, 12.5], [4, 0.7, 6]], on: 'fleet' },                               // three vendors on one floor
    { shot: [[15, 3.2, -1.2], [5, 0.9, -1.6]], on: 'task' },                        // the free robot takes the job
    { shot: [[10.5, 2.6, 0.2], [5.45, 2, -2.6]], on: 'task stock' },                 // racked, and the slot reports it
    { shot: [[6, 22, 26], [6, 0, 2]], on: 'task stock heat' },                   // a week of moves, from above
  ],
  'mobility-energy': [   // Van 12's night, from plugging in to leaving first
    { shot: [[-6.5, 2.6, -3.4], [1.2, 1, -0.4]], on: 'charge' },                       // it plugs in at 21%
    { shot: [[2, 13, 8], [-1.5, 0, -5]], on: 'charge load' },                      // six vans, one supply
    { shot: [[1.6, 4.4, -3.4], [-0.4, 0.4, 0]], on: 'charge cells' },                  // the pack, cell by cell
    { shot: [[10, 16, 20], [11, 0, -3]], on: 'load depart' },                         // the morning departures
  ],
  'software-digital': [   // one product, through the studio
    { shot: [[-4.6, 1.4, -1.55], [-5, 1.1, -3.45]], on: 'code' },                   // written on a dev desk
    { shot: [[-4.4, 2.2, -1.3], [-5, 2.65, -6.1]], on: 'code model' },                   // a model trains on site data
    { shot: [[-1.24, 1.15, -2.45], [-1.19, 0.86, -3.35]], on: 'code model mobile' }, // the same app on phone and tablet
    { shot: [[0.6, 2.3, -0.6], [2.4, 1.6, -6.1]], on: 'code model mobile' },        // the whiteboard: what it joins
  ],
  'engineering-consultancy': [   // a site measured, planned, trialled, decided
    { shot: [[2.5, 2.6, 5], [-4, 1.2, -1.5]], on: 'survey' },                       // the scan
    { shot: [[0, 15, 13], [-3, 0, -1.5]], on: 'arch' },                             // routes and zones taped out
    { shot: [[4, 4, 13], [13.5, 1, 0]], on: 'arch trial' },                         // three candidates on trial
    { shot: [[10, 8, 13], [3, 0.5, -0.5]], on: 'arch trial decide' },               // one recommended
  ],
}
const clamp01 = v => Math.min(1, Math.max(0, v))
const ease = t => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a * (1 - t) + b * t   // exact at both ends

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

// AgX as three r160's OutputPass applies it (tonemapping_pars_fragment), so a
// colour can be run through it backwards. GLSL mat3s are listed by column.
const mul = (m, v) => [0, 1, 2].map(i => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2])
const TO_2020 = [[0.6274, 0.0691, 0.0164], [0.3293, 0.9195, 0.0880], [0.0433, 0.0113, 0.8956]]
const FROM_2020 = [[1.6605, -0.1246, -0.0182], [-0.5876, 1.1329, -0.1006], [-0.0728, -0.0083, 1.1187]]
const INSET = [[0.856627153315983, 0.137318972929847, 0.11189821299995], [0.0951212405381588, 0.761241990602591, 0.0767994186031903], [0.0482516061458583, 0.101439036467562, 0.811302368396859]]
const OUTSET = [[1.1271005818144368, -0.1413297634984383, -0.14132976349843826], [-0.11060664309660323, 1.157823702216272, -0.11060664309660294], [-0.016493938717834573, -0.016493938717834257, 1.2519364065950405]]
export function agx(rgb, exposure) {   // linear sRGB in and out
  const c = mul(INSET, mul(TO_2020, rgb).map(v => v * exposure)).map(v => {
    const x = clamp01((Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.499999), x2 = x * x, x4 = x2 * x2
    return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232
  })
  return mul(FROM_2020, mul(OUTSET, c).map(v => Math.max(v, 0) ** 2.2))
}
// the HDR colour AgX turns into rgb: fog and clear are tone mapped with the
// scene, so this is what they must be to land on the page background
export function unAgx(rgb, exposure) {
  let x = [...rgb]
  for (let i = 0; i < 200; i++) { const y = agx(x, exposure); x = x.map((v, j) => v * rgb[j] / Math.max(y[j], 1e-9)) }
  return x
}

// A scripted move: route is [[k, x, z], ...]. Each leg eases to a stop, a stop
// keeps the heading it arrived with, and a new leg turns over its first 30%.
const turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
export function along(route, k) {
  let j = 0
  while (j < route.length - 2 && k >= route[j + 1][0]) j++
  const [k0, x0, z0] = route[j], [k1, x1, z1] = route[j + 1], raw = clamp01((k - k0) / (k1 - k0)), t = ease(raw)
  const moving = s => route[s + 1][1] !== route[s][1] || route[s + 1][2] !== route[s][2]
  const dir = s => Math.atan2(route[s + 1][1] - route[s][1], route[s + 1][2] - route[s][2])
  let s = j; while (s > 0 && !moving(s)) s--
  if (!moving(s)) { s = j; while (s < route.length - 2 && !moving(s)) s++ }   // starts parked: face where it will go
  let p = s - 1; while (p > 0 && !moving(p)) p--
  const h1 = dir(s), h0 = p >= 0 && moving(p) ? dir(p) : h1
  return { x: lerp(x0, x1, t), z: lerp(z0, z1, t), heading: s === j ? turnTo(h0, h1, clamp01(raw / 0.3)) : h1 }
}

/* ---------- small helpers ---------- */

// materials remember their full opacity, so a layer can fade as a group
const keep = (m, max) => { m.userData.max = max; m.transparent = true; return m }
const mat = (color, max = 1) => keep(new THREE.LineBasicMaterial({ color, opacity: max }), max)
function fadeGroup(g, v) {
  g.visible = v > 0.005
  g.traverse(o => { if (o.material?.userData.max !== undefined) o.material.opacity = o.material.userData.max * v })
}
const v3 = p => new THREE.Vector3(...p)
const polyline = (pts, m) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(v3)), m)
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
  return new THREE.Points(g, keep(new THREE.PointsMaterial({ color, size, sizeAttenuation: false, opacity: 0 }), 1))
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
const rnd = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x) }
// canvases exist only in the browser; the tests build worlds without them
const paper = (w, h) => (typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }))
const face = (size, weight = 400) => `${weight} ${Math.round(size)}px "Segoe UI", sans-serif`
const INK = { bg: '#0e1715', tile: '#16241f', dim: '#8fa39b', text: '#f2f3ef', hi: '#7fd1c5', warn: '#e2b23a' }
const EXPOSURE = 1.6, SCREEN = 1.7   // AgX rolls white off to grey; screens are pushed past 1 so they still read as lit
// wear for walls and floors: soft stains plus fine grain, wrapped so it tiles
// without seams; it multiplies the colour and the roughness alike
let wearImage = null
function wear(repeat) {
  if (!wearImage) {
    const S = 512, c = paper(S, S); if (!c) return null
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 700; i++) {
      const x = S * rnd(i * 4), y = S * rnd(i * 4 + 1), r = 3 + 60 * rnd(i * 4 + 2) ** 3
      g.fillStyle = `rgba(70,64,52,${0.01 + 0.025 * rnd(i * 4 + 3)})`
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill() }
    }
    const d = g.getImageData(0, 0, S, S)
    for (let i = 0; i < d.data.length; i += 4) { const v = (rnd(i + 0.5) - 0.5) * 8; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v }
    g.putImageData(d, 0, 0); wearImage = c
  }
  const t = new THREE.CanvasTexture(wearImage)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8   // floors are seen at a grazing angle
  return t
}
const worn = (m, repeat) => { const t = wear(repeat); if (t) { m.map = t; m.roughnessMap = t } return m }
function instances(geo, m, list) {   // list of [x, y, z, sx, sy, sz]
  const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D()
  list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix) })
  im.castShadow = im.receiveShadow = true
  return im
}

/* ---------- the solid kit every world is built from ---------- */

// baked ambient occlusion: shade where screen-space AO would darken, on the floor around a footprint
// and up the foot of the block's own sides. GTAO cost an Iris Xe 10+ ms a frame; this costs nothing.
// Both are built in the block's unit space (base at y = 0, 1 x 1), so they follow its scale and turns.
const shadeMat = new THREE.MeshBasicMaterial({ color: 0x000000, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
const shade = (g, inner, dark) => {   // black, `dark` opaque at the vertices `inner` picks, fading to clear at the rest
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, (_, i) => [0, 0, 0, inner(i) ? dark : 0]).flat(), 4))
  return new THREE.Mesh(g, shadeMat)
}
function rim(sx, sy, sz, r = 0.5, dark = 0.5) {   // on the floor, r metres out from the footprint
  const g = new THREE.PlaneGeometry(1, 1, 3, 3), p = g.attributes.position
  const xs = [-0.5 - r / sx, -0.5, 0.5, 0.5 + r / sx], zs = [-0.5 - r / sz, -0.5, 0.5, 0.5 + r / sz]
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p.setXYZ(j * 4 + i, xs[i], 0.003 / sy, zs[j])   // rows run top to bottom, so -z to +z flat
  return shade(g, i => i % 4 % 3 && (i >> 2) % 3, dark)   // the four inner vertices: the footprint
}
function skirt(sy, h, dark = 0.35) {   // up the four sides, h metres tall; a square open tube just outside the faces
  const g = new THREE.CylinderGeometry(0.7072, 0.7072, h / sy, 4, 1, true, Math.PI / 4).translate(0, h / sy / 2, 0)
  return shade(g, i => i >= 5, dark)   // the bottom ring
}

function stage(scene, C, { renderer } = {}) {
  if (renderer) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const pm = new THREE.PMREMGenerator(renderer)
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose()
  }
  const std = (color, roughness = 0.7, metalness = 0, envMapIntensity = 0.35) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity })
  // muted, as paint and plastic look after a year on site: nothing pure white, no toy-bright primaries
  const M = {
    wall: worn(std(0xe4e0d4, 0.95), [8, 1.6]), tape: std(0xd3a83f, 0.75), upright: std(0x3a5266, 0.55, 0.35), beam: std(0xbd6a32, 0.55, 0.25),
    card: std(0xffffff, 0.9), carton: std(0xb8956b, 0.9), wood: std(0xa5845c, 0.85), shell: std(0xe4e5df, 0.45, 0, 0.5),
    dark: std(0x2a302e, 0.6), metal: std(0x9aa09d, 0.4, 0.6), glass: std(0x1d2624, 0.1, 0.3, 1.2), tote: std(0x3d5f82, 0.5),
    bench: std(0xc2c5bf, 0.6, 0.2), bay: std(C.A, 0.8), glow: new THREE.MeshBasicMaterial({ color: C.A.clone().multiplyScalar(SCREEN) }),
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0bf, 0.9))
  const sun = new THREE.DirectionalLight(0xfff3df, 2.4)
  sun.position.set(14, 26, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 24, bottom: -24, far: 80 }); sun.shadow.normalBias = 0.03
  scene.add(sun)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), worn(std(0xd6d3ca, 0.85), [40, 40]))   // sealed concrete
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor)

  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)   // scaled into every block; sits on its base
  const part = (geo, m, [x, y, z] = [0, 0, 0], parent = scene) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o
  }
  const block = (m, p, [sx, sy, sz], parent) => {
    const o = part(unit, m, p, parent); o.scale.set(sx, sy, sz)
    if (!parent && p[1] === 0) o.add(rim(sx, sy, sz), skirt(sy, Math.min(0.45, sy / 2)))   // stands on the floor
    return o
  }
  return { scene, C, M, std, unit, part, block, aniso: renderer?.capabilities.getMaxAnisotropy() ?? 1 }
}

// the robots: one shared shape, a light strip at the front (+z)
function robotKit(K) {
  const { M, part } = K
  const G = {
    body: new RoundedBoxGeometry(0.95, 0.34, 1.25, 3, 0.08), skirt: new THREE.BoxGeometry(0.97, 0.08, 1.27),
    strip: new THREE.BoxGeometry(0.6, 0.04, 0.02), lidar: new THREE.CylinderGeometry(0.09, 0.1, 0.1, 20),
    plate: new THREE.BoxGeometry(0.8, 0.03, 0.8), tote: new RoundedBoxGeometry(0.6, 0.32, 0.42, 2, 0.03),
    mast: new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), beacon: new THREE.CylinderGeometry(0.065, 0.065, 0.09, 16),
  }
  const amr = (parent, { load = false, shell = M.shell, beacon = null } = {}) => {
    const g = new THREE.Group(), under = rim(0.97, 1, 1.27, 0.3, 0.6); under.scale.set(0.97, 1, 1.27); g.add(under)
    part(G.body, shell, [0, 0.27, 0], g); part(G.skirt, M.dark, [0, 0.13, 0], g); part(G.strip, M.glow, [0, 0.3, 0.63], g)
    part(G.lidar, M.dark, [0, 0.49, 0.42], g); part(G.plate, M.dark, [0, 0.455, -0.08], g)
    if (load) part(G.tote, M.tote, [0, 0.63, -0.08], g)
    if (beacon) { part(G.mast, M.dark, [-0.36, 0.72, -0.5], g); part(G.beacon, beacon, [-0.36, 1.03, -0.5], g) }
    parent.add(g); return g
  }
  return { G, amr }
}

// pallet racking: rows of bays, cartons on every level unless empty(row, bay, level)
const BAY = 2.7, LEVELS = [0, 1.05, 2.15, 3.25]
function racking(K, { rows, x0, bays, empty = () => false }) {
  const { M, unit, scene } = K, ups = [], beams = [], cartons = [], full = new Set()
  rows.forEach((z, r) => {
    for (let b = 0; b <= bays; b++) for (const dz of [-0.5, 0.5]) ups.push([x0 + b * BAY, 0, z + dz, 0.09, 4.3, 0.09])
    for (let b = 0; b < bays; b++) {
      const x = x0 + (b + 0.5) * BAY
      for (const y of LEVELS.slice(1)) for (const dz of [-0.5, 0.5]) beams.push([x, y - 0.11, z + dz, BAY, 0.11, 0.07])
      LEVELS.forEach((y, l) => {
        if (empty(r, b, l)) return
        for (const dx of [-0.66, 0.66]) {
          const i = r * 100 + b * 10 + l * 2 + (dx > 0), v = rnd(i)
          if (v < 0.12) continue
          full.add(`${r},${b},${l}`)
          cartons.push([x + dx, y, z, 1.05 + 0.1 * rnd(i + 7), 0.45 + 0.4 * v, 0.85 + 0.1 * rnd(i + 3)])
        }
      })
    }
  })
  const boxes = instances(unit, M.card, cartons)
  cartons.forEach((_, i) => boxes.setColorAt(i, new THREE.Color().setHSL(0.08 + 0.02 * rnd(i), 0.28, 0.48 + 0.12 * rnd(i + 1))))
  scene.add(instances(unit, M.upright, ups), instances(unit, M.beam, beams), boxes)
  return { full, bayX: b => x0 + (b + 0.5) * BAY }
}

// a live screen, facing +z before ry: dark until shown, repainted at 5 Hz while lit
function display(K, parent, [w, h], p, ry = 0, px = 1280) {
  const W = px, H = Math.round((px * h) / w), cv = paper(W, H), ctx = cv?.getContext('2d')
  const tex = cv ? new THREE.CanvasTexture(cv) : null
  if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = K.aniso }   // screens are seen at an angle; keep their text crisp
  const screen = new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, toneMapped: false })
  const g = new THREE.Group(); g.position.set(...p); g.rotation.y = ry; parent.add(g)
  const pad = Math.min(w, h) * 0.06
  K.part(new THREE.BoxGeometry(w + pad, h + pad, 0.05), K.M.dark, [0, 0, 0], g)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screen); glass.position.z = 0.03; g.add(glass)
  let last = -1e9
  return {
    group: g,
    show(now, on, paint) {
      screen.color.setScalar(on * SCREEN)
      if (ctx && on > 0.01 && now - last > 200) { last = now; paint(ctx, W, H); tex.needsUpdate = true }
    },
  }
}
function board(ctx, W, H, title) {   // the dashboard look every screen shares
  ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H)
  ctx.font = face(H * 0.04, 600); ctx.fillStyle = INK.hi; ctx.fillText(title, W * 0.04, H * 0.1)
}
function kpi(ctx, x, y, w, h, label, value, hi) {
  ctx.fillStyle = INK.tile; ctx.fillRect(x, y, w, h)
  ctx.font = face(h * 0.2); ctx.fillStyle = INK.dim; ctx.fillText(label, x + h * 0.2, y + h * 0.33)
  ctx.font = face(h * 0.36, 600); ctx.fillStyle = hi ? INK.hi : INK.text; ctx.fillText(value, x + h * 0.2, y + h * 0.78)
}

// text on a real surface, lit like it: paint on the floor, or a printed plate
// facing +z before ry. Always 4:1, w wide; the text shrinks to fit.
function sign(parent, text, p, { w = 2, ry = 0, floor = false, ink = '#20262a', plate = null } = {}) {
  const c = paper(1024, 256), map = c && new THREE.CanvasTexture(c)
  if (map) map.colorSpace = THREE.SRGBColorSpace
  const m = keep(new THREE.MeshStandardMaterial({ map, roughness: 0.8, depthWrite: !floor, polygonOffset: floor, polygonOffsetFactor: -2 }), 1)
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m)
  o.position.set(...p); o.rotation.set(floor ? -Math.PI / 2 : 0, ry, 0, 'YXZ'); o.receiveShadow = true; o.renderOrder = floor ? 1 : 0
  if (c) {
    const g = c.getContext('2d')
    if (plate) { g.fillStyle = plate; g.fillRect(0, 0, 1024, 256) }
    g.font = face(150, 700); g.font = face(150 * Math.min(1, 940 / g.measureText(text).width), 700)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(text, 512, 136)
  }
  parent.add(o)
  return o
}

// floor tape along an axis-aligned polyline, as instances in path order so a
// plan can be "drawn" by raising .count
function tape(K, parent, pts, m, { closed = false, width = 0.12, dash = 0.8, gap = 0.5 } = {}) {
  const list = [], P = closed ? [...pts, pts[0]] : pts
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), along = ax === bx
    for (let d = 0; d < len - 0.01; d += dash + gap) {
      const s = Math.min(dash, len - d), t = (d + s / 2) / len
      list.push([lerp(ax, bx, t), 0.004, lerp(az, bz, t), along ? width : s, 0.01, along ? s : width])
    }
  }
  const im = instances(K.unit, m, list); im.castShadow = false; parent.add(im)
  return im
}

/* ---------- worlds: build(scene, colours, { renderer }) => update(layers, now, dt, k) ---------- */

// Home: a lit warehouse, and one robot's job through it. Scroll drives AMR-07
// down aisle B to its tote, to the pick station, then into charging bay 2.
const ROUTE = [[-0.5, 0, -4], [0.3, -8.15, -4], [0.6, -8.15, -4], [0.95, 1.6, -4], [1.05, 1.6, -4], [1.3, 9, -4.4], [1.45, 9, -8.2]]
export const routeAt = k => along(ROUTE, k)

function home(scene, C, env) {
  const K = stage(scene, C, env), { M, unit, part, block } = K, { G, amr } = robotKit(K)
  block(M.wall, [-1.5, 0, -9.65], [35, 6.5, 0.3])
  const ROWS = [-6, -2, 2, 6], X0 = -17.6
  racking(K, { rows: ROWS, x0: X0, bays: 6, empty: (r, b, l) => r === 0 && b === 3 && l === 0 })   // AMR-07's tote shelf goes there

  // painted aisle edges, the pick station, charging bays
  const lines = []
  for (const z of [-4, 0, 4]) for (const dz of [-1.32, 1.32]) lines.push([-8.9, 0.005, z + dz, 17.4, 0.01, 0.08])
  scene.add(instances(unit, M.tape, lines))
  block(M.bench, [1.6, 0, -5.3], [1.9, 0.92, 0.8])
  part(new THREE.BoxGeometry(0.7, 0.45, 0.04), M.dark, [2.2, 1.25, -5.6])
  block(M.beam, [-8.15, 0.46, -5.25], [1.5, 0.06, 0.65])

  const chargers = [7, 9, 11, 13].map(x => {
    part(new RoundedBoxGeometry(0.7, 1.1, 0.26, 2, 0.05), M.shell, [x, 1, -9.36])
    const led = part(new THREE.BoxGeometry(0.4, 0.05, 0.02), M.glow.clone(), [x, 1.38, -9.22])
    const bar = block(M.glow, [x + 0.22, 0.7, -9.22], [0.08, 0.5, 0.02])
    part(new THREE.BoxGeometry(0.6, 0.03, 0.3), M.dark, [x, 0.015, -8.95])
    for (const [dx, dz] of [[-0.8, 0], [0.8, 0], [0, -1]]) block(M.bay, [x + dx, 0.004, dz ? -7.1 : -8.2], [dz ? 1.68 : 0.08, 0.01, dz ? 0.08 : 2.2])   // painted bay outline
    return { led, bar }
  })

  const hero = amr(scene), tote = part(G.tote, M.tote)
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.97, 48), keep(new THREE.MeshBasicMaterial({ color: C.A }), 0.9))
  marker.rotation.x = -Math.PI / 2; scene.add(marker)
  for (const x of [11, 13]) { const r = amr(scene, { load: x === 11 }); r.position.set(x, 0, -8.2); r.rotation.y = Math.PI }   // already charging
  const loops = [[[-18.6, 0.003, 0], [0.4, 0.003, 0], [0.4, 0.003, 4], [-18.6, 0.003, 4]], [[3.5, 0.003, -2], [14.5, 0.003, -2], [14.5, 0.003, 6], [3.5, 0.003, 6]]].map(p => path(p, true))
  const fleet = [0, 1, 2, 3, 4].map(n => Object.assign(amr(scene, { load: n % 2 === 0 }), { userData: { loop: loops[n < 3 ? 0 : 1], t: n * 0.31, speed: n < 3 ? 0.012 : 0.02 } }))

  // the live view: a wall display drawn from the scene's own state
  const screen = display(K, scene, [6.4, 3.6], [2.5, 3.6, -9.47])
  const mapX = x => 600 + ((x + 19) / 48) * 640, mapZ = z => 130 + ((z + 10) / 18) * 540
  const paint = (now, status, L) => (ctx, W, H) => {
    board(ctx, W, H, 'SITE OVERVIEW  ·  LIVE')
    ;[['Orders this hour', String(1240 + (Math.floor(now / 4000) % 40))], ['Robots available', '7 of 8'],
      ['Site load', `${212 + Math.round(6 * Math.sin(now / 1300))} / 250 kW`], ['AMR-07', status]]
      .forEach(([label, value], i) => kpi(ctx, 48, 110 + i * 140, 500, 120, label, value, i === 3))
    ctx.fillStyle = INK.tile; ctx.fillRect(590, 110, 650, 580)
    ctx.fillStyle = '#2d3d38'
    for (const z of ROWS) ctx.fillRect(mapX(X0), mapZ(z - 0.5), mapX(-1.4) - mapX(X0), mapZ(z + 0.5) - mapZ(z - 0.5))
    if (L.plan > 0.01) {
      ctx.setLineDash([10, 8]); ctx.strokeStyle = `rgba(127,209,197,${L.plan})`; ctx.lineWidth = 3
      ctx.strokeRect(mapX(16.5), mapZ(-9), mapX(27) - mapX(16.5), mapZ(7) - mapZ(-9)); ctx.setLineDash([])
    }
    ctx.fillStyle = INK.text
    for (const p of [...fleet.map(r => r.position), { x: 11, z: -8.2 }, { x: 13, z: -8.2 }]) { ctx.beginPath(); ctx.arc(mapX(p.x), mapZ(p.z), 8, 0, 7); ctx.fill() }
    ctx.fillStyle = INK.hi; ctx.strokeStyle = INK.hi; ctx.lineWidth = 3
    const hx = mapX(hero.position.x), hz = mapZ(hero.position.z)
    ctx.beginPath(); ctx.arc(hx, hz, 10, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(hx, hz, 20 + 4 * Math.sin(now / 300), 0, 7); ctx.stroke()
  }

  // phase two: the extension, marked out and ghosted in before it is built
  const plan = new THREE.Group(); scene.add(plan)
  const tapeMat = keep(new THREE.MeshBasicMaterial({ color: C.A }), 1)
  tape(K, plan, [[16.5, -9], [27, -9], [27, 7], [16.5, 7]], tapeMat, { closed: true })
  const ghostMat = keep(new THREE.MeshStandardMaterial({ color: C.A, depthWrite: false }), 0.16), ghostEdge = mat(C.A, 0.8)
  for (const z of [-5, -1, 3]) {
    const g = new THREE.Mesh(unit, ghostMat); g.scale.set(8.6, 4.3, 1.1); g.position.set(21.75, 0, z)
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.6, 4.3, 1.1)), ghostEdge); e.position.set(21.75, 2.15, z)
    plan.add(g, e)
  }
  plan.add(dimension([16.5, 0.05, 8.2], [27, 0.05, 8.2], [0, 0, 0.4], mat(C.A)), dimension([28.2, 0.05, -9], [28.2, 0.05, 7], [0.4, 0, 0], mat(C.A)))
  sign(plan, 'PHASE 2 · PLANNED', [21.75, 0.012, 5.6], { w: 7, floor: true, ink: '#' + C.A.getHexString() })   // sprayed inside the taped outline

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
      bar.scale.y = 0.02 + 0.5 * level
      led.material.color.copy(C.A).multiplyScalar(SCREEN).multiplyScalar(live ? 0.5 + 0.5 * L.power * (i === 1 ? 0.6 + 0.4 * Math.sin(now / 350) : 1) : 0.15)
    })
    const status = k < 0.6 ? 'Fetching tote' : k < 1.05 ? 'To pick station' : k < 1.45 ? 'Going to charge' : `Charging ${Math.round(charge * 100)}%`
    screen.show(now, L.data, paint(now, status, L))
    fadeGroup(plan, L.plan)
  }
}

// Robotics & Logistics: three vendors' robots on one floor; one pallet goes
// from the dock door into slot 4 of row A, and a week of moves shows the jams.
const FORKLIFT = [[-0.5, -8, -7.4], [0.75, -8, -7.4], [1.1, -8, -1], [1.45, 5.45, -1], [1.6, 5.45, -1.05], [2, 5.45, -1.05], [2.25, 5.45, -1.75]]
function robotics(scene, C, env) {
  const K = stage(scene, C, env), { M, unit, part, block } = K, { G, amr } = robotKit(K), accent = '#' + C.A.getHexString()
  block(M.wall, [2, 0, -9.65], [34, 6.5, 0.3])
  block(M.dark, [-8, 0, -9.48], [3.4, 3.8, 0.04])                                      // dock door
  for (const dx of [-1.9, 1.9]) block(M.tape, [-8 + dx, 0, -9.4], [0.25, 1.2, 0.2])     // dock bumpers
  const rack = racking(K, { rows: [-3, 1, 5], x0: -4, bays: 6, empty: (r, b, l) => r === 0 && b === 3 && l === 2 })
  const lines = []
  for (const z of [-1, 3]) for (const dz of [-1.32, 1.32]) lines.push([4.1, 0.005, z + dz, 16.2, 0.01, 0.08])
  lines.push([-8, 0.005, -4.2, 0.08, 0.01, 6.4], [-6.4, 0.005, -4.2, 0.08, 0.01, 6.4])    // the dock lane
  scene.add(instances(unit, M.tape, lines))

  // three vendors, three shapes, each with its own beacon colour until one system runs them
  const VENDOR = [0xd9534f, 0xe2b23a, 0x3f7fd9].map(c => new THREE.Color(c))
  const beacons = VENDOR.map(c => new THREE.MeshBasicMaterial({ color: c.clone() }))
  const loop = path([[-5.5, 0.003, 3], [13.5, 0.003, 3], [13.5, 0.003, 7], [-5.5, 0.003, 7]], true)
  const fleet = [0, 1, 2, 3, 4, 5].map(n => {
    const v = n % 3, g = amr(scene, { load: v === 0, beacon: beacons[v] })
    if (v === 1) { block(M.shell, [0, 0.47, -0.08], [0.6, 0.85, 0.6], g); part(G.tote, M.tote, [0, 1.48, -0.08], g) }   // goods-to-person lift
    if (v === 2) {   // a tugger with its cart
      block(M.dark, [0, 0.22, -0.95], [0.06, 0.04, 0.4], g); block(M.dark, [0, 0.16, -1.75], [0.9, 0.08, 1.2], g)
      block(M.carton, [0, 0.24, -1.75], [0.8, 0.55, 1.0], g)
    }
    for (const s of [-1, 1]) sign(g, `VENDOR ${'ABC'[v]}`, [s * 0.48, 0.27, 0], { w: 0.72, ry: s * Math.PI / 2, plate: '#2a302e', ink: '#e4e5df' })   // a badge on each flank
    g.userData = { t: n / 6 }
    return g
  })

  // the forklift AGV: forks at the front (+z), the pallet on them
  const fork = new THREE.Group(); scene.add(fork)
  block(M.shell, [0, 0.12, -0.25], [1.1, 0.9, 1.4], fork); block(M.dark, [0, 0, -0.25], [1.12, 0.14, 1.42], fork)
  block(M.glow, [0, 0.7, 0.46], [0.6, 0.05, 0.02], fork); part(G.lidar, M.dark, [0, 1.07, 0.2], fork)
  part(G.mast, M.dark, [-0.36, 1.3, -0.7], fork); part(G.beacon, M.glow, [-0.36, 1.6, -0.7], fork)
  for (const x of [-0.45, 0.45]) block(M.dark, [x, 0, 0.58], [0.08, 2.9, 0.1], fork)
  const carriage = new THREE.Group(); carriage.position.z = 0.66; fork.add(carriage)
  block(M.dark, [0, 0, 0], [1, 0.55, 0.06], carriage)
  for (const x of [-0.3, 0.3]) block(M.dark, [x, 0, 0.58], [0.12, 0.05, 1.1], carriage)
  block(M.wood, [0, 0.05, 0.62], [1, 0.13, 1], carriage); block(M.carton, [0, 0.18, 0.62], [0.95, 0.7, 0.9], carriage)

  // stock: a label on every beam, teal where the slot holds stock, amber where it is empty
  const stock = new THREE.Group(); scene.add(stock)
  const labelMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff }), 1), amber = new THREE.Color(0xe2a03a), labels = []
  ;[-3, 1, 5].forEach((z, r) => { for (let b = 0; b < 6; b++) for (let l = 1; l < 4; l++) if (!(r === 0 && b === 3 && l === 2)) labels.push([rack.bayX(b), LEVELS[l] - 0.1, z + 0.54, 0.5, 0.09, 0.02, rack.full.has(`${r},${b},${l}`)]) })
  const labelMesh = instances(unit, labelMat, labels); labelMesh.castShadow = false
  labels.forEach((l, i) => labelMesh.setColorAt(i, l[6] ? C.A : amber)); stock.add(labelMesh)
  const slot = sign(stock, 'A-04', [rack.bayX(3), LEVELS[2] - 0.06, -2.455], { w: 0.5, plate: '#ffffff' }).material   // the beam label, tinted by its state

  // a week of moves as a heatmap on the floor, hottest where robots queue
  const heat = new THREE.Group(); scene.add(heat)
  const tiles = [], near = (x, z, x0, x1, zz) => Math.hypot(Math.max(x0 - x, 0, x - x1), z - zz)
  for (let x = -9; x <= 14.5; x += 1.5) for (let z = -8; z <= 8.5; z += 1.5) {
    if ([-3, 1, 5].some(r => Math.abs(z - r) < 0.8) && x > -4.6 && x < 12.8) continue
    const dLoop = Math.min(near(x, z, -5.5, 13.5, 3), near(x, z, -5.5, 13.5, 7), Math.hypot(x + 5.5, 0) + (z < 3 || z > 7 ? 9 : 0), Math.hypot(x - 13.5, 0) + (z < 3 || z > 7 ? 9 : 0))
    const dDock = Math.min(near(x, z, -8, 5.5, -1), Math.abs(x + 8) + (z > -1 ? 9 : 0))
    const v = Math.min(1, 0.5 * Math.exp(-dLoop * dLoop / 1.5) + 0.35 * Math.exp(-dDock * dDock / 1.5) + 0.7 * Math.exp(-((x - 13.5) ** 2 + (z - 3) ** 2) / 5))
    if (v > 0.18) tiles.push([x, z, v])   // cold floor stays bare
  }
  const tileMesh = instances(new THREE.BoxGeometry(1.5, 0.01, 1.5), keep(new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false }), 0.85), tiles.map(([x, z]) => [x, 0.01, z]))
  tileMesh.castShadow = tileMesh.receiveShadow = false
  const cool = new THREE.Color(0x9fdcd2), red = new THREE.Color(0xc0392b)   // light teal through amber to red
  tiles.forEach(([, , v], i) => tileMesh.setColorAt(i, v < 0.55 ? cool.clone().lerp(C.A, (v - 0.18) / 0.37) : v < 0.8 ? C.A.clone().lerp(amber, (v - 0.55) / 0.25) : amber.clone().lerp(red, (v - 0.8) / 0.2)))
  heat.add(tileMesh)
  sign(heat, 'QUEUE · 14 MIN A DAY', [12.7, 0.02, 0.4], { w: 4.4, floor: true, ink: '#a13848' })   // marked on the floor plan, beside what they measure
  sign(heat, 'AISLE 2 · 312 MOVES AN HOUR', [3.5, 0.02, 8.9], { w: 7, floor: true, ink: accent })

  return (L, now, dt, k) => {
    for (const g of fleet) { g.userData.t += dt * 0.012; ride(g, loop, g.userData.t) }
    beacons.forEach((m, i) => m.color.lerpColors(VENDOR[i], C.A, L.task))   // one system: one colour
    const r = along(FORKLIFT, k)
    fork.position.set(r.x, 0, r.z); fork.rotation.y = r.heading
    carriage.position.y = 0.03 + 2.07 * ease(clamp01((k - 1.6) / 0.4))
    slot.color.lerpColors(amber, C.A, ease(clamp01((k - 2.2) / 0.1)))
    fadeGroup(stock, L.stock)
    fadeGroup(heat, L.heat)
  }
}

// Mobility & Energy: Van 12 rolls in at 21%, charges overnight inside the
// depot's supply limit, and leaves first in the morning.
const VAN12 = [[-0.5, -24, 0], [0.4, 0, 0], [3.1, 0, 0], [3.9, 28, 0]]
function energy(scene, C, env) {
  const K = stage(scene, C, env), { M, std, part, block } = K
  const asphalt = worn(std(0x55595a, 0.95), [16, 4]), curb = std(0xd4d1c8, 0.9), paint = std(0xf4f2ea, 0.8)
  block(asphalt, [2, 0, -1.5], [64, 0.02, 17])
  for (const z of [-9.6, 6.6]) block(paint, [2, 0.02, z], [64, 0.005, 0.12])
  block(M.wall, [2, 0, -13.6], [36, 5, 0.3])

  // three drive-through lanes, chargers on the islands between them
  const BAYS = [[0, -4], [7, -4], [0, 0], [7, 0], [0, 4], [7, 4]], LIMIT = 250
  for (const z of [-6, -2, 2]) block(curb, [3.5, 0, z], [11, 0.15, 0.9])
  const screens = BAYS.map(([x, lane]) => {
    for (const [dx, dz, sx, sz] of [[0, -1.3, 5.6, 0.1], [0, 1.3, 5.6, 0.1]]) block(paint, [x + dx, 0.02, lane + dz], [sx, 0.005, sz])
    part(new RoundedBoxGeometry(0.6, 1.7, 0.45, 2, 0.06), M.shell, [x, 1, lane - 2])
    block(M.glow, [x, 1.78, lane - 1.77], [0.4, 0.03, 0.01])
    return display(K, scene, [0.42, 0.3], [x, 1.42, lane - 1.77], 0, 256)
  })
  const cables = BAYS.map(([x, lane]) => {
    const curve = new THREE.CatmullRomCurve3([[x + 0.25, 1.05, lane - 1.78], [x + 0.4, 0.3, lane - 1.5], [x + 0.6, 0.55, lane - 1.2], [x + 0.7, 0.95, lane - 1.02]].map(v3))
    return part(new THREE.TubeGeometry(curve, 24, 0.035, 8), M.dark)
  })

  // the vans: a box body, a cab with glass, an accent stripe; the front is +z
  const wheel = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 24), lamp = new THREE.MeshBasicMaterial({ color: 0xfff6d8 })
  const van = (shell, stripe = M.bay, glass = M.glass) => {
    const g = new THREE.Group(); scene.add(g)
    part(new RoundedBoxGeometry(2, 2, 3.9, 3, 0.12), shell, [0, 1.45, -0.55], g)
    part(new RoundedBoxGeometry(2, 1.45, 1.3, 3, 0.15), shell, [0, 1.18, 2], g)
    part(new THREE.BoxGeometry(1.8, 0.62, 0.04), glass, [0, 1.52, 2.64], g).rotation.x = -0.22
    for (const x of [-1.01, 1.01]) part(new THREE.BoxGeometry(0.04, 0.5, 0.8), glass, [x, 1.52, 2.05], g)
    block(stripe, [0, 0.9, -0.55], [2.02, 0.12, 3.92], g)
    for (const x of [-0.7, 0.7]) part(new THREE.BoxGeometry(0.32, 0.12, 0.03), lamp, [x, 0.9, 2.65], g)
    block(M.dark, [0, 0.3, 2.55], [2.02, 0.25, 0.2], g)
    for (const x of [-0.92, 0.92]) for (const z of [1.75, -1.55]) part(wheel, M.dark, [x, 0.38, z], g).rotation.z = Math.PI / 2
    g.rotation.y = Math.PI / 2
    return g
  }
  const heroShell = keep(std(0xf4f5f1, 0.35, 0, 0.7), 1), heroStripe = keep(std(C.A, 0.8), 1), heroGlass = keep(std(0x1d2624, 0.1, 0.3, 1.2), 1), hero = van(heroShell, heroStripe, heroGlass)
  const others = BAYS.map(([x, lane], i) => i === 2 || i === 3 ? null : Object.assign(van(M.shell), { userData: { x, lane, leave: { 5: 3.35, 1: 3.55 }[i] } }))   // bay 3 stays free: it is Van 12's way out
  const livery = new THREE.Group(); hero.add(livery)   // fleet number on both sides; clears with the body
  for (const s of [-1, 1]) sign(livery, 'VAN 12', [s * 1.006, 1.75, -0.55], { w: 2.2, ry: s * Math.PI / 2, ink: '#20262a' })
  // Van 12's charger has a second screen on the side it pulls up to: its pack, live
  const vanScreen = display(K, scene, [0.32, 0.24], [BAYS[2][0] - 0.31, 1.42, BAYS[2][1] - 2], -Math.PI / 2, 320)

  // the pack under the floor, shown when the body goes clear
  const pack = new THREE.Group(); hero.add(pack)
  const cellMat = std(0xffffff, 0.5), cells = []
  for (const x of [-0.45, 0.45]) for (let i = 0; i < 8; i++) cells.push([x, 0.48, -2.2 + i * 0.5, 0.8, 0.26, 0.42])
  const cellMesh = instances(K.unit, cellMat, cells); pack.add(cellMesh)
  block(M.dark, [0, 0.44, -0.45], [1.9, 0.04, 4.2], pack)
  const amber = new THREE.Color(0xe2a03a), cellColor = new THREE.Color()

  // the supply: transformer, fence, and the trench feeding the islands
  const tx = std(0x7c8a83, 0.55, 0.3)
  block(tx, [-9, 0, -11.2], [3, 2.4, 2])
  for (let i = 0; i < 8; i++) block(tx, [-10.3 + i * 0.37, 0.3, -10.1], [0.06, 1.8, 0.25])
  for (const [x, z] of [[-11.4, -12.6], [-6.6, -12.6], [-11.4, -9.3], [-6.6, -9.3]]) block(M.metal, [x, 0, z], [0.06, 2, 0.06])
  for (const z of [-12.6, -9.3]) for (const y of [0.4, 1.9]) block(M.metal, [-9, y, z], [4.8, 0.04, 0.04])
  sign(scene, `${LIMIT} kW SUPPLY`, [-9, 1.15, -9.27], { w: 1.6, plate: '#e2c04a' })   // the plate on the fence
  const trench = [[[-9, 0.03, -9.3], [-9, 0.03, -7.8], [3.5, 0.03, -7.8]], [[3.5, 0.03, -7.8], [3.5, 0.03, 2]]]
  for (const [a, b] of [[trench[0][0], trench[0][1]], [trench[0][1], trench[0][2]], trench[1]]) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    block(M.dark, [(a[0] + b[0]) / 2, 0.02, (a[2] + b[2]) / 2], [a[0] === b[0] ? 0.3 : len, 0.01, a[0] === b[0] ? len : 0.3])
  }
  const flow = dots(10, C.A, 6); flow.material.color.set(0x7fd1c5); scene.add(flow)
  const feeds = trench.map(p => path(p))

  const boardScreen = display(K, scene, [5.6, 3.2], [6, 2.6, -13.42])
  const ROUTES = ['N4', 'E2', 'S1']
  return (L, now, dt, k) => {
    const r = along(VAN12, k)
    hero.position.set(r.x, 0, r.z); hero.rotation.y = r.heading
    const charge = k < 0.45 ? 0.21 : Math.min(0.84, 0.21 + (k - 0.45) * 0.3)

    // balanced: each charger's draw is scaled so the site total never passes the limit
    const here = BAYS.map((_, i) => i === 2 ? k > 0.45 && k < 3.1 : !!others[i] && (!others[i].userData.leave || k < others[i].userData.leave))
    const want = BAYS.map((_, i) => here[i] ? 30 + 60 * (0.5 + 0.5 * Math.sin(now / 1400 + i * 1.7)) : 0)
    const sum = want.reduce((s, v) => s + v, 0), f = Math.min(1, (LIMIT - 14) / Math.max(sum, 1)), kw = want.map(v => v * f)
    others.forEach((v, i) => {
      if (!v) return
      const u = v.userData, go = u.leave ? along([[0, u.x, u.lane], [u.leave, u.x, u.lane], [u.leave + 0.6, 30, u.lane]], k) : { x: u.x, z: u.lane, heading: Math.PI / 2 }
      v.position.set(go.x, 0, go.z); v.rotation.y = go.heading
    })
    cables.forEach((c, i) => { c.visible = here[i] })
    screens.forEach((s, i) => s.show(now, here[i] ? 0.4 + 0.6 * L.load : 0, (ctx, W, H) => {
      ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H)
      ctx.font = face(H * 0.36, 600); ctx.fillStyle = INK.text; ctx.fillText(`${Math.round(kw[i])} kW`, W * 0.08, H * 0.5)
      ctx.fillStyle = INK.tile; ctx.fillRect(W * 0.08, H * 0.66, W * 0.84, H * 0.14)
      ctx.fillStyle = INK.hi; ctx.fillRect(W * 0.08, H * 0.66, W * 0.84 * (kw[i] / 90), H * 0.14)
    }))
    vanScreen.show(now, here[2] ? 1 : 0, (ctx, W, H) => {
      ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H)
      ctx.font = face(H * 0.13, 600); ctx.fillStyle = INK.dim; ctx.fillText('VAN 12', W * 0.08, H * 0.2)
      ctx.font = face(H * 0.36, 600); ctx.fillStyle = INK.text; ctx.fillText(`${Math.round(charge * 100)}%`, W * 0.08, H * 0.6)
      ctx.fillStyle = INK.tile; ctx.fillRect(W * 0.08, H * 0.74, W * 0.84, H * 0.12)
      ctx.fillStyle = INK.hi; ctx.fillRect(W * 0.08, H * 0.74, W * 0.84 * charge, H * 0.12)
    })
    flow.material.opacity = L.load; stream(flow, feeds, now / 3000)

    for (const m of [heroShell, heroStripe, heroGlass]) { m.opacity = 1 - 0.85 * L.cells; m.depthWrite = L.cells < 0.05 }
    fadeGroup(livery, 1 - L.cells)
    pack.visible = L.cells > 0.01
    cells.forEach((_, i) => cellMesh.setColorAt(i, cellColor.lerpColors(amber, C.A, clamp01(charge + 0.12 * Math.sin(now / 900 + i)))))
    cellMesh.instanceColor.needsUpdate = true

    boardScreen.show(now, Math.max(L.load, L.depart), (ctx, W, H) => {
      if (L.depart < 0.5) {
        board(ctx, W, H, 'DEPOT  ·  OVERNIGHT CHARGING')
        kpi(ctx, 48, 110, 540, 140, 'Site load', `${Math.round(kw.reduce((s, v) => s + v, 0) + 14)} / ${LIMIT} kW`, true)
        kpi(ctx, 48, 280, 540, 140, 'Vans charging', `${here.filter(Boolean).length} of 5`)
        kpi(ctx, 48, 450, 540, 140, 'All ready by', '05:40')
        kw.forEach((v, i) => {
          if (i === 3) return
          const y = 120 + i * 92
          ctx.font = face(28); ctx.fillStyle = INK.dim; ctx.fillText(i === 2 ? 'Van 12' : `Van 0${i + 1}`, 650, y + 40)
          ctx.fillStyle = INK.tile; ctx.fillRect(800, y + 14, 420, 36); ctx.fillStyle = i === 2 ? INK.hi : INK.text; ctx.fillRect(800, y + 14, 420 * (v / 90), 36)
        })
      } else {
        board(ctx, W, H, 'DEPARTURES')
        ;[['06:00', 'Van 12', 3.1], ['06:10', 'Van 06', 3.35], ['06:20', 'Van 02', 3.55]].forEach(([time, name, leave], i) => {
          const y = 150 + i * 160, gone = k > leave + 0.25
          ctx.fillStyle = INK.tile; ctx.fillRect(48, y, W - 96, 130)
          ctx.font = face(48, 600); ctx.fillStyle = INK.text; ctx.fillText(`${time}   ${name}   ${ROUTES[i]}`, 84, y + 82)
          ctx.fillStyle = gone ? INK.hi : INK.dim; ctx.fillText(gone ? 'Departed' : i === 0 ? `Ready · ${Math.round(charge * 100)}%` : 'Ready · 86%', W - 460, y + 82)
        })
      }
    })
  }
}

// Software & Digital: one product, followed through the studio. Code is
// written on a dev desk, a demand model trains on the site's own history, the
// app runs on test phones and tablets, and the whiteboard shows what it joins.
const CODE = [
  "import { model } from './forecast'",
  "import { erp } from './erp'",
  '',
  'export async function nextPicks(zone) {',
  '  const demand = await model.forecast(zone)',
  '  const stock = await erp.stock(zone)',
  '',
  '  return demand',
  '    .filter(d => stock[d.sku] > 0)',
  '    .sort((a, b) => b.due - a.due)',
  '    .slice(0, 12)',
  '}',
]
const FILES = [['src', 0], ['api', 1], ['picks.ts', 2, true], ['forecast.ts', 2], ['erp.ts', 2], ['app', 1], ['Planner.tsx', 2], ['tests', 0], ['picks.test.ts', 1]]
const PICKS = [['B-03-2', 'SKU 40117', 24, 'in 20 min'], ['B-04-1', 'SKU 31002', 12, 'in 35 min'], ['B-02-3', 'SKU 18845', 8, 'in 50 min'], ['B-03-1', 'SKU 22810', 6, 'in 1 h']]
// the whiteboard: what we build on top, the contract in the middle, what already runs below
const BOXES = [['Web app', 0.2, 0.2], ['Mobile app', 0.5, 0.2], ['Demand model', 0.8, 0.2], ['API contract', 0.5, 0.5], ['ERP', 0.2, 0.8], ['WMS', 0.5, 0.8], ['Chargers', 0.8, 0.8]]
const KEYWORD = /^(import|from|export|async|function|const|await|return)$/
function software(scene, C, env) {
  const K = stage(scene, C, env), { M, std, unit, part, block } = K, accentInk = '#' + C.A.getHexString()
  const sun = scene.children.find(o => o.isDirectionalLight)   // one room, not a site: a tighter frustum gives sharper shadows
  Object.assign(sun.shadow.camera, { left: -16, right: 12, top: 12, bottom: -12 }); sun.shadow.camera.updateProjectionMatrix()
  const rbox = (m, [x, y, z], [sx, sy, sz], r, parent) => part(new RoundedBoxGeometry(sx, sy, sz, 2, Math.min(r, sx / 2, sy / 2, sz / 2) * 0.98), m, [x, y + sy / 2, z], parent)
  const oak = std(0xc49a6c, 0.55), desk = std(0xeee8dc, 0.4), frame = std(0x2a2f2d, 0.35, 0.6), silver = std(0xc9ccc8, 0.3, 0.7)
  const fabric = std(0x34433f, 0.95), pot = std(0xf1eee6, 0.45), daylight = new THREE.MeshBasicMaterial({ color: 0xe3ece8 })
  const leaf = [0x3b6648, 0x4c7a52, 0x2f5a3c].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true }))
  const warm = new THREE.MeshBasicMaterial({ color: 0xfff1d6 })

  // the room: oak plank floor, a rug, the back wall with a window and skirting
  const planks = []
  for (let z = -6.1, r = 0; z < 2.5; z += 0.2, r++) for (let x = -11.8 - (r % 3) * 0.6; x < 5.6; x += 1.8) planks.push([x + 0.9, 0, z + 0.1, 1.79, 0.02, 0.195])
  const floor = instances(unit, std(0xffffff, 0.55), planks); floor.castShadow = false; scene.add(floor)
  planks.forEach((_, i) => floor.setColorAt(i, new THREE.Color().setHSL(0.075 + 0.012 * rnd(i), 0.38, 0.6 + 0.08 * rnd(i + 5))))
  rbox(std(0x8e9b92, 1), [-5, 0.02, -2.7], [3.6, 0.012, 2.8], 0.006)
  block(worn(std(0xeeebe3, 0.95), [5, 1]), [-3, 0, -6.3], [17, 3.4, 0.3])
  block(std(0xf7f5ef, 0.6), [-3, 0, -6.14], [17, 0.09, 0.02])
  block(daylight, [-9.6, 0.85, -6.145], [2.7, 2.1, 0.01])
  for (const x of [-10.95, -9.6, -8.25]) block(frame, [x, 0.85, -6.13], [0.05, 2.1, 0.04])
  for (const y of [0.83, 1.9, 2.93]) block(frame, [-9.6, y, -6.13], [2.75, 0.05, 0.04])

  // furniture
  const table = (x, w) => {
    rbox(desk, [x, 0.71, -3.2], [w, 0.04, 0.85], 0.012)
    for (const dx of [-w / 2 + 0.08, w / 2 - 0.08]) { block(frame, [dx + x, 0, -3.2], [0.05, 0.71, 0.06]); block(frame, [dx + x, 0, -3.2], [0.06, 0.03, 0.72]) }
    block(frame, [x, 0.62, -3.5], [w - 0.2, 0.06, 0.03])
  }
  table(-5, 2.4); table(-8.2, 1.6); table(-1.2, 1.8)
  const chair = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0.02, z); g.rotation.y = ry; scene.add(g)
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5, arm = block(frame, [Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15], [0.3, 0.035, 0.04], g)
      arm.rotation.y = -a; part(new THREE.SphereGeometry(0.025, 12, 8), frame, [Math.cos(a) * 0.3, 0.025, Math.sin(a) * 0.3], g)
    }
    part(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 12), silver, [0, 0.25, 0], g)
    rbox(fabric, [0, 0.43, 0], [0.5, 0.08, 0.48], 0.035, g)
    rbox(fabric, [0, 0.6, 0.26], [0.46, 0.56, 0.06], 0.03, g).rotation.x = -0.1
    block(frame, [0, 0.43, 0.24], [0.06, 0.25, 0.03], g)
    for (const s of [-1, 1]) { block(frame, [s * 0.26, 0.5, 0.02], [0.03, 0.17, 0.03], g); rbox(frame, [s * 0.26, 0.66, 0], [0.06, 0.03, 0.26], 0.012, g) }
  }
  chair(-6.05, -2.45, 0.7); chair(-8.0, -2.45, -0.3)
  const plant = (x, y, z, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g)
    part(new THREE.CylinderGeometry(0.15 * s, 0.11 * s, 0.3 * s, 28), pot, [0, 0.15 * s, 0], g)
    part(new THREE.CylinderGeometry(0.14 * s, 0.14 * s, 0.01, 28), std(0x3b2c22, 1), [0, 0.29 * s, 0], g)
    for (let i = 0; i < 12; i++) {   // snake-plant leaves: tall, tapering, leaning out a little
      const a = i * 2.4 + x, h = (0.45 + 0.4 * rnd(i * 3 + z)) * s, r = 0.07 * s * rnd(i + 11)
      const blade = part(new THREE.ConeGeometry(0.035 * s, h, 4), leaf[i % 3], [Math.cos(a) * r, 0.29 * s + h / 2, Math.sin(a) * r], g)
      blade.rotation.set(Math.sin(a) * 0.22, a, Math.cos(a) * 0.22); blade.scale.z = 0.35
    }
  }
  plant(-10.6, 0.02, -5.4, 1.9); plant(4.7, 0.02, -5.5, 1.7); plant(-3.95, 0.57, -5.9, 0.7); plant(-0.65, 2.11, -5.95, 0.6)

  // the credenza under the model screen, the bookshelf behind the device bench
  rbox(oak, [-5, 0.02, -5.9], [2.6, 0.55, 0.42], 0.012)
  for (const x of [-5.65, -5, -4.35]) block(frame, [x, 0.08, -5.685], [0.006, 0.43, 0.004])
  const books = [], bookColors = [0x2f5d8a, 0xdf7a2c, 0xe9e4d6, 0x3d4f4a, 0xb8483a, 0x7fa89a, 0x26302d]
  const shelfOf = (x0, x1, y, z, gap) => { for (let x = x0, i = Math.floor(x0 * 97 + y * 13); x < x1; i++) { const w = 0.03 + 0.03 * rnd(i), h = 0.22 + 0.12 * rnd(i + 1); if (rnd(i + 2) > gap) books.push([x + w / 2, y, z, w, h, 0.2, i]); x += w + (rnd(i + 3) > 0.9 ? 0.12 : 0.004) } }
  shelfOf(-6.2, -5.5, 0.57, -5.9, 0)
  const SX = -1.3, SZ = -5.95
  for (const dx of [-0.9, 0.9]) block(oak, [SX + dx, 0.02, SZ], [0.04, 2.1, 0.34])
  for (const y of [0.02, 0.52, 1.02, 1.52, 2.08]) block(oak, [SX, y, SZ], [1.84, 0.03, 0.34])
  for (const y of [0.05, 0.55, 1.05, 1.55]) shelfOf(SX - 0.85, SX + 0.85, y, SZ, 0.06)
  const bookMesh = instances(unit, std(0xffffff, 0.8), books)
  books.forEach((b, i) => bookMesh.setColorAt(i, new THREE.Color(bookColors[Math.floor(rnd(b[6] + 9) * bookColors.length)])))
  scene.add(bookMesh)

  // linear pendants over each desk, with a warm light under the main one
  for (const [x, w] of [[-5, 1.7], [-8.2, 1.1], [-1.2, 1.3]]) {
    rbox(frame, [x, 2.72, -3.15], [w, 0.045, 0.09], 0.015); block(warm, [x, 2.716, -3.15], [w - 0.06, 0.004, 0.06])
    for (const dx of [-w / 2 + 0.1, w / 2 - 0.1]) part(new THREE.CylinderGeometry(0.003, 0.003, 0.7, 4), frame, [x + dx, 3.12, -3.15])
  }
  const lamp = new THREE.PointLight(0xffe4bd, 3, 6, 1.6); lamp.position.set(-5, 2.6, -3.15); scene.add(lamp)

  // the dev desk: two monitors on stands, keyboard, mouse, mug, notebook
  const monitor = (x, ry) => {
    rbox(frame, [x, 0.75, -3.52], [0.26, 0.012, 0.2], 0.006)
    block(frame, [x, 0.75, -3.55], [0.045, 0.32, 0.02])
    const d = display(K, scene, [0.68, 0.38], [x, 1.1, -3.46], ry, 1400)
    part(new RoundedBoxGeometry(0.42, 0.26, 0.05, 2, 0.015), frame, [0, -0.01, -0.045], d.group)
    return d
  }
  const editor = monitor(-5.37, 0.14), preview = monitor(-4.63, -0.14)
  rbox(std(0x3a403e, 0.5), [-5, 0.75, -2.98], [0.44, 0.016, 0.145], 0.006)
  const keys = []
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) keys.push([-5.196 + c * 0.028, 0.766, -3.034 + r * 0.027, 0.023, 0.007, 0.022])
  keys.push([-5.0, 0.766, -2.926, 0.15, 0.007, 0.022])
  const keyMesh = instances(unit, std(0xdcdfda, 0.6), keys); keyMesh.castShadow = false; scene.add(keyMesh)
  part(new THREE.SphereGeometry(1, 20, 12), std(0x3a403e, 0.4), [-4.62, 0.762, -2.97]).scale.set(0.032, 0.016, 0.055)
  part(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 24), pot, [-4.3, 0.8, -3.02])
  part(new THREE.TorusGeometry(0.025, 0.007, 8, 16, Math.PI), pot, [-4.26, 0.8, -3.02]).rotation.z = -Math.PI / 2
  rbox(std(0x2f5d8a, 0.8), [-5.75, 0.75, -2.98], [0.18, 0.014, 0.25], 0.004).rotation.y = 0.2
  part(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8), frame, [-5.62, 0.768, -2.98]).rotation.set(Math.PI / 2, 0, 0.3)
  const wall = display(K, scene, [2.8, 1.58], [-5, 2.35, -6.12], 0, 1280)   // where the model trains

  // the test desk: a laptop running the suite
  rbox(silver, [-8.2, 0.75, -3.15], [0.34, 0.012, 0.24], 0.006)
  const laptop = display(K, scene, [0.32, 0.2], [-8.2, 0.87, -3.29], 0, 640); laptop.group.rotation.x = -0.18
  rbox(pot, [-7.7, 0.75, -3.1], [0.08, 0.1, 0.08], 0.01)

  // the device bench: an Android phone and an iPad on stands, the same app on both
  rbox(frame, [-1.4, 0.75, -3.38], [0.07, 0.012, 0.09], 0.004); block(frame, [-1.4, 0.75, -3.4], [0.02, 0.09, 0.02])
  rbox(frame, [-1.0, 0.75, -3.38], [0.16, 0.012, 0.1], 0.004); block(frame, [-1.0, 0.75, -3.4], [0.04, 0.07, 0.02])
  const phone = display(K, scene, [0.075, 0.155], [-1.4, 0.86, -3.35], 0.12, 320); phone.group.rotation.x = -0.25
  const tablet = display(K, scene, [0.25, 0.17], [-1.0, 0.85, -3.35], -0.12, 900); tablet.group.rotation.x = -0.25
  part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.4, 0.77, -3.37], [-1.3, 0.755, -3.1], [-0.9, 0.755, -3.0], [-0.6, 0.755, -3.4]].map(v3)), 32, 0.003, 6), std(0xf1eee6, 0.6))
  rbox(std(0x3a403e, 0.5), [-0.55, 0.75, -3.05], [0.16, 0.012, 0.1], 0.004)   // a power bank

  // the whiteboard on its rail, with a marker in the tray
  block(silver, [2.4, 0.84, -6.08], [3.3, 0.03, 0.08])
  const whiteboard = display(K, scene, [3.2, 1.6], [2.4, 1.7, -6.12], 0, 1400)
  part(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), std(0x17675f, 0.5), [2.0, 0.88, -6.07]).rotation.z = Math.PI / 2
  ;[[4.35, 2.2, 0xf2d36b], [4.5, 1.95, 0x9fd8c9], [4.3, 1.7, 0xf2d36b]].forEach(([x, y, c], i) => block(std(c, 0.9), [x, y, -6.14], [0.13, 0.13, 0.004]).rotation.z = 0.05 * (i - 1))

  // the series the model learns: a sales-like rhythm plus noise it should not chase
  const actual = Array.from({ length: 48 }, (_, i) => 0.5 + 0.22 * Math.sin(i / 3.6) + 0.1 * Math.sin(i / 1.4 + 1) + 0.06 * (rnd(i) - 0.5))
  const wobble = i => 0.32 * (rnd(i + 50) - 0.5) + 0.14 * Math.sin(i * 0.9)
  const code = CODE.join('\n')
  const rr = (ctx, x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() }
  const picks = (ctx, W, H, done, size) => PICKS.forEach(([loc, sku, qty], i) => {   // the app's list, on any screen
    const y = H * (0.2 + i * 0.19), next = i === done
    rr(ctx, W * 0.04, y, W * 0.92, H * 0.16, H * 0.02, next ? '#1d3a34' : INK.tile)
    ctx.font = face(size, 600); ctx.fillStyle = i < done ? INK.dim : INK.text
    ctx.fillText(W > H ? `${loc}   ${sku}   × ${qty}` : `${loc}  × ${qty}`, W * 0.08, y + H * 0.1)
    if (W > H) { ctx.fillStyle = i < done ? INK.hi : INK.warn; ctx.fillText(i < done ? 'Done' : next ? 'Next' : '', W * 0.8, y + H * 0.1) }
  })

  return (L, now, dt, k) => {
    const p1 = clamp01((k + 0.2) / 1), p2 = clamp01((k - 0.8) / 0.9), p3 = clamp01((k - 2.1) / 0.9), p4 = clamp01((k - 2.9) / 0.6)

    editor.show(now, L.code, (ctx, W, H) => {
      const u = H / 100, act = W * 0.035, side = W * 0.2, x0 = act + side, bar = u * 7
      ctx.fillStyle = '#0f1714'; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#0a110f'; ctx.fillRect(0, 0, act, H)
      for (let i = 0; i < 4; i++) rr(ctx, act * 0.28, u * (4 + i * 8), act * 0.44, act * 0.44, 4, i ? '#33423d' : INK.hi)
      ctx.fillStyle = '#121c19'; ctx.fillRect(act, 0, side, H)
      ctx.font = face(u * 2.8, 600); ctx.fillStyle = INK.dim; ctx.fillText('EXPLORER', act + W * 0.015, u * 5)
      FILES.forEach(([n, depth, on], i) => {
        const y = u * (12 + i * 5.4)
        if (on) { ctx.fillStyle = '#1f302b'; ctx.fillRect(act, y - u * 3.6, side, u * 5.2) }
        ctx.font = face(u * 3.1); ctx.fillStyle = on ? INK.text : depth < 2 && !n.includes('.') ? '#c9d6d0' : INK.dim
        ctx.fillText((n.includes('.') ? '' : '▾ ') + n, act + W * (0.015 + depth * 0.014), y)
      })
      ctx.fillStyle = '#0a110f'; ctx.fillRect(x0, 0, W - x0, bar)
      ;['picks.ts', 'forecast.ts'].forEach((t, i) => {
        const x = x0 + i * W * 0.11
        ctx.fillStyle = i ? '#0a110f' : '#0f1714'; ctx.fillRect(x, 0, W * 0.11, bar)
        if (!i) { ctx.fillStyle = INK.hi; ctx.fillRect(x, 0, W * 0.11, u * 0.5) }
        ctx.font = face(u * 3.1); ctx.fillStyle = i ? INK.dim : INK.text; ctx.fillText(t, x + W * 0.014, bar * 0.66)
      })
      const shown = code.slice(0, Math.floor(code.length * p1)).split('\n'), lh = u * 6.3
      ctx.font = `${Math.round(u * 3.7)}px Consolas, "Cascadia Mono", monospace`
      shown.forEach((line, i) => {
        const y = bar + u * 7 + i * lh
        ctx.fillStyle = '#4b5d56'; ctx.textAlign = 'right'; ctx.fillText(String(i + 1), x0 + W * 0.035, y); ctx.textAlign = 'left'
        let x = x0 + W * 0.05, prev = ''
        for (const t of line.match(/'[^']*'?|\w+|\s+|./g) ?? []) {
          ctx.fillStyle = KEYWORD.test(t) ? INK.hi : t[0] === "'" ? '#d9b66f' : /^\d/.test(t) ? '#e2a05a' : prev === '.' ? '#9fc3f0' : /^\w/.test(t) ? INK.text : '#7d918a'
          ctx.fillText(t, x, y); x += ctx.measureText(t).width; if (t.trim()) prev = t
        }
        if (i === shown.length - 1 && Math.floor(now / 500) % 2) { ctx.fillStyle = INK.hi; ctx.fillRect(x + 2, y - lh * 0.62, 3, lh * 0.75) }
      })
      CODE.forEach((l, i) => { ctx.fillStyle = i < shown.length ? '#2c3b36' : '#18221f'; ctx.fillRect(W * 0.94, bar + u * 2 + i * u * 1.6, Math.min(l.length, 44) * W * 0.0011, u * 0.9) })   // the minimap
      ctx.fillStyle = accentInk; ctx.fillRect(0, H - u * 4.6, W, u * 4.6)
      ctx.font = face(u * 2.8); ctx.fillStyle = '#ffffff'; ctx.fillText('⎇ main   ✓ 214 tests   TypeScript', W * 0.012, H - u * 1.4)
    })
    preview.show(now, L.code, (ctx, W, H) => {
      const u = H / 100, nav = W * 0.17, x0 = nav + W * 0.035
      ctx.fillStyle = '#f2f3ee'; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#14211d'; ctx.fillRect(0, 0, nav, H)
      rr(ctx, W * 0.025, u * 5, u * 6, u * 6, u * 1.2, INK.hi)
      ctx.font = face(u * 3.4, 600); ctx.fillStyle = INK.text; ctx.fillText('Yard Ops', W * 0.025 + u * 8, u * 9.6)
      ;['Planner', 'Stock', 'Pickers', 'Reports'].forEach((s, i) => {
        const y = u * (24 + i * 8.5)
        if (!i) rr(ctx, W * 0.012, y - u * 5, nav - W * 0.024, u * 7.5, u, '#24382f')
        ctx.font = face(u * 3.3, i ? 400 : 600); ctx.fillStyle = i ? INK.dim : INK.text; ctx.fillText(s, W * 0.035, y)
      })
      ctx.font = face(u * 5.4, 700); ctx.fillStyle = '#1b2422'; ctx.fillText('Pick planner', x0, u * 11)
      ctx.font = face(u * 3); ctx.fillStyle = '#6b7772'; ctx.fillText('Zone B  ·  next 8 hours  ·  live', x0, u * 16.5)
      const cw = (W - x0 - W * 0.035 - W * 0.04) / 3
      ;[['Open picks', '48'], ['Due within 1 h', '12'], ['Pickers on shift', '6']].forEach(([a, b], i) => {
        const x = x0 + i * (cw + W * 0.02)
        rr(ctx, x, u * 21, cw, u * 17, u * 1.5, '#ffffff')
        ctx.font = face(u * 2.8); ctx.fillStyle = '#6b7772'; ctx.fillText(a, x + u * 2.5, u * 27)
        ctx.font = face(u * 6, 700); ctx.fillStyle = i === 1 ? accentInk : '#1b2422'; ctx.fillText(b, x + u * 2.5, u * 35)
      })
      const tw = W - x0 - W * 0.035
      rr(ctx, x0, u * 42, tw, u * 52, u * 1.5, '#ffffff')
      ;['Location', 'Item', 'Qty', 'Due'].forEach((h, i) => { ctx.font = face(u * 2.7, 600); ctx.fillStyle = '#8a958f'; ctx.fillText(h.toUpperCase(), x0 + tw * [0.04, 0.28, 0.58, 0.74][i], u * 48.5) })
      PICKS.slice(0, Math.floor(p1 * PICKS.length + 0.001)).forEach(([loc, sku, qty, due], i) => {
        const y = u * (52 + i * 10)
        ctx.fillStyle = '#e8ebe5'; ctx.fillRect(x0 + tw * 0.03, y, tw * 0.94, 2)
        ctx.font = face(u * 3.3, 600); ctx.fillStyle = '#1b2422'
        ctx.fillText(loc, x0 + tw * 0.04, y + u * 6.5); ctx.fillText(sku, x0 + tw * 0.28, y + u * 6.5); ctx.fillText(String(qty), x0 + tw * 0.58, y + u * 6.5)
        ctx.font = face(u * 3); ctx.fillStyle = i ? '#6b7772' : '#b0602a'; ctx.fillText(due, x0 + tw * 0.74, y + u * 6.5)
      })
      if (p1 >= 1) { rr(ctx, W * 0.66, u * 3.5, W * 0.31, u * 8, u * 4, accentInk); ctx.font = face(u * 3, 600); ctx.fillStyle = '#ffffff'; ctx.fillText('✓  Deployed to staging', W * 0.685, u * 8.7) }
    })
    laptop.show(now, L.code, (ctx, W, H) => {
      const u = H / 100
      ctx.fillStyle = '#07110d'; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#16211d'; ctx.fillRect(0, 0, W, u * 9)
      ;['#e0625a', '#e2b23a', '#5fbf7a'].forEach((c, i) => rr(ctx, W * 0.03 + i * u * 5, u * 2.6, u * 3.6, u * 3.6, u * 1.8, c))
      ctx.font = `${Math.round(u * 6.2)}px Consolas, monospace`
      ;[['$ npm test', '#c9d6d0'], ['  ✓ ranks picks by due time', '#5fdc8a'], ['  ✓ skips SKUs with no stock', '#5fdc8a'], ['  ✓ forecast error under 10%', '#5fdc8a'], ['  214 passed · coverage 86%', '#c9d6d0'], ['$ npm run deploy -- staging', '#c9d6d0'], ['  live in 41 s', '#7fd1c5']]
        .slice(0, 1 + Math.floor(p1 * 6.99)).forEach(([s, c], i) => { ctx.fillStyle = c; ctx.fillText(s, W * 0.04, u * (19 + i * 11)) })
    })

    wall.show(now, L.model, (ctx, W, H) => {
      board(ctx, W, H, 'DEMAND MODEL  ·  ZONE B')
      kpi(ctx, 48, 110, 400, 150, 'Trained on', '14 months')
      kpi(ctx, 48, 290, 400, 150, 'Forecast error', `${Math.round(31 - 24 * p2)}%`, true)
      kpi(ctx, 48, 470, 400, 150, 'Horizon', 'Next 8 hours')
      const x0 = 500, x1 = W - 40, y0 = 110, y1 = H - 60, X = i => x0 + ((x1 - x0) * i) / 47, Y = v => y1 - (y1 - y0) * v
      ctx.fillStyle = INK.tile; ctx.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40)
      ctx.strokeStyle = '#3a4a45'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(X(36), y0); ctx.lineTo(X(36), y1); ctx.stroke(); ctx.setLineDash([])
      ctx.font = face(24); ctx.fillStyle = INK.dim; ctx.fillText('now', X(36) + 10, y0 + 24)
      ctx.lineWidth = 4; ctx.strokeStyle = '#6d7f78'; ctx.beginPath(); actual.slice(0, 37).forEach((v, i) => ctx.lineTo(X(i), Y(v))); ctx.stroke()
      ctx.lineWidth = 5; ctx.strokeStyle = INK.hi; ctx.beginPath(); actual.forEach((v, i) => ctx.lineTo(X(i), Y(v + (1 - p2) * wobble(i)))); ctx.stroke()
      ctx.font = face(26, 600); ctx.fillStyle = INK.hi; ctx.fillText('forecast', X(39), Y(actual[40]) - 30)
    })

    const done = Math.min(PICKS.length, Math.floor(p3 * 4.4))
    tablet.show(now, L.mobile, (ctx, W, H) => {
      ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H)
      ctx.font = face(H * 0.07, 600); ctx.fillStyle = INK.text; ctx.fillText('Picks · Zone B', W * 0.05, H * 0.12)
      ctx.font = face(H * 0.045); ctx.fillStyle = INK.dim; ctx.fillText(`${done} of ${PICKS.length} done · synced`, W * 0.62, H * 0.12)
      picks(ctx, W, H, done, H * 0.065)
    })
    phone.show(now, L.mobile, (ctx, W, H) => {
      ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H)
      ctx.font = face(W * 0.1, 600); ctx.fillStyle = INK.text; ctx.fillText('Picks', W * 0.08, H * 0.12)
      picks(ctx, W, H, done, W * 0.09)
    })

    // marker on the whiteboard: boxes first, then the lines that join them
    whiteboard.show(now, 1, (ctx, W, H) => {
      ctx.fillStyle = '#f7f7f3'; ctx.fillRect(0, 0, W, H)
      const n = p4 * (BOXES.length + 6), bw = W * 0.24, bh = H * 0.15
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.textAlign = 'center'
      BOXES.forEach(([s, x, y], i) => {
        if (n <= i) return
        ctx.strokeStyle = i === 3 ? accentInk : '#2a302e'; ctx.strokeRect(W * x - bw / 2, H * y - bh / 2, bw, bh)
        ctx.font = face(H * 0.055, 600); ctx.fillStyle = ctx.strokeStyle; ctx.fillText(s, W * x, H * y + H * 0.02)
      })
      ;[0, 1, 2, 4, 5, 6].forEach((b, j) => {
        if (n <= BOXES.length + j) return
        const [, x, y] = BOXES[b], down = y < 0.5
        ctx.strokeStyle = accentInk; ctx.beginPath()
        ctx.moveTo(W * x, H * (down ? y + 0.075 : y - 0.075)); ctx.lineTo(W * 0.5, H * (down ? 0.425 : 0.575)); ctx.stroke()
      })
      ctx.textAlign = 'left'
    })
  }
}

// Engineering & Consultancy: the site is scanned, the routes and zones are
// taped out, three candidate robots are trialled, and one is recommended.
const WINNER = [[3, 12.5, 4.8], [3.25, 6, 1.5], [3.7, -4, 1.5]]
function consultancy(scene, C, env) {
  const K = stage(scene, C, env), { M, std, part, block } = K, { G, amr } = robotKit(K), accent = '#' + C.A.getHexString()
  block(M.wall, [-4, 0, -9.65], [24, 6.5, 0.3])
  racking(K, { rows: [-6, -2], x0: -12, bays: 6 })

  // the survey: a laser scanner on a tripod, its sweep, and the points it collects
  const SX = -3, SZ = 1.2, up = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3, foot = v3([SX + Math.cos(a) * 0.45, 0, SZ + Math.sin(a) * 0.45]), head = v3([SX, 1.4, SZ])
    const leg = part(new THREE.CylinderGeometry(0.015, 0.015, foot.distanceTo(head), 8), M.dark, foot.clone().lerp(head, 0.5).toArray())
    leg.quaternion.setFromUnitVectors(up, head.clone().sub(foot).normalize())
  }
  const scanHead = new THREE.Group(); scanHead.position.set(SX, 1.45, SZ); scene.add(scanHead)
  part(new THREE.BoxGeometry(0.22, 0.28, 0.18), M.shell, [0, 0.14, 0], scanHead); part(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), M.glass, [0, 0.33, 0], scanHead)
  const survey = new THREE.Group(); scene.add(survey)
  const fan = new THREE.Mesh(new THREE.CircleGeometry(7, 32, -0.5, 1), keep(new THREE.MeshBasicMaterial({ color: C.A, side: THREE.DoubleSide, depthWrite: false }), 0.14))
  fan.position.y = 0.3; scanHead.add(fan)
  const pts = []
  for (let i = 0; i < 2600; i++) {   // the rack face, the floor and the far wall, as a scanner would see them
    const s = rnd(i * 3 + 1), t = rnd(i * 3 + 2), w = rnd(i * 3 + 3)
    if (w < 0.55) pts.push([-12 + s * 16.2, t * 4.3, -1.5 + 0.08 * rnd(i)])
    else if (w < 0.9) { const a = s * Math.PI * 2, r = 1 + t * 8; pts.push([SX + Math.cos(a) * r, 0.02, SZ + Math.sin(a) * r * 0.6]) }
    else pts.push([4.6 + s * 0.2, t * 4.3, -6.5 + rnd(i + 9) * 5])
  }
  pts.sort((a, b) => Math.atan2(a[2] - SZ, a[0] - SX) - Math.atan2(b[2] - SZ, b[0] - SX))   // revealed in sweep order
  const cloudGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3))
  survey.add(new THREE.Points(cloudGeo, keep(new THREE.PointsMaterial({ color: C.A, size: 2.5, sizeAttenuation: false }), 0.9)))
  survey.add(dimension([-12, 0.05, -0.2], [4.2, 0.05, -0.2], [0, 0, 0.3], mat(C.A)))
  sign(survey, '16.2 m', [-3.9, 0.012, 0.25], { w: 1.6, floor: true, ink: accent })

  // the plan, taped onto the floor as it is drawn: the robot route and a charging zone
  const arch = new THREE.Group(); scene.add(arch)
  const planMat = keep(new THREE.MeshBasicMaterial({ color: C.A }), 1)
  const route = tape(K, arch, [[-13, -4], [6, -4], [6, 1.5], [-13, 1.5]], planMat, { closed: true, dash: 0.6, gap: 0.3 })
  const zone = tape(K, arch, [[-2.5, 3], [1.5, 3], [1.5, 5.5], [-2.5, 5.5]], planMat, { closed: true, dash: 0.3, gap: 0.2 })
  const zoneFill = block(keep(new THREE.MeshBasicMaterial({ color: C.A, depthWrite: false }), 0.15), [-0.5, 0.003, 4.25], [4, 0.005, 2.5], arch)
  zoneFill.castShadow = false
  sign(arch, 'AMR ROUTE', [-9, 0.012, 0.8], { w: 3.2, floor: true, ink: accent }); sign(arch, 'CHARGING', [-0.5, 0.012, 4.25], { w: 2.6, floor: true, ink: accent })
  const routeCount = route.count, zoneCount = zone.count

  // the trial: three candidates on test lanes, and the business case on a board
  const trial = new THREE.Group(); scene.add(trial)
  const LANES = [10, 12.5, 15], SPEED = [0.032, 0.042, 0.027], RATE = [82, 104, 71]
  const laneLines = []
  for (const x of LANES) for (const dx of [-1, 1]) laneLines.push([x + dx, 0.005, -1, 0.08, 0.01, 11])
  scene.add(instances(K.unit, M.tape, laneLines))
  const AMBER = new THREE.Color(0xe2b23a), GREY = new THREE.Color(0x8a8f8c), beacon = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0xe2b23a }))
  const shells = [M.shell, std(0xdbe3ec, 0.4, 0, 0.6), std(0xeee5cc, 0.4, 0, 0.6)]
  const loops = LANES.map(x => path([[x - 0.45, 0.003, 4.5], [x - 0.45, 0.003, -6], [x + 0.45, 0.003, -6], [x + 0.45, 0.003, 4.5]], true))
  const post = keep(std(0x9aa09d, 0.4, 0.6), 1)
  const bots = LANES.map((x, i) => {
    const g = amr(scene, { load: i === 0, shell: shells[i], beacon: beacon[i] })
    if (i === 1) { block(shells[1], [0, 0.47, -0.08], [0.6, 0.85, 0.6], g); part(G.tote, M.tote, [0, 1.48, -0.08], g) }
    // a board at the head of each test lane, turned to the viewing side like the easel
    const ry = Math.atan2(4 - x, 13 - 5.4)
    sign(trial, `${'ABC'[i]} · ${RATE[i]} PICKS/H`, [x, 1.5, 5.4], { w: 1.8, ry, plate: '#f1f0ea' })
    block(post, [x - 0.04 * Math.sin(ry), 0, 5.4 - 0.04 * Math.cos(ry)], [0.05, 1.3, 0.05], trial)
    g.userData = { t: i * 0.2 }
    return g
  })
  for (const x of [-0.9, 0.9]) block(M.metal, [7.8 + x * 0.9, 0, 4.2 + x * 0.4], [0.05, 1.2, 0.05])   // the easel, turned to the camera
  const easel = display(K, scene, [2.4, 1.5], [7.8, 1.85, 4.2], -0.41, 1024)
  const PAYBACK = [24, 19, 31]

  const trialPos = new THREE.Vector3()
  return (L, now, dt, k) => {
    fadeGroup(survey, L.survey)
    scanHead.rotation.y = now / 700; fadeGroup(fan, L.survey)
    cloudGeo.setDrawRange(0, Math.floor(pts.length * clamp01((k + 0.3) / 0.9)))
    fadeGroup(arch, L.arch)
    const drawn = clamp01((k - 0.75) / 0.6)
    route.count = Math.ceil(routeCount * drawn); zone.count = Math.ceil(zoneCount * clamp01((k - 1.15) / 0.3)); zoneFill.visible = k > 1.4 && L.arch > 0.01

    fadeGroup(trial, L.trial * (1 - L.decide))
    bots.forEach((g, i) => {
      g.userData.t += dt * SPEED[i]
      ride(g, loops[i], g.userData.t)
      beacon[i].color.lerpColors(AMBER, i === 1 ? C.A : GREY, L.decide)
    })
    // the chosen one leaves its lane and joins the taped route
    const w = bots[1], b = ease(clamp01((k - 2.75) / 0.25)), r = along(WINNER, k)
    trialPos.copy(w.position)
    w.position.set(lerp(trialPos.x, r.x, b), 0, lerp(trialPos.z, r.z, b)); w.rotation.y = turnTo(w.rotation.y, r.heading, b)
    if (b > 0) w.userData.t -= dt * SPEED[1] * b   // stop the lane loop while it drives off

    easel.show(now, L.trial, (ctx, W, H) => {
      ctx.fillStyle = '#f7f6f1'; ctx.fillRect(0, 0, W, H)
      ctx.font = face(H * 0.07, 600); ctx.fillStyle = '#212a27'; ctx.fillText('Payback, months', W * 0.05, H * 0.12)
      const x0 = W * 0.08, x1 = W * 0.95, y0 = H * 0.86, yz = H * 0.55, mx = 36
      ctx.strokeStyle = '#bfc7bf'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, yz); ctx.lineTo(x1, yz); ctx.moveTo(x0, H * 0.2); ctx.lineTo(x0, y0); ctx.stroke()
      PAYBACK.forEach((m, i) => {
        const on = L.decide < 0.5 || i === 1
        ctx.strokeStyle = on ? (i === 1 && L.decide > 0.5 ? accent : ['#5c6862', '#3f4d47', '#865613'][i]) : '#d9dcd4'; ctx.lineWidth = i === 1 && L.decide > 0.5 ? 9 : 5
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + ((x1 - x0) * m) / mx, yz); ctx.lineTo(x1, yz - ((yz - H * 0.22) * (mx - m)) / mx); ctx.stroke()
        ctx.font = face(H * 0.055, 600); ctx.fillStyle = ctx.strokeStyle; ctx.fillText(`${'ABC'[i]} · ${m}`, x0 + ((x1 - x0) * m) / mx - 30, yz + H * 0.09)
      })
      if (L.decide > 0.5) { ctx.font = face(H * 0.065, 600); ctx.fillStyle = accent; ctx.fillText('Recommended: B, payback in 19 months', W * 0.05, H * 0.97) }
    })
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
  const C = { A: token('--accent'), BG: token('--bg') }
  const renderer = new THREE.WebGLRenderer({ antialias: false })   // the composer's target is multisampled; the canvas only gets one full-screen quad
  const dense = Math.min(devicePixelRatio, 2)   // the screen's own sharpness; the adaptive scale below backs off from it when frames run slow
  renderer.setPixelRatio(dense)
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = EXPOSURE
  // the clear and the fog are tone mapped with everything else, so they are fed the colour AgX turns into the page background
  const back = new THREE.Color(...unAgx(C.BG.toArray(), EXPOSURE))
  renderer.setClearColor(back)
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(back, 34, 90)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200)
  const update = WORLDS[script](scene, C, { renderer })
  // blocks on the floor never move, so all their baked shade can be one mesh: one draw call, not two per block
  // (the robots' shade sits under a group, not a block, and travels with them)
  scene.updateMatrixWorld()
  const baked = []; scene.traverse(o => o.material === shadeMat && o.parent.isMesh && baked.push(o))
  if (baked.length) {
    scene.add(new THREE.Mesh(mergeGeometries(baked.map(o => o.geometry.applyMatrix4(o.matrixWorld))), shadeMat))
    baked.forEach(o => o.removeFromParent())
  }

  // half-float so the HDR fog survives until OutputPass; multisampled, since composer targets skip the canvas's antialias
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
  // no GTAO: it re-renders the scene for normals and held an Iris Xe at 15 fps, even at half resolution
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(new OutputPass())

  // framing: the scene sits right of the text on wide screens, above it on narrow ones
  let wide = true
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); composer.setSize(w, h)
    camera.aspect = w / h; wide = w > 900
    if (wide) camera.setViewOffset(w * 1.4, h, 0, 0, w, h)
    else camera.setViewOffset(w, h * 1.2, 0, h * 0.2, w, h)
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  // compile every layer's shaders and upload its textures now (compile walks hidden layers too),
  // not on the frame that first reveals them: that was a 50-150 ms hitch mid-scroll
  scene.traverse(o => o.material?.map && renderer.initTexture(o.material.map))
  renderer.compileAsync(scene, camera)

  let target = -0.5, k = -0.5, raf = 0, last = performance.now()
  // adaptive render scale: when frames run slow, render fewer pixels and let CSS stretch the canvas,
  // in 15% steps but never below one pixel per CSS pixel, where text and edges start to blur
  const SCALES = [dense]; while (SCALES.at(-1) * 0.85 >= 1) SCALES.push(SCALES.at(-1) * 0.85)
  let level = 0, top = 0, rose = false, gap = 1000 / 60, settled = last + 1000   // first second is shader and font loading
  const pos = new THREE.Vector3(), look = new THREE.Vector3()
  function frame(now) {
    const ms = now - last
    if (ms > 0) gap += (Math.min(ms, 100) - gap) * 0.05   // ~20-frame average; clamped so one tab switch or load gap can't trip it alone
    // down after 1 s of dropped frames, back up after 3 s at full rate (a heavy moment passes);
    // a level that has to be left within 5 s of climbing back into it is off limits, so a borderline scene can't flicker
    const next = gap > 20 && now - settled > 1000 ? Math.min(level + 1, SCALES.length - 1)
      : gap < 17.5 && now - settled > 3000 ? Math.max(level - 1, top) : level
    if (next !== level) {
      if (next > level && rose && now - settled < 5000) top = next
      rose = next < level; level = next; renderer.setPixelRatio(SCALES[level]); composer.setPixelRatio(SCALES[level])
      gap = 1000 / 60; settled = now
    }
    const dt = Math.min(Math.max(ms / 1000, 0), 0.05); last = now   // rAF stamps can predate `last`
    k += (target - k) * (1 - Math.exp(-dt * 12))   // a touch of inertia, short enough not to trail the scrollbar
    const st = storyAt(script, k)
    pos.set(...st.pos); look.set(...st.look)
    if (!wide) pos.sub(look).multiplyScalar(1.8).add(look)   // narrow screens need more distance
    // fog follows the shot, never closing in on close-ups; it starts past the subject because
    // its HDR colour (see back) whitens a surface far faster than its linear fraction suggests
    const dist = pos.distanceTo(look); scene.fog.near = Math.max(dist * 1.2, 12); scene.fog.far = Math.max(dist * 2.6, 36)
    camera.position.copy(pos); camera.lookAt(look)
    update(st.layers, now, dt, k)
    composer.render(dt)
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
      composer.dispose(); renderer.dispose(); canvas.remove()
    },
  }
}
