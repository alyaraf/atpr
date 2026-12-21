import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/* The robotics page's scroll story: a warehouse modelled and lit in Blender
   (scripts/bake-home.py). Its light is path traced once and baked into a lightmap,
   so a frame costs the GPU a texture lookup per pixel instead of shadow maps and
   lights. Everything that moves is built here. It follows one robot's job through
   four chapters, moved by scroll rather than by a clock.
   k runs from -0.5 (section entering) to n + 0.5 (section gone);
   chapter i is centred at k = i + 0.5. */

// Each chapter: a camera shot [position, look-at] and the world's layers drawn
// in it. Layer names belong to the world of the same key in WORLDS below. Phones
// pull each shot back 1.8x to fit their narrow frame, or use the chapter's own `narrow` shot.
export const SCRIPTS = {
  home: [   // one robot's job, followed through the four services
    { shot: [[-3.4, 2.3, -3.2], [-8.4, 0.6, -4.8]], narrow: [[2, 3.4, -3.7], [-8.15, 0.5, -4.4]], on: 'task' },   // AMR-07 fetches a tote; phones look straight down the aisle, where pulling back put a rack end in front of the lens
    { shot: [[12.8, 3, -3.4], [9.2, 0.7, -8.4]], on: 'task power' },                // it docks to charge
    { shot: [[2.5, 3.6, 3.2], [2.5, 3.5, -9.5]], on: 'task power data' },          // the live view of it all
    { shot: [[14, 34, 36], [16, 0, -1]], on: 'task power data plan' },              // phase two, planned
  ],
}
const clamp01 = v => Math.min(1, Math.max(0, v))
const ease = t => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a * (1 - t) + b * t   // exact at both ends

// Pure, so it is testable without WebGL. Each chapter's shot and layers hold
// through its middle and blend to the next in the margins. The camera never
// stops at the edges: it glides down into the first shot as the section
// arrives and rises out of the last as it leaves, so pinning isn't a jolt.
const shotOf = (s, narrow) => !narrow ? s.shot : s.narrow ?? [s.shot[1].map((v, j) => v + (s.shot[0][j] - v) * 1.8), s.shot[1]]
export function storyAt(script, k, narrow = false) {
  const steps = SCRIPTS[script], n = steps.length
  const u = Math.min(Math.max(k - 0.5, 0), n - 1)
  const i = Math.min(Math.floor(u), n - 2)
  const t = ease(clamp01((u - i - 0.25) / 0.5)), enter = ease(clamp01(k + 0.5))
  const pull = ease(clamp01(0.5 - k)) + ease(clamp01(k - n + 0.5))   // 1 at either edge, 0 once pinned
  const a = steps[i], b = steps[i + 1]
  const mix = (x, y) => x.map((v, j) => lerp(v, y[j], t))
  const has = (s, L) => (s.on.split(' ').includes(L) ? 1 : 0)
  const names = [...new Set(steps.flatMap(s => s.on.split(' ')))]
  const A = shotOf(a, narrow), B = shotOf(b, narrow), look = mix(A[1], B[1])
  const pos = mix(A[0], B[0]).map((v, j) => !pull ? v : look[j] + (v - look[j]) * (1 + 0.5 * pull) + (j === 1 ? 4 * pull : 0))
  return {
    chapter: Math.min(Math.max(Math.floor(k), 0), n - 1),
    pos, look,
    layers: Object.fromEntries(names.map(L => [L, enter * lerp(has(a, L), has(b, L), t)])),
  }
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
// canvases exist only in the browser; the tests build worlds without them
const paper = (w, h) => (typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }))
const face = (size, weight = 400) => `${weight} ${Math.round(size)}px "Segoe UI", sans-serif`
const INK = { bg: '#0a111e', tile: '#121d30', dim: '#a9bdd6', text: '#fbfaf3', hi: '#7db7e8', warn: '#e2b23a' }
const EXPOSURE = 1.5
// three's AgX leaves out its look, which left the hall grey and flat: this adds Blender's Punchy look, deeper
// shadows and fuller colour. The line it replaces is gone once it's in, so a hot reload can't apply it twice.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('color = AgXOutsetMatrix * color;',
  'color = AgXOutsetMatrix * mix( vec3( dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ) ), pow( color, vec3( 1.35 ) ), 1.4 );')
