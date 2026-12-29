import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ErrorBoundary } from './components/layout/ErrorBoundary'
import { PageLoader } from './components/ui/PageLoader'
import { refreshAuth } from './lib/auth'
import { useLang } from './lib/i18n'
import { Home } from './pages/Home'

// 首页同步加载，其余页面按路由拆包
const CompaniesPage = lazy(() => import('./pages/Companies'))
const CompanyPage = lazy(() => import('./pages/company/CompanyPage'))
const OptionsHome = lazy(() => import('./pages/options/OptionsHome'))
const OptionChainPage = lazy(() => import('./pages/options/Chain'))
const OptionsLearn = lazy(() => import('./pages/options/Learn'))
const MethodPage = lazy(() => import('./pages/Method'))
const PriceFactorsPage = lazy(() => import('./pages/PriceFactors'))
const RankingPage = lazy(() => import('./pages/Ranking'))
const IndustryHome = lazy(() => import('./pages/industry/IndustryHome'))
const IndustryDetail = lazy(() => import('./pages/industry/IndustryDetail'))
const SectorsHome = lazy(() => import('./pages/sectors/SectorsHome'))
const GicsPage = lazy(() => import('./pages/sectors/GicsPage'))
const ThemePage = lazy(() => import('./pages/sectors/ThemePage'))
const LoginPage = lazy(() => import('./pages/Login'))
const AccountPage = lazy(() => import('./pages/Account'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  // 切换语言时整棵树按新语言重新挂载：t() 在组件外（评分、格式化）也能拿到新语言
  const lang = useLang()
  // 启动时问一次服务端“我是谁”
  useEffect(() => {
    void refreshAuth()
  }, [])
  return (
    <Routes key={lang}>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route
          path="companies"
          element={
            <Lazy>
              <CompaniesPage />
            </Lazy>
          }
        />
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
          path="rank"
          element={
            <Lazy>
              <RankingPage />
            </Lazy>
          }
        />
        <Route
          path="industry"
          element={
            <Lazy>
              <IndustryHome />
            </Lazy>
          }
        />
        <Route
          path="industry/:sector"
          element={
            <Lazy>
              <IndustryDetail />
            </Lazy>
          }
        />
        <Route
          path="sectors"
          element={
            <Lazy>
              <SectorsHome />
            </Lazy>
          }
        />
        <Route
          path="sectors/gics"
          element={
            <Lazy>
              <SectorsHome />
            </Lazy>
          }
        />
        {/* 旧地址：投资主题原先在 /sectors/themes，现在是 /sectors 的默认视图 */}
        <Route path="sectors/themes" element={<Navigate to="/sectors" replace />} />
        <Route
          path="sectors/themes/:id"
          element={
            <Lazy>
              <ThemePage />
            </Lazy>
          }
        />
        <Route
          path="sectors/:code"
          element={
            <Lazy>
              <GicsPage />
            </Lazy>
          }
        />
        <Route
          path="account"
          element={
            <Lazy>
              <AccountPage />
            </Lazy>
          }
        />
        <Route
          path="login"
          element={
            <Lazy>
              <LoginPage />
            </Lazy>
          }
        />
        <Route
          path="factors"
          element={
            <Lazy>
              <PriceFactorsPage />
            </Lazy>
          }
        />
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
