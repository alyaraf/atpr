import * as THREE from 'three'

export const HARD = 1.15
const MAX_OFF = 2.5

const GRID = 20, CELL = 1.4
const RACK_PITCH_X = CELL * 3.4, RACK_PITCH_Z = CELL * 3.2

// rack footprint half-extents, from the shelf mesh: BoxGeometry(CELL*1.7, .16, CELL*.9)
export const RACK_HX = CELL * 0.85
export const RACK_HZ = CELL * 0.45
export const ROBOT_R = 0.7

// one source of truth: the mesh builder and the avoidance both read this
export const RACKS = []
for (let bx = -2; bx <= 2; bx++)
  for (let bz = -2; bz <= 2; bz++)
    if (bz !== 0) RACKS.push({ x: bx * RACK_PITCH_X, z: bz * RACK_PITCH_Z })

// aisles run BETWEEN rack columns; cross corridors run BETWEEN rack rows
export const LANES = [-3, -2, -1, 0, 1, 2].map(b => (b + 0.5) * RACK_PITCH_X)
export const CORRIDORS = [0, 1.5, -1.5, 2.5, -2.5].map(b => b * RACK_PITCH_Z)

// Manhattan route: down the current aisle, across a corridor, down the new aisle.
// Every segment is axis-aligned and stays in free space, so no path ever enters a rack.
export function routeFrom(x, z, rnd = Math.random) {
  const lane = LANES[Math.floor(rnd() * LANES.length)]
  const corridor = CORRIDORS[Math.floor(rnd() * CORRIDORS.length)]
  const targetZ = (Math.floor(rnd() * GRID) - GRID / 2) * CELL + CELL / 2
  return [
    new THREE.Vector3(x, 0, z),
    new THREE.Vector3(x, 0, corridor),
    new THREE.Vector3(lane, 0, corridor),
    new THREE.Vector3(lane, 0, targetZ),
  ]
}

// hard constraint: racks are immovable, so this runs last and always wins
export function avoidRacks(robots) {
  for (const r of robots) {
    for (const k of RACKS) {
      const dx = r.position.x - k.x, dz = r.position.z - k.z
      const ox = RACK_HX + ROBOT_R - Math.abs(dx)
      const oz = RACK_HZ + ROBOT_R - Math.abs(dz)
      if (ox <= 0 || oz <= 0) continue
      if (ox < oz) {
        const s = dx < 0 ? -1 : 1
        r.position.x += s * ox; r.userData.off.x += s * ox
      } else {
        const s = dz < 0 ? -1 : 1
        r.position.z += s * oz; r.userData.off.z += s * oz
      }
      r.userData.contact = 1
    }
  }
}

export function enforceMinDistance(robots, iterations = 6) {
  for (let k = 0; k < iterations; k++) {
    for (let i = 0; i < robots.length; i++) {
      const A = robots[i]
      for (let j = i + 1; j < robots.length; j++) {
        const B = robots[j]
        let dx = A.position.x - B.position.x
        let dz = A.position.z - B.position.z
        let d = Math.sqrt(dx * dx + dz * dz)
        if (d >= HARD) continue
        // exactly coincident: fan out along the golden angle so no two indices agree
        if (d < 1e-4) { const a = i * 2.39996; dx = Math.cos(a); dz = Math.sin(a); d = 1 }
        dx /= d; dz /= d
        const half = (HARD - d) * 0.75
        A.position.x += dx * half; A.position.z += dz * half
        B.position.x -= dx * half; B.position.z -= dz * half
        A.userData.off.x += dx * half; A.userData.off.z += dz * half
        B.userData.off.x -= dx * half; B.userData.off.z -= dz * half
        A.userData.contact = 1; B.userData.contact = 1
      }
    }
  }
}

export function relaxOffset(u, dt) {
  // hold the yield offset while still blocked; only ease back to the lane once clear
  const decay = u.contact ? 0 : Math.min(dt * 2, 1)
  u.contact = 0
  u.off.x -= u.off.x * decay
  u.off.z -= u.off.z * decay
  const m = Math.sqrt(u.off.x * u.off.x + u.off.z * u.off.z)
  if (m > MAX_OFF) { u.off.x = (u.off.x / m) * MAX_OFF; u.off.z = (u.off.z / m) * MAX_OFF }
}