const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)   // scaled into every block; sits on its base
function instances(geo, m, list) {   // list of [x, y, z, sx, sy, sz]
  const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D()
  list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix) })
  return im
}

// a live screen, facing +z: dark glass that reflects the hall, with the picture added over it
// as it comes on, repainted at 4 Hz while lit; its bezel is in the baked set
function display(parent, [w, h], p) {
  const W = 1280, H = Math.round((W * h) / w), cv = paper(W, H), ctx = cv?.getContext('2d')
  const tex = cv ? new THREE.CanvasTexture(cv) : null
  if (tex) tex.anisotropy = 8   // seen at an angle; keep its text crisp
  const plane = new THREE.PlaneGeometry(w, h)
  const glass = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ color: 0x0b0e0e, roughness: 0.12, envMapIntensity: 0.6 }))
  const lit = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }))
  // The picture stays plain RGBA and is decoded from sRGB in the shader, as three does for video: re-uploaded
  // into an sRGB texture four times a second, it sent Chrome down a slow copy that dropped a frame each time.
  lit.material.defines = { DECODE_VIDEO_TEXTURE: '' }
  glass.position.set(...p); lit.position.set(p[0], p[1], p[2] + 0.002); parent.add(glass, lit)   // exact colours: the picture isn't tone mapped
  let last = -1e9
  return {
    show(now, on, paint) {
      lit.material.color.setScalar(on); lit.visible = on > 0.01
      glass.material.envMapIntensity = 0.6 * (1 - 0.85 * on)   // a lit screen outshines what it reflects
      if (ctx && lit.visible && now - last > 250) { last = now; paint(ctx, W, H); tex.needsUpdate = true }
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

// paint on the ground: always 4:1, w wide; the text shrinks to fit
function sign(parent, text, p, { w = 2, ink = '#20262a' } = {}) {
  const c = paper(1024, 256), map = c && new THREE.CanvasTexture(c)
  if (map) map.colorSpace = THREE.SRGBColorSpace
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), keep(new THREE.MeshBasicMaterial({ map, depthWrite: false }), 1))
  o.position.set(...p); o.rotation.x = -Math.PI / 2; o.renderOrder = 1
  if (c) {
    const g = c.getContext('2d')
    g.font = face(150, 700); g.font = face(150 * Math.min(1, 940 / g.measureText(text).width), 700)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(text, 512, 136)
  }
  parent.add(o)
  return o
}

// floor tape along an axis-aligned polyline, as instances in path order so a
// plan can be "drawn" by raising .count
function tape(parent, pts, m, { closed = false, width = 0.12, dash = 0.8, gap = 0.5 } = {}) {
  const list = [], P = closed ? [...pts, pts[0]] : pts
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), along = ax === bx
    for (let d = 0; d < len - 0.01; d += dash + gap) {
      const s = Math.min(dash, len - d), t = (d + s / 2) / len
      list.push([lerp(ax, bx, t), 0.004, lerp(az, bz, t), along ? width : s, 0.01, along ? s : width])
    }
  }
  const im = instances(unit, m, list); parent.add(im)
  return im
}

// a soft shadow to stand a moving thing on the baked floor: dark under it, gone 0.3 m out
let blobImage = null
function blob(sx, sz) {
  if (!blobImage && (blobImage = paper(128, 128))) {
    const g = blobImage.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.55, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  }
  const map = blobImage && new THREE.CanvasTexture(blobImage)
  const o = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  o.rotation.x = -Math.PI / 2; o.position.y = 0.006; o.renderOrder = 1
  return o
}

/* ---------- worlds: build(scene, colours) => update(layers, now, dt, k) ---------- */

// Home: one robot's job through the baked warehouse. Scroll drives AMR-07 down
// aisle B to its tote, to the pick station, then into charging bay 2.
const ROUTE = [[-0.5, 0, -4], [0.3, -8.15, -4], [0.6, -8.15, -4], [0.95, 1.6, -4], [1.05, 1.6, -4], [1.3, 9, -4.4], [1.45, 9, -8.2]]
export const routeAt = k => along(ROUTE, k)
const ROWS = [-6, -2, 2, 6], X0 = -17.6   // the racking's rows and first upright, as bake-home.py builds them
const HALL = { x0: -21, x1: 17, z0: -9.5, z1: 10.5, h: 9.5 }   // the building's inside faces, likewise

