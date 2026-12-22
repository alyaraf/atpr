/** Jumps past the scroll story to the page's details. Instant, because the page's smooth scrolling would race through every scene. */
export default function SkipStory() {
  const skip = (e) => {
    e.preventDefault()
    const details = document.getElementById('details')
    details.scrollIntoView({ behavior: 'instant' })
    details.focus({ preventScroll: true })
  }
  return <a className="btn skip-story" href="#details" onClick={skip}>Skip the story</a>
}
