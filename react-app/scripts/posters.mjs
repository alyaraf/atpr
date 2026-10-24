// Stills of the home story's first frame, which the page paints at once and the live scene fades in over
// (MainHub.css). Re-run whenever the set (bake-home.py) or the first chapter's shot changes:
//
//     npm run dev                       (in another terminal)
//     node scripts/posters.mjs [url]    (default http://localhost:5173/)
//
// Renders in headless Chrome (CHROME overrides its path) and writes public/story-wide.webp and story-narrow.webp.
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const url = process.argv[2] || 'http://localhost:5173/'
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
// [file, CSS width, height, pixel ratio]. The camera holds its vertical field and anchors its subject at a fixed
// fraction of the frame, so a height-fitted crop of a wide still lines up with the live scene at any width;
// these are wide enough to cover the screens each layout gets (the narrow one is for widths up to 900)
const POSTERS = [['story-wide.webp', 1920, 800, 1.5], ['story-narrow.webp', 880, 800, 1.5]]

const sleep = ms => new Promise(r => setTimeout(r, ms))
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9340',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'posters-'))}`, '--ignore-gpu-blocklist', 'about:blank'])
let ws
for (let i = 0; i < 100 && !ws; i++) {
  try { const t = (await (await fetch('http://127.0.0.1:9340/json/list')).json()).find(t => t.type === 'page'); ws = new WebSocket(t.webSocketDebuggerUrl) }
  catch { await sleep(200) }
}
await new Promise(r => { ws.onopen = r })
let id = 0; const pending = new Map()
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } }
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value

await send('Page.enable')
await send('Emulation.setScrollbarsHidden', { hidden: true })   // the stage is the full width, as on a phone or a Mac
for (const [file, width, height, scale] of POSTERS) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
  await send('Page.navigate', { url })
  // in once the canvas has faded in and the camera has settled on the first shot
  const ok = await evaluate(`new Promise(done => { const t0 = Date.now(), c = () => document.querySelector('.story-stage canvas')
    const wait = () => c()?.style.opacity === '1' ? setTimeout(() => done(true), 3000) : Date.now() - t0 > 30000 ? done(false) : setTimeout(wait, 100); wait() })`)
  if (!ok) throw new Error(`the scene never showed at ${url}`)
  // read the canvas in a frame callback queued after the scene's own, before the drawing buffer is cleared
  const data = await evaluate(`new Promise(done => requestAnimationFrame(() => done(document.querySelector('.story-stage canvas').toDataURL('image/webp', 0.8))))`)
  const bytes = Buffer.from(data.split(',')[1], 'base64')
  writeFileSync(join(out, file), bytes)
  console.log(`${file}: ${Math.round(bytes.length / 1024)} KB`)
}
ws.close(); chrome.kill()
process.exit(0)