function home(scene, C) {
  // painted steel and moulded plastic, lit by the baked hall itself (mountFacility captures it)
  const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
  const M = {
    shell: std(0xe9eae5, 0.28), dark: std(0x2a2f2f, 0.55), deck: std(0x3c4241, 0.85), metal: std(0xb9bebd, 0.35, 0.8),
    tote: std(0x31608c, 0.42), toteIn: std(0x1d3a55, 0.7), stop: std(0xc8372f, 0.35),
    glow: new THREE.MeshBasicMaterial({ color: C.A.clone().multiplyScalar(2.4), toneMapped: false }),
  }
  const G = {
    body: new RoundedBoxGeometry(0.95, 0.3, 1.25, 4, 0.07), skirt: new RoundedBoxGeometry(0.97, 0.13, 1.27, 3, 0.05),
    deck: new RoundedBoxGeometry(0.78, 0.03, 0.98, 2, 0.012), strip: new THREE.BoxGeometry(0.56, 0.028, 0.012),
    side: new THREE.BoxGeometry(0.012, 0.028, 0.5), lidar: new THREE.CylinderGeometry(0.07, 0.08, 0.08, 28),
    cap: new THREE.CylinderGeometry(0.055, 0.07, 0.035, 28), stop: new THREE.CylinderGeometry(0.032, 0.032, 0.035, 20),
    tote: new RoundedBoxGeometry(0.6, 0.32, 0.42, 3, 0.035), toteIn: new THREE.PlaneGeometry(0.53, 0.35),
  }
  const part = (geo, m, [x, y, z], parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o }
  // an AMR: white shell on a dark bumper, lift deck on top, light strip and lidar at the front (+z)
  const amr = (parent, load = false) => {
    const g = new THREE.Group()
    g.add(blob(1.55, 1.85))
    part(G.skirt, M.dark, [0, 0.085, 0], g); part(G.body, M.shell, [0, 0.27, 0], g); part(G.deck, M.deck, [0, 0.43, -0.06], g)
    part(G.strip, M.glow, [0, 0.27, 0.632], g)
    for (const x of [-0.481, 0.481]) part(G.side, M.glow, [x, 0.27, 0.34], g)
    part(G.lidar, M.dark, [0, 0.46, 0.5], g); part(G.cap, M.metal, [0, 0.517, 0.5], g)
    part(G.stop, M.stop, [-0.36, 0.432, -0.52], g)
    if (load) tote(g, [0, 0.605, -0.06])
    parent.add(g); return g
  }
  const tote = (parent, p) => {   // a stacking tote: the rim, and the dark inside seen from above
    const g = new THREE.Group(); g.position.set(...p)
    part(G.tote, M.tote, [0, 0, 0], g)
    const inside = part(G.toteIn, M.toteIn, [0, 0.161, 0], g); inside.rotation.x = -Math.PI / 2
    parent.add(g); return g
  }

  const chargers = [7, 9, 11, 13].map(x => ({
    led: part(new THREE.BoxGeometry(0.4, 0.05, 0.02), M.glow.clone(), [x, 1.38, -9.21], scene),
    bar: part(unit, M.glow, [x + 0.22, 0.7, -9.21], scene),
  }))
  chargers.forEach(c => c.bar.scale.set(0.08, 0.5, 0.02))

  const hero = amr(scene), load = tote(scene, [0, 0, 0])
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.97, 64), keep(new THREE.MeshBasicMaterial({ color: C.A, depthWrite: false }), 0.9))
  marker.rotation.x = -Math.PI / 2; marker.renderOrder = 2; scene.add(marker)
  for (const x of [11, 13]) { const r = amr(scene, x === 11); r.position.set(x, 0, -8.2); r.rotation.y = Math.PI }   // already charging
  const loops = [[[-18.6, 0.003, 0], [0.4, 0.003, 0], [0.4, 0.003, 4], [-18.6, 0.003, 4]], [[3.5, 0.003, -2], [14.5, 0.003, -2], [14.5, 0.003, 6], [3.5, 0.003, 6]]].map(p => path(p, true))
  const fleet = [0, 1, 2, 3, 4].map(n => Object.assign(amr(scene, n % 2 === 0), { userData: { loop: loops[n < 3 ? 0 : 1], t: n * 0.31, speed: n < 3 ? 0.012 : 0.02 } }))

  // the live view: a wall display drawn from the scene's own state
  const screen = display(scene, [6.4, 3.6], [2.5, 3.6, -9.44])
  const mapX = x => 600 + ((x + 19) / 48) * 640, mapZ = z => 130 + ((z + 10) / 18) * 540
  const paint = (now, status, L) => (ctx, W, H) => {
    board(ctx, W, H, 'Site overview  ·  live')
    ;[['Orders this hour', String(1240 + (Math.floor(now / 4000) % 40))], ['Robots available', '7 of 8'],
      ['Site load', `${212 + Math.round(6 * Math.sin(now / 1300))} / 250 kW`], ['AMR-07', status]]
      .forEach(([label, value], i) => kpi(ctx, 48, 110 + i * 140, 500, 120, label, value, i === 3))
    ctx.fillStyle = INK.tile; ctx.fillRect(590, 110, 650, 580)
    ctx.fillStyle = '#263a58'
    for (const z of ROWS) ctx.fillRect(mapX(X0), mapZ(z - 0.5), mapX(-1.4) - mapX(X0), mapZ(z + 0.5) - mapZ(z - 0.5))
    if (L.plan > 0.01) {
      ctx.setLineDash([10, 8]); ctx.strokeStyle = `rgba(125,183,232,${L.plan})`; ctx.lineWidth = 3
      ctx.strokeRect(mapX(17.5), mapZ(-9), mapX(28) - mapX(17.5), mapZ(7) - mapZ(-9)); ctx.setLineDash([])
    }
    ctx.fillStyle = INK.text
    for (const p of [...fleet.map(r => r.position), { x: 11, z: -8.2 }, { x: 13, z: -8.2 }]) { ctx.beginPath(); ctx.arc(mapX(p.x), mapZ(p.z), 8, 0, 7); ctx.fill() }
    ctx.fillStyle = INK.hi; ctx.strokeStyle = INK.hi; ctx.lineWidth = 3
    const hx = mapX(hero.position.x), hz = mapZ(hero.position.z)
    ctx.beginPath(); ctx.arc(hx, hz, 10, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(hx, hz, 20 + 4 * Math.sin(now / 300), 0, 7); ctx.stroke()
  }

  // phase two: the extension, taped out in the yard beside the building and ghosted in before it is built
  const plan = new THREE.Group(); scene.add(plan)
  tape(plan, [[17.5, -9], [28, -9], [28, 7], [17.5, 7]], keep(new THREE.MeshBasicMaterial({ color: C.A }), 1), { closed: true })
  const ghostMat = keep(new THREE.MeshBasicMaterial({ color: C.A, depthWrite: false }), 0.14), ghostEdge = mat(C.A, 0.8)
  for (const z of [-5, -1, 3]) {
    const g = new THREE.Mesh(unit, ghostMat); g.scale.set(8.6, 5.2, 1.1); g.position.set(22.75, 0, z)
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.6, 5.2, 1.1)), ghostEdge); e.position.set(22.75, 2.6, z)
    plan.add(g, e)
  }
  plan.add(dimension([17.5, 0.05, 8.2], [28, 0.05, 8.2], [0, 0, 0.4], mat(C.A)), dimension([29.2, 0.05, -9], [29.2, 0.05, 7], [0.4, 0, 0], mat(C.A)))
  sign(plan, 'Phase 2 · planned', [22.75, 0.012, 5.6], { w: 7, ink: '#' + C.A.getHexString() })   // sprayed inside the taped outline

  const shelfSpot = new THREE.Vector3(-8.15, 0.68, -5.25), benchSpot = new THREE.Vector3(1.6, 1.08, -5.25), top = new THREE.Vector3()
  return (L, now, dt, k) => {
    const r = routeAt(k)
    hero.position.set(r.x, 0, r.z); hero.rotation.y = r.heading
    top.set(r.x, 0.605, r.z)   // on the lift deck
    if (k < 0.3) load.position.copy(shelfSpot)
    else if (k < 0.5) { const t = ease((k - 0.3) / 0.2); load.position.lerpVectors(shelfSpot, top, t); load.position.y += 0.3 * Math.sin(Math.PI * t) }   // seated before the chapter holds
    else if (k < 0.95) load.position.copy(top)
    else if (k < 1.05) { const t = ease((k - 0.95) / 0.1); load.position.lerpVectors(top, benchSpot, t); load.position.y += 0.3 * Math.sin(Math.PI * t) }
    else load.position.copy(benchSpot)
    load.rotation.y = k < 0.3 || k > 1.05 ? 0 : hero.rotation.y
    marker.position.set(r.x, 0.008, r.z); marker.material.opacity = 0.9 * L.task * (0.75 + 0.25 * Math.sin(now / 400))
    marker.visible = L.task > 0.005

    for (const b of fleet) { b.userData.t += b.userData.speed * dt; ride(b, b.userData.loop, b.userData.t) }
    const charge = k < 1.45 ? 0.18 : Math.min(0.8, 0.18 + (k - 1.45) * 0.31)
    chargers.forEach(({ led, bar }, i) => {
      const level = [0, charge, 0.55, 0.85][i], live = i > 0
      bar.scale.y = 0.02 + 0.5 * level
      led.material.color.copy(M.glow.color).multiplyScalar(live ? 0.5 + 0.5 * L.power * (i === 1 ? 0.6 + 0.4 * Math.sin(now / 350) : 1) : 0.15)
    })
    const status = k < 0.6 ? 'Fetching tote' : k < 1.05 ? 'To pick station' : k < 1.45 ? 'Going to charge' : `Charging ${Math.round(charge * 100)}%`
    screen.show(now, L.data, paint(now, status, L))
    fadeGroup(plan, L.plan)
  }
}

