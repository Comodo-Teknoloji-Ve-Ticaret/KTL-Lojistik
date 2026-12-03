import { CssBaseline, ThemeProvider } from '@mui/material'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from './Layout'
import HomePage from './pages/HomePage'
import { Loading, NotFoundView } from './pages/NotFoundPage'
import { SiteProvider } from './SiteContext'
import { publicTheme } from './theme'

const ServicesPage = lazy(() => import('./pages/ServicesPage'))
const ServicePage = lazy(() => import('./pages/ServicePage'))
const QuotePage = lazy(() => import('./pages/QuotePage'))
const TrackPage = lazy(() => import('./pages/TrackPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const BlogPage = lazy(() => import('./pages/BlogPage'))
const PostPage = lazy(() => import('./pages/PostPage'))
const FaqPage = lazy(() => import('./pages/FaqPage'))
const ContentPage = lazy(() => import('./pages/ContentPage'))

export default function PublicApp() {
  return (
    <ThemeProvider theme={publicTheme}>
      <CssBaseline enableColorScheme />
      <SiteProvider>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="hizmetler" element={<ServicesPage />} />
              <Route path="hizmetler/:slug" element={<ServicePage />} />
              <Route path="teklif-al" element={<QuotePage />} />
              <Route path="kargo-takip" element={<TrackPage />} />
              <Route path="iletisim" element={<ContactPage />} />
              <Route path="blog" element={<BlogPage />} />
              <Route path="blog/:slug" element={<PostPage />} />
              <Route path="sss" element={<FaqPage />} />
              <Route path=":slug" element={<ContentPage />} />
              <Route path="*" element={<NotFoundView />} />
            </Route>
          </Routes>
        </Suspense>
      </SiteProvider>
    </ThemeProvider>
  )
}