function build() {
  const canvas = document.createElement('canvas')
  const tip = document.createElement('div'); tip.className = 'tip'
  let vp = null
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf2f8ff, 34, 74)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200)
  const camR = 32, camH = 26 // closer than the old site: this frame is wider and shorter
  let camAngle = Math.PI * 0.25, targetAngle = camAngle, scrollTilt = 0

  scene.add(new THREE.AmbientLight(0xffffff, 2.3))
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(12, 22, 8); scene.add(key)
  const fill = new THREE.DirectionalLight(0xe8eae7, 0.6); fill.position.set(-14, 10, -10); scene.add(fill)

  const world = new THREE.Group(); scene.add(world)
  const span = GRID * CELL

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(span, span),
    new THREE.MeshStandardMaterial({ color: 0xf2f8ff, roughness: 0.95, metalness: 0 })
  )
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; world.add(floor)

  const grid = new THREE.GridHelper(span, GRID, 0x7db7e8, 0xd6e6f7)
  grid.material.opacity = 0.35; grid.material.transparent = true; world.add(grid)

  const laneMat = new THREE.MeshBasicMaterial({ color: 0x1a72b0, transparent: true, opacity: 0.28 })
  for (const z of CORRIDORS) {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(span, 0.12), laneMat)
    lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.01, z); world.add(lane)
  }
  for (const x of LANES) {
    const aisle = new THREE.Mesh(new THREE.PlaneGeometry(0.12, span), laneMat)
    aisle.rotation.x = -Math.PI / 2; aisle.position.set(x, 0.01, 0); world.add(aisle)
  }

  const rackMat = new THREE.MeshStandardMaterial({ color: 0x768aa0, roughness: 0.8, metalness: 0.05 })
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2e4d73, roughness: 0.75, metalness: 0.1 })
  const cartonMat = new THREE.MeshStandardMaterial({ color: 0xc1b698, roughness: 0.95 })
  function rackBlock(x, z) {
    const g = new THREE.Group()
    // Uprights and cross-braces make the shelves read as industrial racking.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.09, 2.8, .09), frameMat)
      post.position.set(sx * (RACK_HX - .06), 1.4, sz * (RACK_HZ - .06)); g.add(post)
    }
    for (const sx of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.8, .06), frameMat)
      brace.position.set(sx * (RACK_HX - .06), 1.4, 0)
      brace.rotation.x = Math.atan((2 * RACK_HZ - .12) / 2.5); g.add(brace)
    }
    for (let l = 0; l < 3; l++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(CELL * 1.7, 0.16, CELL * 0.9), rackMat)
      shelf.position.set(0, 0.5 + l * 0.9, 0); g.add(shelf)
      if (Math.random() > 0.35) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), cartonMat)
        p.position.set((Math.random() - 0.5) * 0.9, 0.7 + l * 0.9, 0); g.add(p)
      }
    }
    g.position.set(x, 0, z); world.add(g)
  }
  for (const k of RACKS) rackBlock(k.x, k.z)

  const FLEET = ['AMR-A', 'AMR-B', 'AMR-C', 'AMR-D']
  const missions = ['Picking', 'Transit', 'Charging', 'Sorting', 'Return']
  const fleetColors = [0x1a72b0, 0x2b4596, 0x0a2f5c, 0x7db7e8]
  const robots = []
  // every robot starts parked on a lane, which keeps routeFrom's aisle invariant true
  const spawn = () => routeFrom(
    LANES[Math.floor(Math.random() * LANES.length)],
    (Math.floor(Math.random() * GRID) - GRID / 2) * CELL + CELL / 2
  )

  function makeRobot(idx) {
    const color = fleetColors[idx % fleetColors.length]
    const g = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x2b3532, roughness: 0.5, metalness: 0.2 }))
    body.position.y = 0.28; g.add(body)
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.7),
      new THREE.MeshStandardMaterial({ color: 0xd0d5d8, roughness: 0.7, metalness: 0.1 }))
    pod.position.y = 0.54; g.add(pod)
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(.92, .08, 1.12),
      new THREE.MeshStandardMaterial({ color, roughness: .6 }))
    bumper.position.y = .38; g.add(bumper)
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), new THREE.MeshBasicMaterial({ color }))
    beacon.position.y = .74; g.add(beacon)
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, side: THREE.DoubleSide }))
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring)
    g.userData = {
      id: FLEET[idx % FLEET.length] + '-' + String(idx + 1).padStart(2, '0'),
      color, beacon, battery: 40 + Math.random() * 58,
      mission: missions[Math.floor(Math.random() * missions.length)],
      path: spawn(), t: Math.random(), speed: 0.06 + Math.random() * 0.06,
      off: { x: 0, z: 0 }, px: 0, pz: 0,
    }
    world.add(g); robots.push(g)
  }
  for (let i = 0; i < 24; i++) makeRobot(i)

  const ray = new THREE.Raycaster()
  const mouse = new THREE.Vector2(-2, -2)
  let dragging = false, lastX = 0, hovered = null
  const findRobot = o => { while (o) { if (o.userData && o.userData.id) return o; o = o.parent } return null }

  const onDown = e => { dragging = true; lastX = e.clientX }
  const onUp = () => { dragging = false }
  const onMove = e => {
    const r = vp.getBoundingClientRect()
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1
    mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1
    // .viewport clips its overflow, so keep the tip inside it: clamp x, and flip
    // below the cursor when there is no room above (the vp-tag row, mostly)
    const x = e.clientX - r.left, y = e.clientY - r.top, hw = tip.offsetWidth / 2
    tip.style.left = Math.min(Math.max(x, hw + 4), r.width - hw - 4) + 'px'
    tip.style.top = y + 'px'
    tip.classList.toggle('below', y < tip.offsetHeight * 1.18 + 4)
    if (dragging) { targetAngle -= (e.clientX - lastX) * 0.006; lastX = e.clientX }
  }
  const onLeave = () => mouse.set(-2, -2)
  const onScroll = () => { scrollTilt = Math.min(scrollY / 900, 1) }

  function updateTip() {
    ray.setFromCamera(mouse, camera)
    const hit = ray.intersectObjects(robots, true)[0]
    const target = hit ? findRobot(hit.object) : null
    if (target) {
      const u = target.userData, p = target.position
      tip.innerHTML =
        `<div class="name">${u.id}</div>` +
        `<div class="r">X:<b>${p.x.toFixed(1)}</b> Z:<b>${p.z.toFixed(1)}</b></div>` +
        `<div class="r">Mission: <b>${u.mission}</b></div>` +
        `<div class="r">SOC:<b>${u.battery.toFixed(0)}%</b></div>` +
        `<div class="bar"><i style="width:${u.battery}%"></i></div>`
      tip.classList.add('on')
      if (hovered !== target) { if (hovered) hovered.userData.beacon.scale.setScalar(1); hovered = target; target.userData.beacon.scale.setScalar(1.8) }
    } else {
      tip.classList.remove('on')
      if (hovered) { hovered.userData.beacon.scale.setScalar(1); hovered = null }
    }
  }

  const resize = () => {
    const w = vp.clientWidth, h = vp.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)

  const clock = new THREE.Clock()
  let raf = 0, visible = true
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() })
  const wake = () => { if (vp && visible && !document.hidden && !raf) { clock.getDelta(); tick() } }
  function tick() {
    raf = 0
    const dt = Math.min(clock.getDelta(), 0.05)
    camAngle += (targetAngle - camAngle) * 0.06
    camera.position.set(Math.sin(camAngle) * camR, camH - scrollTilt * 6, Math.cos(camAngle) * camR)
    camera.lookAt(0, 1.5, 0)
    for (const r of robots) {
      const u = r.userData; if (!still.matches) u.t += u.speed * dt
      if (u.t >= 1) {
        u.t = 0
        const end = u.path[u.path.length - 1]
        u.path = routeFrom(end.x, end.z)
        if (Math.random() > 0.7) u.mission = missions[Math.floor(Math.random() * missions.length)]
      }
      const pts = u.path, n = pts.length, f = u.t * (n - 1), i = Math.floor(f), frac = f - i
      const a = pts[Math.max(0, i)], b = pts[Math.min(n - 1, i + 1)]
      relaxOffset(u, dt)
      r.position.lerpVectors(a, b, frac)
      r.position.x += u.off.x; r.position.z += u.off.z
      const hx = r.position.x - u.px, hz = r.position.z - u.pz
      if (hx * hx + hz * hz > 1e-6) {
        let diff = Math.atan2(hx, hz) - r.rotation.y
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        r.rotation.y += diff * 0.12
      }
      u.px = r.position.x; u.pz = r.position.z
      u.beacon.material.opacity = 0.6 + 0.4 * Math.sin(performance.now() * 0.005 + u.t * 10)
      u.battery += (u.mission === 'Charging' ? 0.04 : -0.01); u.battery = Math.max(8, Math.min(100, u.battery))
    }
    enforceMinDistance(robots)
    avoidRacks(robots)
    updateTip()
    renderer.render(scene, camera)
    if (visible && !document.hidden) raf = requestAnimationFrame(tick)
  }
  function detach() {
    cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect()
    document.removeEventListener('visibilitychange', wake)
    removeEventListener('scroll', onScroll); removeEventListener('pointerup', onUp)
    vp.removeEventListener('pointerdown', onDown)
    vp.removeEventListener('pointermove', onMove)
    vp.removeEventListener('pointerleave', onLeave)
    canvas.remove(); tip.remove(); vp = null
  }

  function attach(host) {
    vp = host
    host.prepend(canvas); host.append(tip)
    resize()               // size up front, so no frame is drawn at the 300x150 default
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    addEventListener('pointerup', onUp)
    addEventListener('scroll', onScroll, { passive: true })
    ro.observe(host); io.observe(host)
    document.addEventListener('visibilitychange', wake)
    onScroll()
    clock.getDelta()       // drop the time spent detached, or every robot teleports
    tick()
    return detach
  }

  // shaders compile on first draw otherwise, which is most of the stall
  renderer.compile(scene, camera)
  return { attach }
}

/* One WebGL context and one scene for the whole page load. Building them costs
   ~200ms of setup and shader compilation, and that is exactly the empty frame on
   a route change, so the canvas is parked and re-parented rather than rebuilt.
   ponytail: never disposed - one context, one scene, one page. */
let live = null
export const mountWarehouse = host => (live = live || build()).attach(host)
// pay the build on an idle hub instead of on the navigation itself
export const warmWarehouse = () => { live = live || build() }
