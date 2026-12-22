import { useEffect, useRef } from 'react'

const NAV = 76 // sticky header height, same as .nav .wrap
export const clamp = (x) => Math.min(1, Math.max(0, x))
/** Only touches the DOM when the text really changed. */
export const setText = (node, v) => { if (node.textContent !== v) node.textContent = v }

/**
 * Plays a pinned scene from the page scroll. `setup(stage)` returns draw(p), with p from 0 to 1; its optional `stop` is called on leaving the page.
 * With motion turned off it draws the single frame at `stillAt`.
 */
export function useScrollScene(setup, stillAt) {
  const track = useRef(null)
  const stage = useRef(null)
  useEffect(() => {
    const st = stage.current
    const draw = setup(st)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0, shown = -1
    const target = () => {
      const r = track.current.getBoundingClientRect()
      return clamp((NAV - r.top) / (r.height - st.offsetHeight))
    }
    // follow the scroll with a little lag, so wheel notches do not show; stops once it has caught up
    const tick = () => {
      raf = 0
      const to = target()
      shown = shown < 0 || Math.abs(to - shown) < 0.0004 ? to : shown + (to - shown) * 0.18
      draw(shown)
      if (shown !== to) raf = requestAnimationFrame(tick)
    }
    const wake = () => { if (!raf && !still.matches) raf = requestAnimationFrame(tick) }
    const start = () => { if (still.matches) { cancelAnimationFrame(raf); raf = 0; draw(stillAt) } else { shown = -1; tick() } }
    // CSS loops inside the scene pause while it is off screen
    const io = new IntersectionObserver(([e]) => st.classList.toggle('asleep', !e.isIntersecting))
    io.observe(st)
    start()
    still.addEventListener('change', start)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      draw.stop?.()
      still.removeEventListener('change', start)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [])
  return { track, stage }
}
