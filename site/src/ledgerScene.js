// Draws the software page's scene: into the laptop, then the same tiles rebuild themselves as one app after another.
import { buses, SOURCES, READY, ORDERS, CALLED, WORD, WORD_SIZE, ZOOM_IN, OPEN, MERGE, CHECK, PICK, TO_SHELVES, LOAD, DRIVE, TO_INTERVIEW, TALK, TO_ORDERS, CALL, ZOOM_OUT } from './ledger.js'
import { clamp } from './scrollScene.js'

// The laptop and phone use the coordinates of /img/screens.svg, 1270 by 630
const ART = { w: 1270, h: 630 }
const GLASS = { x: 139, y: 51, w: 805, h: 452 }
const PHONE = { x: 1004, y: 138, w: 257, h: 484 }

const mix = (a, b, t) => a + (b - a) * t
const mixR = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) })
const seg = (p, [a, b]) => clamp((p - a) / (b - a))
const ease = (t) => t * t * (3 - 2 * t)
const inset = (r, d) => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d })
const cell = (r, cols, rows, i, gap) => {
  const w = (r.w - gap * (cols - 1)) / cols, h = (r.h - gap * (rows - 1)) / rows
  return { x: r.x + (i % cols) * (w + gap), y: r.y + Math.floor(i / cols) * (h + gap), w, h }
}
/** Each bus starts a little after the one before it. */
const wave = (t, i) => ease(clamp(t * 1.6 - (i / 41) * 0.6))

/** Speech drawn as 42 bars; 0 to 1. */
const loud = (i) => 0.16 + 0.84 * Math.abs(Math.sin(i * 0.83) * Math.cos(i * 0.29 + 0.4))

