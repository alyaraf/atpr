// Side-view drawings in /public/img. The vehicles share one flat style in the brand blues; `screens` is a line drawing.

const DRAWINGS = {
  excavator: { src: '/img/excavator.svg', w: 1000, h: 409 },
  tipper: { src: '/img/tipper.svg', w: 956, h: 376 },
  tanker: { src: '/img/tanker.svg', w: 1000, h: 301 },
  bus: { src: '/img/bus.svg', w: 1000, h: 281 },
  ebus: { src: '/img/ebus.svg', w: 1000, h: 281 },
  car: { src: '/img/car.svg', w: 1000, h: 360 },
  van: { src: '/img/van.svg', w: 1000, h: 432 },
  pickup: { src: '/img/pickup.svg', w: 1000, h: 380 },
  minibus: { src: '/img/minibus.svg', w: 1000, h: 432 },
  reefer: { src: '/img/reefer.svg', w: 1000, h: 397 },
  trailer: { src: '/img/trailer.svg', w: 1000, h: 440 },
  loader: { src: '/img/loader.svg', w: 1000, h: 498 },
  site: { src: '/img/site.svg', w: 1000, h: 546 },
  screens: { src: '/img/screens.svg', w: 1270, h: 630 },
}

/** Renders a drawing as an SVG. Children are drawn in the drawing's own coordinate space. */
export default function Drawing({ name, alt, className = 'drawing', children, style }) {
  const s = DRAWINGS[name]
  return (
    <svg
      className={className}
      viewBox={`0 0 ${s.w} ${s.h}`}
      role={alt ? 'img' : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
      style={style}
    >
      <image href={s.src} width={s.w} height={s.h} />
      {children}
    </svg>
  )
}
