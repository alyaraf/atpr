// Blue line drawings, all traced to SVG files in /public/img so they share one style.

const DRAWINGS = {
  excavator: { src: '/img/excavator.svg', w: 1008, h: 412 },
  tipper: { src: '/img/tipper.svg', w: 956, h: 376 },
  tanker: { src: '/img/tanker.svg', w: 1208, h: 364 },
  bus: { src: '/img/bus.svg', w: 2108, h: 592 },
  car: { src: '/img/car.svg', w: 2024, h: 728 },
  van: { src: '/img/van.svg', w: 1377, h: 593 },
  pickup: { src: '/img/pickup.svg', w: 1427, h: 517 },
  minibus: { src: '/img/minibus.svg', w: 1385, h: 536 },
  reefer: { src: '/img/reefer.svg', w: 1400, h: 556 },
  trailer: { src: '/img/trailer.svg', w: 1322, h: 582 },
  loader: { src: '/img/loader.svg', w: 1321, h: 658 },
  site: { src: '/img/site.svg', w: 1192, h: 651 },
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
