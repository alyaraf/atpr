import { useEffect, useRef, useState } from 'react'

/** A silent loop that loads when it comes near and plays only while it is on screen. With reduced motion it waits for Play. */
export default function LoopVideo({ label, ...video }) {
  const ref = useRef(null)
  const stopped = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches) // by the visitor, so scrolling must not restart it
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const v = ref.current
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause()
      else if (!stopped.current) v.play().catch(() => {})
    }, { threshold: 0.25 })
    seen.observe(v)
    return () => seen.disconnect()
  }, [])
  const toggle = () => {
    stopped.current = playing
    if (playing) ref.current.pause()
    else ref.current.play().catch(() => {})
  }
  return (
    <figure className="loop">
      <video ref={ref} {...video} aria-label={label} muted loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button className="textlink" type="button" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
    </figure>
  )
}
