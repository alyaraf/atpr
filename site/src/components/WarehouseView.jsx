import { useEffect, useRef } from 'react'

/* The 3D warehouse fleet from the earlier site. three.js loads only when this mounts,
   and the scene is kept for the page load so a second visit does not rebuild it. */
export default function WarehouseView() {
  const host = useRef(null)
  useEffect(() => {
    let detach, gone = false
    import('../warehouse.js').then(({ mountWarehouse }) => { if (!gone) detach = mountWarehouse(host.current) })
    return () => { gone = true; detach?.() }
  }, [])
  return (
    <figure className="wh">
      <div className="viewport" ref={host} role="img" aria-label="Simulated warehouse: 24 robots from four fleets drive the aisles between rows of racking.">
        <span className="vp-tag">Warehouse fleet · simulation</span>
        <span className="vp-hint" aria-hidden="true">drag to orbit · hover a robot</span>
      </div>
      <figcaption className="sim-caption">Illustrative warehouse fleet. Drag to orbit; hover a robot to see its simulated position, task and battery.</figcaption>
    </figure>
  )
}
