import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { PageLoader } from './components/ui/PageLoader'
import { useLang } from './lib/i18n'
import { Home } from './pages/Home'

// 首页同步加载，其余页面按路由拆包
const CompanyPage = lazy(() => import('./pages/company/CompanyPage'))
const OptionsHome = lazy(() => import('./pages/options/OptionsHome'))
const OptionChainPage = lazy(() => import('./pages/options/Chain'))
const OptionsLearn = lazy(() => import('./pages/options/Learn'))
const MethodPage = lazy(() => import('./pages/Method'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  // 切换语言时整棵树按新语言重新挂载：t() 在组件外（评分、格式化）也能拿到新语言
  const lang = useLang()
  return (
    <Routes key={lang}>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route
          path="c/:secid"
          element={
            <Lazy>
              <CompanyPage />
            </Lazy>
          }
        />
        <Route
          path="options"
          element={
            <Lazy>
              <OptionsHome />
            </Lazy>
          }
        />
        <Route
          path="options/:symbol"
          element={
            <Lazy>
              <OptionChainPage />
            </Lazy>
          }
        />
        <Route
          path="learn"
          element={
            <Lazy>
              <OptionsLearn />
            </Lazy>
          }
        />
        {/* 旧地址 */}
        <Route path="options/learn" element={<LegacyLearn />} />
        <Route path="options/us/:symbol" element={<LegacyChain />} />
        <Route
          path="method"
          element={
            <Lazy>
              <MethodPage />
            </Lazy>
          }
        />
        <Route
          path="*"
          element={
            <Lazy>
              <NotFound />
            </Lazy>
          }
        />
      </Route>
    </Routes>
  )
}

function LegacyChain() {
  const { symbol = '' } = useParams()
  return <Navigate to={`/options/${symbol}`} replace />
}

function LegacyLearn() {
  const { search } = useLocation()
  return <Navigate to={`/learn${search}`} replace />
}

function Lazy({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </ErrorBoundary>
  )
}
