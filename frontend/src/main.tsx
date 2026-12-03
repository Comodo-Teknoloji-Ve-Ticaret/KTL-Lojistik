import '@fontsource/lexend/400.css'
import '@fontsource/lexend/500.css'
import '@fontsource/lexend/600.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/600.css'
import './index.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import PublicApp from './public/PublicApp'

const AdminApp = lazy(() => import('./admin/AdminApp'))

// Sunucunun yazdığı SEO özeti (#root içi) React açılınca yerini gerçek arayüze bırakır.
const root = document.getElementById('root')!
root.innerHTML = ''
root.dataset.ready = '1'

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route
          path="/yonetim/*"
          element={
            <Suspense fallback={null}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="/*" element={<PublicApp />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
