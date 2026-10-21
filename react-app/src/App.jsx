import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import MainHub from './pages/MainHub.jsx'
import ServicePage from './pages/ServicePage.jsx'
import NotFound from './pages/NotFound.jsx'
import { SERVICES } from './services.js'
import { LIVE_3D } from './components/Section.jsx'

// AMR is the only route with a 3D scene at the top of the page; the scene splits
// again inside WarehouseCanvas, so no other route pays for three.js up front.
const AmrFleet = lazy(() => import('./pages/AmrFleet.jsx'))

// ...but a route change then waits on that download, so warm the chunks once the
// first page is idle. Reduced-motion visitors never load three.js at all.
function warm() {
  import('./pages/AmrFleet.jsx')
  if (!LIVE_3D) return
  import('./warehouse.js').then(m => m.warmWarehouse())
  import('./parking.js').then(m => m.warmParking())
}

export default function App() {
  // timeout, because idle callbacks are free to never come
  useEffect(() => { (window.requestIdleCallback || (f => setTimeout(f, 1200)))(warm, { timeout: 1500 }) }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<MainHub />} />
          <Route path="/robotics-logistics" element={<Suspense fallback={null}><AmrFleet /></Suspense>} />
          {/* every other vertical is ServicePage; the one visual each carries is
              a slot in that file, not a page component of its own */}
          {SERVICES.filter(s => s.slug !== 'robotics-logistics').map(s =>
            <Route key={s.slug} path={'/' + s.slug} element={<ServicePage />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
