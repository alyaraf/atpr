/** A photo that fills its section, with a smaller file for phones. */
export default function BandPhoto({ name, alt = '' }) {
  return <img src={`/img/photo-${name}.webp`} srcSet={`/img/photo-${name}-small.webp 900w, /img/photo-${name}.webp 2000w`} sizes="100vw" alt={alt} loading="lazy" />
}
