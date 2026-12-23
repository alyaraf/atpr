// The FLEON telematics device as one closed 3D object you can turn. Taken from device-scene.ts on the FLEON site, without
// the exploded view, the circuit board or the data streams. It draws only while it moves.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// Units: 1 = 100 mm. Body 60 x 86 mm, 26 mm deep.
const W = 0.6, H = 0.86, R = 0.1, BEVEL = 0.045, FRONT = 0.105, REAR = 0.155
const REST = { x: 0.16, y: -0.5 }
const MAX_TILT = 0.9

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

function trapezoid(Path, bottom, top, h) {
  const s = new Path()
  s.moveTo(-bottom, -h); s.lineTo(bottom, -h); s.lineTo(top, h); s.lineTo(-top, h); s.closePath()
  return s
}

/** One soft-edged half of the case, centred on z = 0. */
function shell(depth) {
  return new THREE.ExtrudeGeometry(roundedRect(W - 2 * BEVEL, H - 2 * BEVEL, R - BEVEL * 0.6), {
    depth: depth - 2 * BEVEL, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 12, curveSegments: 28,
  }).translate(0, 0, -(depth - 2 * BEVEL) / 2)
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'))
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 8
  return t
}

/** Fine speckle, so the black plastic catches light like a moulded part. */
const speckle = () => canvasTexture(256, 256, (g) => {
  const d = g.createImageData(256, 256)
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 150 + Math.random() * 70; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0)
})

/** The product label: maker, a decorative QR block, conformity marks and ratings. */
function labelTexture() {
  const t = canvasTexture(1100, 1300, (g) => {
    const text = (font, s, x, y, max) => { g.font = `${font} Inter, Arial, sans-serif`; g.fillText(s, x, y, max) }
    g.beginPath(); g.roundRect(0, 0, 1100, 1300, 46); g.fillStyle = '#f4f3ef'; g.fill()
    g.fillStyle = g.strokeStyle = '#151515'
    text('600 64px', 'Autonoma Solutions', 60, 130, 640)
    text('400 44px', 'Made in EU', 60, 215, 640)
    ;['124 City Road, London EC1V 2NX,', 'United Kingdom', 'Registered in England & Wales', 'Company No. 17416230', 'https://www.autonomasolutions.uk/'].forEach((s, i) => text('400 34px', s, 60, 275 + i * 44, 640))
    // looks like a QR code, but is not one
    const rnd = (i) => ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1
    for (let y = 0; y < 23; y++) for (let x = 0; x < 23; x++) {
      const finder = (cx, cy) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7 && (x === cx || x === cx + 6 || y === cy || y === cy + 6 || (x > cx + 1 && x < cx + 5 && y > cy + 1 && y < cy + 5))
      const corner = (x < 8 && y < 8) || (x > 14 && y < 8) || (x < 8 && y > 14)
      if (finder(0, 0) || finder(16, 0) || finder(0, 16) || (!corner && rnd(x * 29 + y * 7) > 0.5)) g.fillRect(740 + x * 13, 80 + y * 13, 13, 13)
    }
    ;['SW 26.07.0', 'HW C3', 'S/N 43'].forEach((s, i) => text('400 32px', s, 740, 470 + i * 42))
    // CE
    g.lineWidth = 15
    for (const x of [150, 265]) { g.beginPath(); g.arc(x, 700, 62, Math.PI * 0.28, Math.PI * 1.72); g.stroke() }
    g.beginPath(); g.moveTo(215, 700); g.lineTo(285, 700); g.stroke()
    // RoHS
    g.lineWidth = 16; g.beginPath(); g.moveTo(400, 690); g.lineTo(435, 730); g.lineTo(495, 640); g.stroke()
    text('700 40px', 'RoHS', 395, 790)
    // WEEE bin
    g.lineWidth = 7; g.strokeRect(600, 640, 70, 100)
    g.beginPath(); g.moveTo(585, 640); g.lineTo(685, 640); g.moveTo(575, 620); g.lineTo(695, 770); g.moveTo(695, 620); g.lineTo(575, 770); g.stroke()
    g.fillRect(585, 790, 100, 16)
    // E8 approval
    g.lineWidth = 8; g.beginPath(); g.ellipse(150, 930, 80, 64, 0, 0, Math.PI * 2); g.stroke()
    text('700 64px', 'E8', 106, 953)
    text('700 66px', '10R - 07 18389', 270, 955)
    text('400 34px', 'DC 12V/24V 0.3A', 700, 1100)
    text('400 34px', 'IP40', 700, 1146)
  })
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function buildDevice() {
  const speck = speckle()
  speck.wrapS = speck.wrapT = THREE.RepeatWrapping
  speck.repeat.set(3, 3)
  const plastic = new THREE.MeshPhysicalMaterial({ color: '#0c0e11', roughness: 0.52, roughnessMap: speck, bumpMap: speck, bumpScale: 0.35, clearcoat: 0.22, clearcoatRoughness: 0.4, sheen: 0.25, sheenColor: new THREE.Color('#1b365d') })
  const rubber = new THREE.MeshStandardMaterial({ color: '#1d2229', roughness: 0.95 })
  const gold = new THREE.MeshStandardMaterial({ color: '#d8b25e', roughness: 0.22, metalness: 1 })
  const label = new THREE.MeshStandardMaterial({ map: labelTexture(), roughness: 0.55, transparent: true, alphaTest: 0.5 })
  const device = new THREE.Group()
  const add = (geometry, material, x, y, z, parent = device) => {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z); parent.add(m)
  }
  const zRear = -REAR / 2 - 0.002, zFront = FRONT / 2 + 0.002
  add(shell(REAR), plastic, 0, 0, zRear)
  add(shell(FRONT), plastic, 0, 0, zFront)
  // the seal between the two halves
  const ring = roundedRect(W - 0.05, H - 0.05, R - 0.02)
  ring.holes.push(roundedRect(W - 0.09, H - 0.09, R - 0.04))
  add(new THREE.ExtrudeGeometry(ring, { depth: 0.01, bevelEnabled: false, curveSegments: 24 }), rubber, 0, 0, 0)
  add(new THREE.PlaneGeometry(0.46, 0.544), label, 0, 0.085, zFront + FRONT / 2 + 0.0015)
  // the vehicle connector: neck, hollow shroud, insulator and 2 x 8 terminals
  add(new THREE.ExtrudeGeometry(roundedRect(0.46, 0.06, 0.02), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }).translate(0, 0, -0.08), plastic, 0, -H / 2 + 0.035, zRear + 0.01)
  const plug = new THREE.Group()
  plug.position.set(0, -H / 2 + 0.03, zRear + 0.01)
  const shroud = trapezoid(THREE.Shape, 0.215, 0.185, 0.085)
  shroud.holes.push(trapezoid(THREE.Path, 0.19, 0.165, 0.064))
  add(new THREE.ExtrudeGeometry(shroud, { depth: 0.17, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 4 }).rotateX(Math.PI / 2), plastic, 0, 0, 0, plug)
  add(new THREE.ExtrudeGeometry(trapezoid(THREE.Shape, 0.19, 0.165, 0.064), { depth: 0.04, bevelEnabled: false }).rotateX(Math.PI / 2), rubber, 0, -0.07, 0, plug)
  const pin = new THREE.BoxGeometry(0.016, 0.05, 0.01)
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) add(pin, gold, -0.13 + i * 0.037 + r * 0.012, -0.12, r ? -0.028 : 0.028, plug)
  device.add(plug)
  device.position.set(0, 0.06, 0.02) // turns about the middle of the case and plug together
  return device
}