export const WORLDS = { home }

/* ---------- the baked set: its materials, reflections and cutaway ---------- */

const SET = new URL('./assets/home.glb', import.meta.url).href
const LIGHT = new URL('./assets/home-light.webp', import.meta.url).href

// Everything baked is unlit: albedo times the lightmap. The floor alone also takes a
// reflection, from a cube map of the hall projected onto the hall's own box, so the
// skylights sit where they should in it rather than sliding with the camera.
function floorMaterial(src, base, env, probe) {
  const m = new THREE.MeshStandardMaterial({ ...base, roughness: 0.28, metalness: 0, envMap: env })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { boxMin: { value: new THREE.Vector3(HALL.x0, 0, HALL.z0) }, boxMax: { value: new THREE.Vector3(HALL.x1, HALL.h, HALL.z1) }, probe: { value: probe } })
    s.vertexShader = 'varying vec3 vWorld;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorld = worldPosition.xyz;')
    s.fragmentShader = 'varying vec3 vWorld;\nuniform vec3 boxMin, boxMax, probe;\n' + s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
        'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
        `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
        { vec3 a = ( boxMax - vWorld ) / reflectVec, b = ( boxMin - vWorld ) / reflectVec, f = max( a, b );
          reflectVec = vWorld + reflectVec * min( min( f.x, f.y ), f.z ) - probe; }`))
      // the lightmap is the floor's diffuse light already; the cube map would count it twice
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', ''))
  }
  m.name = src.name
  return m
}

