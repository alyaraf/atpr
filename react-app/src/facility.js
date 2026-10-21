import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* The home page's scroll story: a solid, lit 3D warehouse driven by a camera script.
   Everything is built from primitives, so there are no model files to load.
   It follows one robot's job through its four chapters, moved by scroll
   rather than by a clock.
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
    wall: worn(std(0xe4e0d4, 0.95), [16, 3]), tape: std(0xd3a83f, 0.75), upright: std(0x3a5266, 0.55, 0.35), beam: std(0xbd6a32, 0.55, 0.25),
    card: std(0xffffff, 0.9), carton: std(0xb8956b, 0.9), wood: std(0xa5845c, 0.85),
    shell: std(0xe4e5df, 0.3, 0, 0.6),   // glossy paint; a clearcoat's second highlight cost more than it showed
    dark: std(0x2a302e, 0.6), metal: std(0x9aa09d, 0.4, 0.6), glass: std(0x1d2624, 0.1, 0.3, 1.2), tote: std(0x3d5f82, 0.5),
    bench: std(0xc2c5bf, 0.6, 0.2), bay: std(C.A, 0.8), glow: new THREE.MeshBasicMaterial({ color: C.A.clone().multiplyScalar(SCREEN) }),
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0bf, 0.9))
  const sun = new THREE.DirectionalLight(0xfff3df, 2.4)
  sun.position.set(14, 26, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)   // 4096 cost an Iris Xe its full-resolution frame rate
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 24, bottom: -24, far: 80 }); sun.shadow.normalBias = 0.03
  scene.add(sun)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), worn(std(0xd6d3ca, 0.6, 0, 0.5), [40, 40]))   // sealed concrete: a soft sheen, broken up by the wear map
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
  const W = px, H = Math.round((px * h) / w), cv = paper(W, H), ctx = cv?.getContext('2d')   // 1.5x made each 5 Hz upload a frame drop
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

export const WORLDS = { home }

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
    // the floors are 22 m+ off on the close-ups, so the racks beside the subject stay clear rather than milky
    const dist = pos.distanceTo(look); scene.fog.near = Math.max(dist * 1.2, 22); scene.fog.far = Math.max(dist * 2.6, 56)
    // a slow handheld drift, a few cm on the close-ups, so a held shot breathes instead of freezing
    pos.x += dist * 0.004 * Math.sin(now / 2300); pos.y += dist * 0.003 * Math.sin(now / 3100)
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
