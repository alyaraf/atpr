// Shared by the product loops. Each page defines LENGTH, CUTS and draw(t); everything on screen follows from the time alone.
const $ = (id) => document.getElementById(id), all = (s, r = document) => [...r.querySelectorAll(s)]
const lin = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const out = (a, b, t) => 1 - (1 - lin(a, b, t)) ** 4
const io = (a, b, t) => { const x = lin(a, b, t); return x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2 }
const mix = (a, b, x) => a + (b - a) * x
const show = (el, o, y = 0, s = 1) => { el.style.opacity = o; el.style.transform = `translateY(${y}px) scale(${s})`; el.style.visibility = o > 0 ? 'visible' : 'hidden' }
const enter = (el, t, at, y = 18) => { const x = out(at, at + .55, t); show(el, x, (1 - x) * y) }
/** The size of a button while it is clicked at `at`. */
const press = (t, at) => 1 - .045 * Math.sin(Math.PI * lin(at - .06, at + .2, t))
/** Captions and scenes come and go at CUTS. */
function cut(t) {
  all('.cap').forEach((c, i) => { const a = CUTS[i], b = CUTS[i + 1], x = out(a + .12, a + .6, t), y = lin(b - .22, b - .04, t); show(c, t >= a && t < b ? x * (1 - y) : 0, (1 - x) * 12 - y * 6) })
  all('.scene').forEach((s, i) => { const a = CUTS[i], b = CUTS[i + 1], y = io(b - .3, b, t); show(s, t >= a && t < b ? 1 - y : 0, -y * 10) })
}
/** The pointer: `path` is [time, x, y] rows, `spans` the [from, to] times it is visible. */
function pointer(t, path, spans) {
  let k = path.findIndex((p) => p[0] > t); k = k < 0 ? path.length - 1 : Math.max(1, k)
  const [p, q] = [path[k - 1], path[k]], m = io(p[0], q[0], t)
  $('mouse').style.opacity = Math.max(...spans.map(([a, b]) => lin(a, a + .2, t) * (1 - lin(b - .25, b, t))))
  $('mouse').style.transform = `translate(${mix(p[1], q[1], m)}px, ${mix(p[2], q[2], m)}px)`
}
/** A point inside an element, where it sits when nothing is moved. */
const point = (id, fx = .6, fy = .6) => { const r = $(id).getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy] }
/** Plays the page, unless render.mjs opened it. `fonts`: the CSS font shorthands it uses. */
function start(fonts, measure) {
  window.ready = Promise.all([...fonts.map((f) => document.fonts.load(f)), ...all('img').map((i) => i.decode())]).then(() => { measure(); draw(0) })
  if (!location.search) window.ready.then(() => { const t0 = performance.now(); (function tick(n) { draw(Math.max(0, n - t0) / 1000); requestAnimationFrame(tick) })(t0) })
}