async function loadSet(renderer) {
  // the 2048 px lightmap decodes off the main thread as an ImageBitmap; as an <img> it decoded on its first draw and
  // froze the page for ~0.2 s. Safari keeps the <img>: its createImageBitmap is unreliable, so GLTFLoader skips it there too
  const safari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
  const lightmap = safari ? new THREE.TextureLoader().loadAsync(LIGHT) : new THREE.ImageBitmapLoader().loadAsync(LIGHT).then(b => new THREE.Texture(b))
  const [gltf, light] = await Promise.all([new GLTFLoader().loadAsync(SET), lightmap])
  const set = gltf.scene, scale = set.getObjectByName('lightmap').userData.scale
  Object.assign(light, { channel: 1, flipY: false, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, needsUpdate: true })   // no mips: they'd bleed neighbouring islands together
  const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4), groups = {}, floors = []   // 8 cost an Iris Xe ~0.8 ms a frame more, for little
  set.traverse(o => {
    if (!o.isMesh) return
    const src = o.material, name = src.name
    if (src.map) src.map.anisotropy = aniso   // floors and walls are seen at a grazing angle
    // ponytail: bay paint takes the accent here, so a colour change needs no 20-minute re-bake (the lightmap keeps a trace of the old bounce)
    const base = { map: src.map, color: name === 'bay' ? new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()) : src.color, lightMap: light, lightMapIntensity: Math.PI * scale }
    // lamps at the radiance of the bake's area lights (110 W over 1.3 x 0.22 m): white on screen either way, but the
    // cube map that lights the robots has to see them that bright, or the robots get only the bounce and come out grey
    o.material = name === 'lens' || name === 'sky' ? new THREE.MeshBasicMaterial({ color: src.emissive.clone().multiplyScalar(name === 'sky' ? 2.2 : 120) })
      : name === 'cable' ? new THREE.MeshBasicMaterial({ color: src.color.clone().multiplyScalar(0.35) })
      : new THREE.MeshBasicMaterial(base)
    if (name === 'floor') floors.push([o, src, base])
    // what stands in front is drawn first, so the depth test skips the walls and floor behind it rather than
    // shading them and painting over them: ~1.8 ms of an Iris Xe's frame at 2x (three sorts by material otherwise)
    o.renderOrder = name === 'floor' || name === 'yard' ? 0 : /^(wall|roof)/.test(o.name) ? -1 : -2
    o.matrixAutoUpdate = false; o.updateMatrix()
    ;(groups[o.name.split('-')[0]] ??= []).push(o)
  })
  return { set, groups, floors }
}

