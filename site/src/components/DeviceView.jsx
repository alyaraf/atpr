import { useEffect, useRef } from 'react'

/** The FLEON device in 3D. The picture shows until three.js has loaded, and stays if WebGL is not available. */
export default function DeviceView() {
  const host = useRef(null)
  useEffect(() => {
    let remove, gone = false
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      near.disconnect()
      import('../device.js').then(({ mountDevice }) => { if (!gone) remove = mountDevice(host.current) }).catch(() => {})
    }, { rootMargin: '600px' })
    near.observe(host.current)
    return () => { gone = true; near.disconnect(); remove?.() }
  }, [])
  return (
    <figure className="device-view">
      <div className="device-turn" ref={host} role="slider" tabIndex={0} aria-label="Turn the FLEON device" aria-valuemin={0} aria-valuemax={359} aria-valuenow={331}>
        <img src="/img/fleon-device.webp" alt="" width="720" height="800" loading="lazy" draggable="false" />
      </div>
      <figcaption>Drag to turn it</figcaption>
    </figure>
  )
}
