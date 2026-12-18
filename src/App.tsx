import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.tsx'
import Home from './pages/Home.tsx'
import Explore from './pages/Explore.tsx'
import DatasetPage from './pages/Dataset.tsx'
import Organizations from './pages/Organizations.tsx'
import Themes from './pages/Themes.tsx'
import ApiGuide from './pages/ApiGuide.tsx'
import NotFound from './pages/NotFound.tsx'
import { PageSkeleton } from './components/States.tsx'

// La vista de recurso carga gráficos y el parser de CSV: se separa en su propio chunk.
const ResourceView = lazy(() => import('./pages/ResourceView.tsx'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="datasets" element={<Explore />} />
        <Route path="datasets/:name" element={<DatasetPage />} />
        <Route
          path="datasets/:name/recursos/:resourceId"
          element={
            <Suspense fallback={<PageSkeleton />}>
              <ResourceView />
            </Suspense>
          }
        />
        <Route path="organismos" element={<Organizations />} />
        <Route path="temas" element={<Themes />} />
        <Route path="api" element={<ApiGuide />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