async function placeSet(renderer, scene, camera, { set, groups, floors }) {
  scene.add(set)
  // the hall as a robot or the floor sees it, from the open floor at robot height (among the racks it was all cardboard)
  const probe = new THREE.Vector3(6, 2.2, 0), cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType })
  const cam = new THREE.CubeCamera(0.05, 200, cube); cam.position.copy(probe)
  const pm = new THREE.PMREMGenerator(renderer); pm.compileCubemapShader()
  // A draw that meets a shader still compiling waits for it: capturing straight away froze the page for ~0.4 s.
  // So the capture's shaders (unfogged, into a render target: not the screen's) compile in the background first,
  // and the screen's for the hall alongside them.
  renderer.setRenderTarget(cube); const capture = renderer.compileAsync(set, cam.children[0]); renderer.setRenderTarget(null)
  await Promise.all([capture, renderer.compileAsync(set, camera, scene)])
  const fog = scene.fog, shown = scene.children.filter(o => o !== set && o.visible); scene.fog = null
  shown.forEach(o => { o.visible = false })   // the hall alone: no robots in it
  cam.update(renderer, scene)
  shown.forEach(o => { o.visible = true }); scene.fog = fog
  const env = pm.fromCubemap(cube.texture).texture
  pm.dispose(); cube.dispose()
  scene.environment = env
  for (const [o, src, base] of floors) { o.geometry.computeVertexNormals(); o.material = floorMaterial(src, base, env, probe) }   // the GLB carries no normals
  return groups
}

/* ---------- engine: renderer, camera, framing, loop ---------- */

// The adaptive scale's next level, from the last 30 frame times (ms) and the time since it last changed:
// down after 1 s with over 6 of them slow, back up after 3 s with at most one (a heavy moment passes), never above `top`.
// Frames are counted, not averaged: one long hitch (a decode, a GC, a tab switch) is one frame, not a slow GPU;
// averaged, one 85 ms hitch was enough to step down. Pure, so it is testable without WebGL.
export function scaleStep(times, level, top, since, lowest) {
  const slow = times.reduce((s, t) => s + (t > 20), 0)
  return slow > 6 && since > 1000 ? Math.min(level + 1, lowest) : slow < 2 && since > 3000 ? Math.max(level - 1, top) : level
}

// the camera is outside a wall or above the roof: hide it, so the aerial shot looks in
const CUT = { roof: p => p.y > HALL.h, wall_front: p => p.z > HALL.z1, wall_back: p => p.z < HALL.z0, wall_left: p => p.x < HALL.x0, wall_right: p => p.x > HALL.x1 }

