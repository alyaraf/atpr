// Renders one of the pages in this folder (aiviu, fleon, jahizz, warehouse or film) to an H.264 stream and a still picture, using Microsoft Edge through playwright-core.
// A page is 540 x 660 CSS pixels unless it defines SIZE. It is rendered at 2x.
//   node site/video/render.mjs <name> <path to playwright-core> <out folder> [reuse]     reuse: encode the frames already in the folder
// Then wrap the stream as mp4:  python site/video/wrap.py <out folder>/<name>.h264 site/public/video/<name>.mp4
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , name, playwright, outDir, reuse] = process.argv
const { chromium } = createRequire(import.meta.url)(playwright)
const FPS = 60, WORKERS = +process.env.WORKERS || 8 // fewer when memory is short
const site = join(dirname(fileURLToPath(import.meta.url)), '..')
const scene = `http://localhost/video/${name}.html?still`
const TYPES = { html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', mp4: 'video/mp4', ttf: 'font/ttf' }
/** The site folder as http://localhost, so a page can hold the other pages in frames and draw them. */
const serve = (page) => page.route('http://localhost/**', (route) => {
  const path = decodeURIComponent(new URL(route.request().url()).pathname)
  try { route.fulfill({ body: readFileSync(join(site, path)), contentType: TYPES[path.split('.').pop()] }) } catch { route.fulfill({ status: 404 }) }
})

const browser = await chromium.launch({ channel: 'msedge' })
const probe = await browser.newPage()
await serve(probe)
await probe.goto(scene)
const FRAMES = await probe.evaluate(() => LENGTH) * FPS
const [W, H] = await probe.evaluate(() => (typeof SIZE === 'undefined' ? [540, 660] : SIZE).map((v) => v * 2))
await probe.close()
const frameFile = (i) => join(outDir, 'frames', `${i}.jpg`)
mkdirSync(join(outDir, 'frames'), { recursive: true })
if (!reuse) await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const page = await browser.newPage({ viewport: { width: W / 2, height: H / 2 }, deviceScaleFactor: 2 })
  await serve(page)
  await page.goto(scene)
  await page.evaluate(() => window.ready)
  for (let i = w; i < FRAMES; i += WORKERS) {
    await page.evaluate((t) => draw(t), i / FPS)
    await page.screenshot({ type: 'jpeg', quality: 98, path: frameFile(i) })
  }
  if (!w) {
    await page.evaluate(() => draw(STILL))
    writeFileSync(join(outDir, `${name}.png`), await page.screenshot())
  }
  await page.close()
}))

const page = await browser.newPage()
await page.route('http://localhost/**', (route) => {
  const n = new URL(route.request().url()).pathname.slice(1)
  return n ? route.fulfill({ body: readFileSync(frameFile(n)), contentType: 'image/jpeg' }) : route.fulfill({ body: '<p>', contentType: 'text/html' })
})
await page.goto('http://localhost/')
const stream = await page.evaluate(async ({ FRAMES, FPS, W, H, Q }) => {
  const parts = []
  let failed
  const enc = new VideoEncoder({ output: (c) => { const b = new Uint8Array(c.byteLength); c.copyTo(b); parts.push(b) }, error: (e) => { failed = e } })
  // constant quality: at a fixed bitrate the fades left ghosts of the old text
  enc.configure({ codec: 'avc1.64002a', width: W, height: H, framerate: FPS, bitrateMode: 'quantizer', latencyMode: 'quality', avc: { format: 'annexb' } })
  for (let i = 0; i < FRAMES; i++) {
    const bitmap = await createImageBitmap(await (await fetch('/' + i)).blob())
    const frame = new VideoFrame(bitmap, { timestamp: (i * 1e6) / FPS, duration: 1e6 / FPS })
    enc.encode(frame, { keyFrame: i % 480 === 0, avc: { quantizer: Q } })
    frame.close(); bitmap.close()
    while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 4))
    if (failed) throw failed
  }
  await enc.flush()
  const url = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(new Blob(parts)) })
  return url.slice(url.indexOf(',') + 1)
}, { FRAMES, FPS, W, H, Q: +process.env.Q || 24 }) // a higher Q makes a smaller file; the warehouse loop uses 30
writeFileSync(join(outDir, `${name}.h264`), Buffer.from(stream, 'base64'))
await browser.close()