export function mountLedger(view) {
  const canvas = view.querySelector('canvas'), frame = view.querySelector('.desk-box')
  const ctx = canvas.getContext('2d')
  const css = getComputedStyle(document.documentElement)
  const C = Object.fromEntries(['navy', 'loop', 'sky', 'mid', 'pale', 'pale-blue', 'line', 'amber'].map((k) => [k, css.getPropertyValue(`--${k}`).trim()]))
  const HEAD = css.getPropertyValue('--font-head'), BODY = css.getPropertyValue('--font-body')
  const TINT = [C.navy, C.loop, C.sky], ON_TINT = ['#fff', '#fff', C.navy]
  let W = 1, H = 1, dpr = 1, box, at = 0

  const alpha = (a, fn) => { if (a <= 0.004) return; const was = ctx.globalAlpha; ctx.globalAlpha = was * a; fn(); ctx.globalAlpha = was }
  const shape = (r, radius) => { ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, Math.max(0, Math.min(radius, r.w / 2, r.h / 2))) }
  const fill = (r, radius, c) => { shape(r, radius); ctx.fillStyle = c; ctx.fill() }
  const line = (r, radius, c, width = 1, dash) => { shape(r, radius); ctx.strokeStyle = c; ctx.lineWidth = width; if (dash) ctx.setLineDash(dash); ctx.stroke(); if (dash) ctx.setLineDash([]) }
  const text = (s, x, y, size, c = C.navy, { weight = 600, font = BODY, align = 'left' } = {}) => {
    ctx.font = `${weight} ${size.toFixed(2)}px ${font}`; ctx.textAlign = align; ctx.fillStyle = c; ctx.fillText(s, x, y)
  }
  const big = (s, x, y, size, c, align) => text(s, x, y, size, c, { weight: 700, font: HEAD, align })
  const panel = (r) => { const q = Math.min(12, r.w * 0.05); fill(r, q, '#fff'); line(r, q, C['pale-blue'], 1) }

  /** Where the laptop's drawing sits when its glass is the rectangle g. */
  const artTo = (g) => { const k = g.w / GLASS.w; return (r) => ({ x: g.x + (r.x - GLASS.x) * k, y: g.y + (r.y - GLASS.y) * k, w: r.w * k, h: r.h * k }) }

  // Hardware: aluminium in pale tints of the brand navy, black glass round the screens, one light from above left.
  const METAL = ['#fbfcfe', '#d3dde8', '#aebdce', '#8296ae'], GLASS_BLACK = '#0a1626'
  const grad = (x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g }
  const metal = (r) => grad(r.x, r.y, r.x + r.w, r.y + r.h, [[0, METAL[0]], [0.3, METAL[1]], [0.55, METAL[2]], [0.75, METAL[1]], [1, METAL[3]]])
  /** A soft shadow, painted once per device shape as a small picture and stretched: blurring live drops frames. */
  const shadows = {}
  const shadow = (r, radius, d) => {
    const S = 200 / r.w, pad = d * S * 1.2, h = r.h * S, key = Math.round(h)
    const pic = (shadows[key] ??= (() => {
      const cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(200 + 2 * pad), height: Math.ceil(h + 2 * pad) }), x = cv.getContext('2d')
      x.fillStyle = 'rgba(10, 47, 92, 0.013)'
      for (let i = 12; i > 0; i--) { const o = d * S * (i / 12) ** 1.6; x.beginPath(); x.roundRect(pad - o, pad - o, 200 + 2 * o, h + 2 * o, radius * S + o); x.fill() }
      return cv
    })())
    ctx.drawImage(pic, r.x - pad / S, r.y - pad / S + d * 0.7, pic.width / S, pic.height / S)
  }
  const poly = (pts, c) => { ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fillStyle = c; ctx.fill() }
  const lens = (x, y, r) => { for (const [k, c] of [[1, '#1c2f49'], [0.55, '#050b14'], [0.2, C.sky]]) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.fillStyle = c; ctx.fill() } }

  function laptop(g) {
    const to = artTo(g), k = g.w / GLASS.w
    const at = (x, y) => { const r = to({ x, y, w: 0, h: 0 }); return [r.x, r.y] }
    // the deck in perspective: u runs left to right, v from the hinge to the front edge
    const deck = (u, v) => { const y = 535 + 63 * v, half = mix(428, 526, v); return at(537 + (u * 2 - 1) * half, y) }
    const quad = (u0, v0, u1, v1) => [deck(u0, v0), deck(u1, v0), deck(u1, v1), deck(u0, v1)]

    const ground = to({ x: 537, y: 612, w: 590, h: 26 }) // it stands on something
    ctx.save(); ctx.translate(ground.x, ground.y); ctx.scale(1, ground.h / ground.w)
    const pool = ctx.createRadialGradient(0, 0, ground.w * 0.55, 0, 0, ground.w)
    pool.addColorStop(0, 'rgba(10, 47, 92, 0.34)'); pool.addColorStop(1, 'rgba(10, 47, 92, 0)')
    ctx.fillStyle = pool; ctx.fillRect(-ground.w, -ground.w, ground.w * 2, ground.w * 2); ctx.restore()

    const lid = to({ x: 116, y: 29, w: 842, h: 504 })
    fill(lid, 19 * k, metal(lid))
    fill(inset(lid, 2.6 * k), 16.5 * k, GLASS_BLACK)
    lens(...at(537, 40), 3.6 * k)
    // light sliding off the glass border, top left
    ctx.save(); shape(inset(lid, 2.6 * k), 16.5 * k); ctx.clip()
    poly([at(116, 29), at(520, 29), at(300, 533), at(116, 533)], 'rgba(255, 255, 255, 0.07)'); ctx.restore()

    const hinge = to({ x: 120, y: 529, w: 834, h: 8 })
    fill(hinge, 3 * k, grad(0, hinge.y, 0, hinge.y + hinge.h, [[0, '#0f2036'], [0.6, '#44566d'], [1, METAL[3]]]))
    const [, y0] = at(0, 535), [, y1] = at(0, 598)
    poly(quad(0, 0, 1, 1), grad(0, y0, 0, y1, [[0, METAL[3]], [0.12, METAL[2]], [0.6, METAL[1]], [1, METAL[0]]]))
    poly(quad(0.075, 0.09, 0.925, 0.65), '#8fa2b8') // the well the keys sit in
    ctx.beginPath()
    const key = (u0, v0, u1, v1) => { quad(u0, v0, u1, v1).forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath() }
    const U0 = 0.08, U1 = 0.92, rows = [0.11, 0.175, 0.265, 0.36, 0.455, 0.55, 0.64]
    // key widths by row: function keys, numbers, then the letter rows with their wide ends, then the space bar
    const KEYS = [Array(14).fill(1), [...Array(13).fill(1), 1.6], [1.6, ...Array(13).fill(1)], [1.9, ...Array(11).fill(1), 1.9], [2.4, ...Array(10).fill(1), 2.4], [1, 1, 1, 1.3, 5.6, 1.3, 1, 1, 1, 1]]
    KEYS.forEach((ws, row) => {
      const unit = (U1 - U0) / ws.reduce((a, w) => a + w, 0)
      let u = U0
      for (const w of ws) { key(u + 0.0022, rows[row] + 0.008, u + w * unit - 0.0022, rows[row + 1] - 0.014); u += w * unit }
    })
    ctx.fillStyle = '#16263c'; ctx.fill()
    poly(quad(0.345, 0.7, 0.655, 0.965), 'rgba(10, 47, 92, 0.22)')
    poly(quad(0.3465, 0.71, 0.6535, 0.955), '#dbe4ed')
    // the front edge, with the notch your thumb opens it by
    const front = to({ x: 11, y: 597, w: 1052, h: 13 })
    ctx.beginPath(); ctx.roundRect(front.x, front.y, front.w, front.h, [2 * k, 2 * k, 11 * k, 11 * k])
    ctx.fillStyle = grad(0, front.y, 0, front.y + front.h, [[0, '#fff'], [0.18, METAL[1]], [0.6, METAL[2]], [1, '#5f7590']]); ctx.fill()
    const notch = to({ x: 467, y: 597, w: 140, h: 6 })
    ctx.beginPath(); ctx.roundRect(notch.x, notch.y, notch.w, notch.h, [0, 0, 6 * k, 6 * k]); ctx.fillStyle = '#8ea1b7'; ctx.fill()

    fill(g, 3 * k, C.pale)
  }

  /** A phone or tablet: metal rim, black glass, then the lit screen. Returns the screen. */
  function slab(r, radius, rim, bezel) {
    shadow(r, radius, r.w * 0.075)
    fill(r, radius, metal(r))
    fill(inset(r, rim), radius - rim, GLASS_BLACK)
    const glass = inset(r, rim + bezel)
    fill(glass, radius - rim - bezel, '#fff')
    return glass
  }

  function handset(r) {
    const k = r.w / PHONE.w
    // side buttons, behind the body
    for (const [side, y, h] of [[0, 92, 24], [0, 134, 44], [0, 188, 44], [1, 148, 68]]) fill({ x: side ? r.x + r.w - 2 * k : r.x - 2.6 * k, y: r.y + y * k, w: 4.6 * k, h: h * k }, 2 * k, METAL[3])
    const glass = slab(r, 39 * k, 3.4 * k, 7 * k), mid = r.x + r.w / 2
    fill({ x: mid - 34 * k, y: r.y + 20 * k, w: 68 * k, h: 19 * k }, 10 * k, GLASS_BLACK)
    lens(mid + 24 * k, r.y + 29.5 * k, 4.4 * k)
    fill({ x: mid - 42 * k, y: glass.y + glass.h - 10 * k, w: 84 * k, h: 4 * k }, 2 * k, C.navy)
  }

  /** The lock screen, before and after the phone has a part to play. */
  function lockScreen(r) {
    const k = r.w / PHONE.w, mid = r.x + r.w / 2, g = inset(r, 10.4 * k)
    ctx.save(); shape(g, 28.6 * k); ctx.clip()
    ctx.fillStyle = grad(g.x, g.y, g.x + g.w, g.y + g.h, [[0, C.navy], [0.6, C.loop], [1, C.sky]]); ctx.fillRect(g.x, g.y, g.w, g.h)
    ctx.beginPath(); ctx.arc(g.x + g.w * 0.95, g.y + g.h * 0.98, g.w * 0.8, 0, 7); ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'; ctx.fill()
    ctx.beginPath(); ctx.arc(g.x + g.w * 0.95, g.y + g.h * 0.98, g.w * 0.5, 0, 7); ctx.fill()
    ctx.restore()
    fill({ x: mid - 34 * k, y: r.y + 20 * k, w: 68 * k, h: 19 * k }, 10 * k, GLASS_BLACK)
    lens(mid + 24 * k, r.y + 29.5 * k, 4.4 * k)
    big('9:41', mid, r.y + 128 * k, 66 * k, '#fff', 'center')
    fill({ x: mid - 42 * k, y: g.y + g.h - 10 * k, w: 84 * k, h: 4 * k }, 2 * k, '#fff')
  }

  function draw(p) {
    at = p
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.textBaseline = 'alphabetic'

    // The camera. `z` is 1 when the glass fills the page.
    const back = ease(seg(p, ZOOM_OUT))
    const e = ease(seg(p, ZOOM_IN)) * (1 - back)
    const k = Math.min(box.w / ART.w, box.h / ART.h)
    const art = { x: box.x + (box.w - ART.w * k) / 2, y: box.y + (box.h - ART.h * k) / 2 }
    const rest = { x: art.x + GLASS.x * k, y: art.y + GLASS.y * k, w: GLASS.w * k, h: GLASS.h * k }
    const full = Math.max(W, (H * GLASS.w) / GLASS.h) * 1.16
    const near = { x: (W - full) / 2, y: H / 2 - (full * GLASS.h) / GLASS.w / 2, w: full, h: (full * GLASS.h) / GLASS.w }
    const z = (rest.w * (near.w / rest.w) ** e - rest.w) / (near.w - rest.w)
    const glass = mixR(rest, near, z)
    if (z < 1) laptop(glass)
    else { ctx.fillStyle = C.pale; ctx.fillRect(0, 0, W, H) }
    const b = mixR(inset(rest, rest.w * 0.025), box, z) // what the screen shows

    const open = ease(seg(p, OPEN)), check = ease(seg(p, CHECK)), mergeT = seg(p, MERGE), talk = seg(p, TALK), call = ease(seg(p, CALL))
    const one = ease(clamp((mergeT - 0.45) / 0.4)) // the single panel fades in under the lists as they land
    // how far each app has taken over from the one before; its panel fades in early, the tiles land later
    const legs = [TO_SHELVES, TO_INTERVIEW, TO_ORDERS, ZOOM_OUT].map((range) => seg(p, range))
    const shown = legs.map((t) => ease(clamp(t * 2.2 - 0.3))), solo = shown.map((v, i) => v * (1 - (shown[i + 1] ?? 0)))

    // --- layouts, worked out from the box so they hold at any size
    const g3 = b.w * 0.025, winW = (b.w - 2 * g3) / 3, winH = Math.min(b.h, winW * 2.25)
    const win = (s) => ({ x: b.x + s * (winW + g3), y: b.y + (b.h - winH) / 2, w: winW, h: winH })
    const winPad = winW * 0.07, winHead = winH * 0.33
    const winCell = (s, i) => { const r = win(s); return cell({ x: r.x + winPad, y: r.y + winHead, w: winW - 2 * winPad, h: winH - winHead - winPad }, 6, 7, i, winW * 0.018) }

    const sheet = { x: b.x, y: b.y + (b.h - Math.min(b.h, b.w * 1.05)) / 2, w: b.w, h: Math.min(b.h, b.w * 1.05) }
    const pad = b.w * 0.028, sheetHead = Math.min(sheet.h * 0.24, b.w * 0.18)
    const sheetCell = (i) => cell({ x: sheet.x + pad, y: sheet.y + sheetHead, w: sheet.w - 2 * pad, h: sheet.h - sheetHead - pad }, 7, 6, i, b.w * 0.011)

    // Warehouse Intelligence: three zones of two shelves, and a robot that takes the picked box away along the floor
    const load = ease(seg(p, LOAD)), drive = ease(seg(p, DRIVE)), floorY = sheet.y + sheet.h - pad
    const rackY = sheet.y + sheet.h * 0.27, rackH = floorY - sheet.h * 0.17 - rackY, tagW = Math.max(56, b.w * 0.11)
    const shelf = (row) => rackY + ((row + 1) * rackH) / 6 - (row % 2 ? rackH * 0.03 : 0)
    const boxW = (sheet.w - 2 * pad - tagW) / 7, boxMax = (rackH / 6) * 0.78
    const stowed = (i) => { const h = boxMax * (0.66 + 0.34 * Math.abs(Math.sin(i * 2.3))); return { x: sheet.x + pad + tagW + (i % 7) * boxW + boxW * 0.09, y: shelf(Math.floor(i / 7)) - h - 1, w: boxW * 0.82, h } }
    const robotW = boxW * 1.25, robotH = robotW * 0.27
    const robot = { x: mix(stowed(PICK.tile).x - boxW * 0.2, sheet.x + sheet.w - pad - robotW, drive), y: floorY - robotH * 1.25, w: robotW, h: robotH }
    const stock = (i) => { const r = stowed(i); return i === PICK.tile ? mixR(r, { ...r, x: robot.x + (robotW - r.w) / 2, y: robot.y - r.h - 1 }, load) : r }

    // AIVIU: a question, the answer as sound, its rating
    const talkHead = sheet.h * 0.3, barsH = sheet.h * 0.26
    const bar = (i) => { const w = (sheet.w - 2 * pad) / 42, h = barsH * loud(i); return { x: sheet.x + pad + i * w + w * 0.18, y: sheet.y + talkHead + (barsH - h) / 2, w: w * 0.64, h } }

    // Jahizz: a tablet on the counter and the customer's phone in front of it
    const tw = b.w * 0.86, th = Math.min(b.h * 0.86, tw * 0.74), tablet = { x: b.x, y: b.y + (b.h - th) / 2 - b.h * 0.03, w: tw, h: th }
    const tp = tw * 0.045, colW = (tw * 0.84 - 2 * tp) / 2, boardTop = tablet.y + th * 0.25, boardH = th * 0.67
    const slot = (col, i) => cell({ x: tablet.x + tp + col * (colW + tp * 0.6), y: boardTop, w: colW, h: boardH }, 2, 3, i, tw * 0.014)
    const ticket = (n) => { const from = n < 6 ? slot(0, n) : slot(1, n - 6); return n === CALLED ? mixR(from, slot(1, 5), call) : from }

    // the phone comes in from the side, then goes back beside the laptop
    const handH = Math.min(th * 0.86, b.w * 0.56), handW = (handH * PHONE.w) / PHONE.h
    const hand = { x: b.x + b.w - handW, y: Math.min(b.y + b.h - handH, tablet.y + th * 0.26), w: handW, h: handH }
    const phone = legs[3] > 0 ? mixR(hand, artTo(rest)(PHONE), back) : { ...hand, x: mix(W + 10, hand.x, ease(legs[2])) }

    // the last word, centred on the laptop's glass
    const px = Math.min((b.w * 0.8) / WORD_SIZE[0], (b.h * 0.5) / WORD_SIZE[1])
    const letter = (i) => ({ x: b.x + b.w / 2 + (WORD[i].x - WORD_SIZE[0] / 2) * px + px * 0.06, y: b.y + b.h / 2 + (WORD[i].y - WORD_SIZE[1] / 2) * px + px * 0.06, w: px * 0.88, h: px * 0.88 })

    // --- three systems, three numbers
    if (one < 1) alpha(1 - one, () => {
      SOURCES.forEach((s, i) => {
        const r = win(i), size = Math.min(16, winW * 0.092), num = winW * mix(0.46, 0.27, open)
        panel(r)
        fill({ x: r.x + winPad, y: r.y + winPad, w: size * 0.72, h: size * 0.72 }, 2, TINT[i])
        text(s.name, r.x + winPad + size * 1.05, r.y + winPad + size * 0.7, size, C.navy)
        const nx = r.x + mix(winW / 2 - num * 0.58, winPad, open), ny = r.y + mix(winH * 0.56, winPad + size * 1.5 + winW * 0.21, open)
        big(String(s.total), nx, ny, num, C.navy)
        const ly = mix(ny + size * 1.9, ny + size * 1.45, open)
        alpha(1 - open * 2, () => text('buses available', r.x + winW / 2, ly, size, C.mid, { weight: 400, align: 'center' }))
        alpha(open * 2 - 1, () => text(s.counts, r.x + winPad, ly, size, C.mid, { weight: 400 }))
      })
    })

    // --- one record per bus, then the answer
    const title = Math.min(26, b.w * 0.05), small = Math.min(15.5, b.w * 0.034)
    if (one > 0 && shown[0] < 1) alpha(one * (1 - shown[0]), () => {
      panel(sheet)
      const x = sheet.x + pad, y = sheet.y + sheetHead
      alpha(1 - check * 2, () => {
        big('One record per bus', x, y - sheetHead * 0.52, title, C.navy)
        let lx = x
        SOURCES.forEach((s, i) => {
          fill({ x: lx, y: y - sheetHead * 0.3, w: small * 0.72, h: small * 0.72 }, 2, TINT[i])
          text(s.name, lx + small * 1.05, y - sheetHead * 0.3 + small * 0.7, small, C.mid, { weight: 400 })
          lx += small * 1.05 + ctx.measureText(s.name).width + small * 1.3
        })
      })
      alpha(check * 2 - 1, () => {
        const n = sheetHead * 0.72
        big(String(READY), x, y - sheetHead * 0.22, n, C.navy)
        const tx = x + n * 1.35
        big('buses ready tomorrow', tx, y - sheetHead * 0.52, title, C.navy)
        text('42 on the books, less 2 sold, less 3 in repair', tx, y - sheetHead * 0.24, Math.min(small, b.w * 0.031), C.mid, { weight: 400 })
      })
    })

    alpha(solo[0], () => {
      panel(sheet)
      const x = sheet.x + pad
      text('Next pick', x, sheet.y + sheet.h * 0.08, small, C.mid, { weight: 400 })
      big(PICK.place, x, sheet.y + sheet.h * 0.155, title, C.navy)
      text(PICK.item, x, sheet.y + sheet.h * 0.215, small, C.navy, { weight: 400 })
      ctx.fillStyle = C.sky
      for (let row = 0; row < 6; row++) {
        if (row % 2 === 0) text(`Zone ${'ABC'[row / 2]}`, x, shelf(row) + small * 0.35, small, C.mid)
        ctx.fillStyle = C.sky; ctx.fillRect(x + tagW, shelf(row), sheet.w - 2 * pad - tagW, 2)
      }
      ctx.fillStyle = C.line; ctx.fillRect(x, floorY, sheet.w - 2 * pad, 1)
      for (const u of [0.24, 0.76]) { ctx.beginPath(); ctx.arc(robot.x + robotW * u, floorY - robotH * 0.25, robotH * 0.25, 0, 7); ctx.fillStyle = C.navy; ctx.fill() }
      fill(robot, robotH * 0.3, C.navy)
      text(PICK.robot, robot.x + robotW / 2, robot.y + robotH * 0.72, Math.min(small, robotH * 0.62), '#fff', { align: 'center' })
      alpha(load * (1 - drive), () => text('Sent with robot ' + PICK.robot, x, floorY - robotH * 0.5, small, C.navy))
    })

    alpha(solo[1], () => {
      panel(sheet)
      const x = sheet.x + pad, line2 = sheet.y + talkHead + barsH + sheet.h * 0.13, n = sheet.h * 0.1
      text('Interview, question 1 of 6', x, sheet.y + sheet.h * 0.1, small, C.mid, { weight: 400 })
      big('Tell me about a hard customer.', x, sheet.y + sheet.h * 0.2, title, C.navy)
      alpha(clamp(talk * 5 - 4), () => {
        big('88', x, line2 + n * 0.35, n * 1.2, C.navy)
        text('out of 100', x + n * 1.65, line2 + n * 0.35, small, C.mid, { weight: 400 })
        text('Gave a real case and said what changed after it.', x, line2 + n * 1.15, Math.min(small, b.w * 0.031), C.navy, { weight: 400 })
        const bh = sheet.h * 0.085, by = sheet.y + sheet.h - pad - bh, bw = b.w * 0.2
        text('The employer decides', x, by + bh * 0.62, small, C.navy)
        const yes = { x: sheet.x + sheet.w - pad - bw, y: by, w: bw, h: bh }, no = { ...yes, x: yes.x - bw - pad * 0.5 }
        fill(yes, 6, C.loop); line(no, 6, C.loop, 1)
        text('Invite', yes.x + bw / 2, by + bh * 0.62, small, '#fff', { align: 'center' })
        text('Not now', no.x + bw / 2, by + bh * 0.62, small, C.loop, { align: 'center' })
      })
    })

    alpha(solo[2], () => {
      slab(tablet, tw * 0.034, tw * 0.004, tw * 0.021)
      lens(tablet.x + tw / 2, tablet.y + tw * 0.0145, tw * 0.0042)
      const f = Math.min(17, tw * 0.036)
      ;['Waiting', 'Ready'].forEach((name, col) => {
        const x = slot(col, 0).x, moved = call > 0.5 ? 1 : 0
        text(name, x, tablet.y + th * 0.17, f, C.navy)
        text(String(col ? 5 + moved : 6 - moved), x + colW - 2, tablet.y + th * 0.17, f, C.mid, { align: 'right' })
      })
    })

    // --- the tiles themselves
    const drawBus = (bus) => {
      const i = bus.id - 201, m = wave(mergeT, i)
      const c = sheetCell(i), card = clamp((m - 0.55) / 0.45), radius = Math.min(6, c.w * 0.1)
      const odd = bus.tag && check > 0.5
      alpha(card * (bus.tag ? 1 : 1 - 0.68 * check), () => {
        fill(c, radius, '#fff')
        line(c, radius, odd ? C.amber : C['pale-blue'], odd ? 1.6 : 1)
        const size = Math.min(17, c.w * 0.32, c.h * 0.36)
        text(String(bus.id), c.x + c.w * 0.1, c.y + c.h * 0.1 + size * 0.85, size, C.navy)
        if (bus.tag && c.w > 78) alpha(check, () => text(bus.tag, c.x + c.w * 0.1, c.y + c.h * 0.66, Math.min(13, c.w * 0.135), C.amber))
      })
      if (open <= 0) return
      bus.seen.forEach((seen, s) => {
        const bw = c.w * 0.8, mark = { x: c.x + c.w * 0.1 + (bw / 3) * s, y: c.y + c.h * 0.76, w: bw / 3 - 1.5, h: Math.max(2, c.h * 0.13) }
        const w = win(s)
        // in the lists, each bus comes out of the number above it
        const grown = ease(clamp(open * 1.7 - (i / 41) * 0.7))
        const start = mixR({ x: w.x + winW * 0.2, y: w.y + winHead * 0.6, w: 0, h: 0 }, winCell(s, i), grown)
        const r = m > 0 ? mixR(start, mark, m) : start
        if (r.w < 0.5) return
        const q = Math.min(4, r.w * 0.12)
        alpha(m > 0.99 && !bus.tag ? 1 - 0.68 * check : 1, () => {
          if (seen) fill(r, q, TINT[s])
          else line(inset(r, 0.5), q, m > 0.9 ? C.amber : C.sky, 1, [3, 2.5])
          if (seen && r.w > 26) alpha((1 - m * 3) * grown, () => text(SOURCES[s].label(bus.id), r.x + r.w / 2, r.y + r.h / 2 + r.w * 0.1, r.w * 0.29, ON_TINT[s], { align: 'center' }))
        })
      })
    }

    // What tile i is in each app: where it sits, its corner, its colour and what is written on it.
    const looks = [
      (i) => ({ r: sheetCell(i), q: 6, c: '#fff' }),
      (i) => ({ r: stock(i), q: 3, c: i === PICK.tile ? C.loop : C['pale-blue'] }),
      (i) => { const r = bar(i); return { r, q: r.w / 2, c: i / 41 < talk ? C.loop : C['pale-blue'] } },
      (i) => {
        const n = i % ORDERS.length, r = ticket(n), ready = n > 5 || (n === CALLED && call > 0.5)
        return { r, q: 6, c: ready ? C.loop : C.pale, ink: ready ? '#fff' : C.navy, label: String(ORDERS[n]), size: Math.min(r.w * 0.3, r.h * 0.42) }
      },
      (i) => ({ r: letter(i), q: px * 0.12, c: C.loop }),
    ]
    const leg = legs.findLastIndex((t) => t > 0)
    const drawTile = (i) => {
      const t = wave(legs[leg], i), a = looks[leg](i), z = looks[leg + 1](i)
      if (leg === 2 && t === 1 && i >= ORDERS.length) return // spare tiles are stacked under the first ones
      const r = mixR(a.r, z.r, t), q = mix(a.q, z.q, t)
      fill(r, q, t < 1 ? a.c : z.c)
      if (t > 0 && t < 1) alpha(t, () => fill(r, q, z.c))
      if (leg === 0) { alpha(1 - t * 2, () => line(r, q, C['pale-blue'])); alpha(1 - legs[0] * 5, () => drawBus(buses[i])) }
      const [own, vis] = t < 0.5 ? [a, 1 - t * 2] : [z, t * 2 - 1]
      if (own.label) alpha(vis, () => big(own.label, r.x + r.w / 2, r.y + r.h / 2 + own.size * 0.35, own.size, own.ink, 'center'))
    }
    if (leg < 0) for (const bus of buses) drawBus(bus)

    if (leg >= 0) for (let i = 41; i >= 0; i--) drawTile(i)
    if (leg >= 2) {
      handset(phone)
      const f = phone.w * 0.082, x = phone.x + phone.w * 0.1, mid = phone.x + phone.w / 2
      alpha(leg === 2 ? 1 : solo[2], () => {
        const card = { x: phone.x + phone.w * 0.09, y: phone.y + phone.h * 0.32, w: phone.w * 0.82, h: phone.h * 0.32 }
        fill(card, phone.w * 0.06, call > 0.5 ? C.loop : C.pale)
        const ink = call > 0.5 ? '#fff' : C.navy
        text(`Order ${ORDERS[CALLED]}`, mid, card.y + card.h * 0.38, f, ink, { align: 'center' })
        big(call > 0.5 ? 'It’s ready' : 'Preparing', mid, card.y + card.h * 0.74, f * 1.5, ink, 'center')
        // the buzz
        const ring = seg(p, [CALL[0] + 0.012, CALL[1] + 0.02])
        if (ring > 0 && ring < 1) alpha(1 - ring, () => line(inset(phone, -phone.w * 0.16 * ring), phone.w * 0.2, C.sky, 3))
      })
      if (leg === 3) alpha(shown[3], () => lockScreen(phone))
    }

    // the phone waits beside the laptop with nothing useful on it
    if (z < 1 && leg < 0) { const r = artTo(glass)(PHONE); handset(r); lockScreen(r) }
  }

  const measure = () => {
    const v = view.getBoundingClientRect(), f = frame.getBoundingClientRect()
    W = v.width; H = v.height; dpr = Math.min(2, window.devicePixelRatio || 1)
    box = { x: f.left - v.left, y: f.top - v.top, w: f.width, h: f.height }
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
  }
  measure()
  const ro = new ResizeObserver(() => { measure(); draw(at) })
  ro.observe(view)
  let gone = false
  document.fonts?.ready.then(() => { if (!gone) draw(at) })
  return { draw, stop: () => { gone = true; ro.disconnect() } }
}