export function mountFacility(host, script = 'home') {
  // colours come from the site's CSS tokens, so the scene follows the theme
  const token = name => new THREE.Color(getComputedStyle(host).getPropertyValue(name).trim())
  const C = { A: token('--accent'), BG: token('--bg') }
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const dense = Math.min(devicePixelRatio, 2)   // the screen's own sharpness; the adaptive scale below backs off from it when frames run slow
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = EXPOSURE
  renderer.setClearColor(C.BG)   // fog and clear are applied after tone mapping, so they land on the page colour as is
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.opacity = 0; canvas.style.transition = 'opacity .8s'   // fades in once the set has loaded
  host.prepend(canvas)

  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(C.BG, 34, 90)
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300)
  const update = WORLDS[script](scene, C)
  let groups = null, alive = true   // groups: the set's meshes by group, once it is in
  const loading = loadSet(renderer).then(async loaded => {
    if (!alive) return
    const s = await placeSet(renderer, scene, camera, loaded)
    // compile every shader and upload every texture now, not on the frame that first shows them
    scene.traverse(o => o.material?.map && renderer.initTexture(o.material.map))
    await renderer.compileAsync(scene, camera)
    if (alive) { groups = s; canvas.style.opacity = 1 }
  })

  // adaptive render scale: when frames run slow, render fewer pixels and let CSS stretch the canvas,
  // in 15% steps but never below one pixel per CSS pixel, where text and edges start to blur.
  // A big screen starts at no more than 2880 x 1800 pixels in all, what an Iris Xe draws at 60 fps,
  // rather than stepping down to it mid-scroll.
  const SCALES = [dense]; while (SCALES.at(-1) * 0.85 >= 1) SCALES.push(SCALES.at(-1) * 0.85)
  let level = 0, cap = dense
  const ratio = () => Math.min(SCALES[level], cap)

  // framing: the scene sits right of the text on wide screens, above it on narrow ones
  let wide = true
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    cap = Math.min(dense, Math.max(1, Math.sqrt(2880 * 1800 / (w * h))))
    renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false)
    camera.aspect = w / h; wide = w > 900
    if (wide) camera.setViewOffset(w * 1.4, h, 0, 0, w, h)
    else camera.setViewOffset(w, h * 1.2, 0, h * 0.2, w, h)
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  let target = -0.5, k = -0.5, raf = 0, last = performance.now()
  let top = 0, rose = false, settled = last + 1000, n = 0   // first second is shader and font loading
  const times = new Float32Array(30)   // the last 30 frame times
  const pos = new THREE.Vector3(), look = new THREE.Vector3()
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const ms = now - last
    const dt = Math.min(Math.max(ms / 1000, 0), 0.05); last = now   // rAF stamps can predate `last`
    k += (target - k) * (1 - Math.exp(-dt * 12))   // a touch of inertia, short enough not to trail the scrollbar
    if (!groups) { settled = now + 1000; return }
    if (ms > 0) times[n++ % 30] = ms
    // a level that has to be left within 5 s of climbing back into it is off limits, so a borderline scene can't flicker
    const next = scaleStep(times, level, top, now - settled, SCALES.length - 1)
    if (next !== level) {
      if (next > level && rose && now - settled < 5000) top = next
      rose = next < level; level = next; renderer.setPixelRatio(ratio())
      times.fill(0); settled = now
    }
    const st = storyAt(script, k, !wide)
    pos.set(...st.pos); look.set(...st.look)
    // fog only ever reaches the yard: it starts past the subject and well past the hall on the close-ups
    const dist = pos.distanceTo(look); scene.fog.near = Math.max(dist * 1.2, 34); scene.fog.far = Math.max(dist * 2.6, 90)
    // a slow handheld drift, a few cm on the close-ups, so a held shot breathes instead of freezing
    pos.x += dist * 0.004 * Math.sin(now / 2300); pos.y += dist * 0.003 * Math.sin(now / 3100)
    camera.position.copy(pos); camera.lookAt(look)
    for (const [g, outside] of Object.entries(CUT)) { const hide = outside(pos); for (const o of groups[g] ?? []) o.visible = !hide }
    update(st.layers, now, dt, k)
    renderer.render(scene, camera)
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
      alive = false
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); canvas.remove()
      // only once loading settles: three's compileAsync polls the renderer, and throws if it is freed under it
      const free = () => {
        scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.lightMap?.dispose(); m?.dispose() } })
        scene.environment?.dispose(); renderer.dispose()
      }
      loading.then(free, free)
    },
  }
}