/** Draws the device into `host`. Drag, or the left and right arrow keys, turns it. Returns a function that removes it. */
export function mountDevice(host) {
  const canvas = document.createElement('canvas')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03)
  scene.environment = env.texture
  scene.environmentIntensity = 0.8
  const light = (color, power, ...at) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...at); scene.add(l) }
  light('#ffffff', 3, 1.6, 2.6, 3)
  light('#7db7e8', 1.8, -2.6, 1.4, -2.2)
  light('#4f7fbf', 1.1, 0.5, -2.5, 1.5)
  const pivot = new THREE.Group()
  pivot.add(buildDevice())
  pivot.rotation.set(REST.x, REST.y, 0)
  scene.add(pivot)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20)
  camera.position.z = 2.7

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf = 0, last = 0, drag = null, vx = 0, vy = 0
  const turn = (dy, dx) => {
    pivot.rotation.y += dy
    pivot.rotation.x = Math.max(-MAX_TILT, Math.min(MAX_TILT, pivot.rotation.x + dx))
  }
  const draw = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
  function frame(now) {
    raf = 0
    const dt = Math.min(50, now - last)
    last = now
    if (!drag && (vx || vy)) {
      turn(vy * dt, vx * dt)
      const slow = Math.exp(-dt / 320)
      vx *= slow; vy *= slow
      if (Math.hypot(vx, vy) < 0.00003) vx = vy = 0
      else draw()
    }
    renderer.render(scene, camera)
    const deg = Math.round(THREE.MathUtils.euclideanModulo(THREE.MathUtils.radToDeg(pivot.rotation.y), 360))
    host.setAttribute('aria-valuenow', deg)
    host.setAttribute('aria-valuetext', `Turned ${deg} degrees`)
  }

  const on = new AbortController(), opt = { signal: on.signal }
  host.addEventListener('pointerdown', (e) => {
    if (e.button || drag) return
    host.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }
    vx = vy = 0
  }, opt)
  host.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    const dy = (e.clientX - drag.x) * 0.01, dx = (e.clientY - drag.y) * 0.01, dt = Math.max(8, e.timeStamp - drag.t)
    turn(dy, dx)
    if (!still) { vy = dy / dt; vx = dx / dt }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }
    draw()
  }, opt)
  const drop = (e) => {
    if (drag?.id !== e.pointerId) return
    if (e.timeStamp - drag.t > 80) vx = vy = 0 // held still before letting go
    drag = null
    draw()
  }
  host.addEventListener('pointerup', drop, opt)
  host.addEventListener('pointercancel', drop, opt)
  host.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!way) return
    e.preventDefault()
    if (still) turn(way * 0.35, 0)
    else vy = way * 0.0014
    draw()
  }, opt)

  const size = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    cancelAnimationFrame(raf)
    last = performance.now()
    frame(last)
  })
  host.append(canvas)
  size.observe(host)

  return () => {
    on.abort(); size.disconnect(); cancelAnimationFrame(raf)
    scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.bumpMap?.dispose(); o.material.dispose() } })
    env.dispose(); pmrem.dispose(); renderer.dispose()
    canvas.remove()
  }
}
